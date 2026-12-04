/* Meridian database: SQLite through Node's built-in node:sqlite (Node 22.5+), no packages.
   The file lives at server/data/meridian.db (override with MERIDIAN_DB). On first start it is
   seeded from js/data.js, so the site and the dashboard begin with the same content. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.join(__dirname, '..');
const FILE = process.env.MERIDIAN_DB || path.join(__dirname, 'data', 'meridian.db');
fs.mkdirSync(path.dirname(FILE), { recursive: true });
const db = new DatabaseSync(FILE);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY, data TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0, published INTEGER NOT NULL DEFAULT 1,
  views INTEGER NOT NULL DEFAULT 0, tours INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new',
  name TEXT, email TEXT, phone TEXT, listing_id TEXT, advisor TEXT, data TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS leads_created ON leads(created_at);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, hash TEXT NOT NULL,
  disabled INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, last_login TEXT);
CREATE TABLE IF NOT EXISTS saved (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, listing_id TEXT NOT NULL, created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, listing_id));
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'editor', advisor_id TEXT, disabled INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, last_login TEXT);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, subject_id INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS content (key TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, listing_id TEXT, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS events_at ON events(at);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT, admin_id INTEGER, admin_name TEXT, action TEXT NOT NULL, target TEXT, detail TEXT, at TEXT NOT NULL);
`);

const now = () => new Date().toISOString();
const J = s => { try { return JSON.parse(s); } catch { return null; } };

/* ---------- passwords & tokens ---------- */
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(String(pw), salt, 64, { N: 16384, r: 8, p: 1 });
  return 'scrypt$' + salt.toString('base64') + '$' + key.toString('base64');
}
function checkPassword(pw, stored) {
  const [alg, s, k] = String(stored || '').split('$'); if (alg !== 'scrypt' || !s || !k) return false;
  const key = crypto.scryptSync(String(pw), Buffer.from(s, 'base64'), 64, { N: 16384, r: 8, p: 1 });
  const want = Buffer.from(k, 'base64');
  return want.length === key.length && crypto.timingSafeEqual(want, key);
}
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
function newSession(kind, subjectId, days) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions (token_hash, kind, subject_id, expires_at) VALUES (?,?,?,?)').run(sha(token), kind, subjectId, Date.now() + days * 864e5);
  return token;
}
function sessionFor(kind, token) {
  if (!token) return null;
  const s = db.prepare('SELECT * FROM sessions WHERE token_hash = ? AND kind = ?').get(sha(token), kind);
  if (!s) return null;
  if (s.expires_at < Date.now()) { db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token)); return null; }
  return s;
}
const endSession = token => token && db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
const endSessionsOf = (kind, id) => db.prepare('DELETE FROM sessions WHERE kind = ? AND subject_id = ?').run(kind, id);

/* ---------- content collections ---------- */
const getContent = (key, dflt) => { const r = db.prepare('SELECT data FROM content WHERE key = ?').get(key); return r ? J(r.data) : dflt; };
const setContent = (key, val) => db.prepare('INSERT INTO content (key, data, updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at').run(key, JSON.stringify(val), now());

/* ---------- listings ---------- */
const DAY = 864e5;
function rowToListing(r) {
  const l = J(r.data) || {};
  // listedDays is always derived from the listing date so it stays correct over time
  if (l.listedAt) l.listedDays = Math.max(0, Math.floor((Date.now() - Date.parse(l.listedAt)) / DAY));
  return Object.assign(l, { id: r.id, published: !!r.published, views: r.views, tours: r.tours, createdAt: r.created_at, updatedAt: r.updated_at, sort: r.sort });
}
function allListings({ publishedOnly = false } = {}) {
  return db.prepare(`SELECT * FROM listings ${publishedOnly ? 'WHERE published = 1' : ''} ORDER BY sort, created_at`).all().map(rowToListing);
}
const getListing = id => { const r = db.prepare('SELECT * FROM listings WHERE id = ?').get(id); return r ? rowToListing(r) : null; };
const STORED_SKIP = ['id', 'published', 'views', 'tours', 'createdAt', 'updatedAt', 'sort', 'listedDays'];
function saveListing(l, { isNew = false } = {}) {
  const data = {}; for (const k in l) if (!STORED_SKIP.includes(k)) data[k] = l[k];
  const t = now();
  if (isNew) {
    const sort = (db.prepare('SELECT MIN(sort) AS m FROM listings').get().m ?? 0) - 1; // new listings go first
    db.prepare('INSERT INTO listings (id, data, sort, published, created_at, updated_at) VALUES (?,?,?,?,?,?)').run(l.id, JSON.stringify(data), sort, l.published === false ? 0 : 1, t, t);
  } else {
    db.prepare('UPDATE listings SET data = ?, published = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(data), l.published === false ? 0 : 1, t, l.id);
  }
  return getListing(l.id);
}

/* ---------- seeding from the site's bundled data ---------- */
function loadSiteData() {
  const sandbox = { window: {}, Date, Math, JSON, Object, Array, Set, String, Number };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8'), sandbox, { filename: 'data.js' });
  return JSON.parse(JSON.stringify(sandbox.window.MERIDIAN_DATA, (k, v) => typeof v === 'function' ? undefined : v));
}
function seedIfEmpty() {
  if (db.prepare('SELECT COUNT(*) AS n FROM listings').get().n) return false;
  const D = loadSiteData(), t = Date.now();
  db.exec('BEGIN');
  try {
    D.listings.forEach((l, i) => {
      const data = Object.assign({}, l, { listedAt: new Date(t - (l.listedDays || 0) * DAY).toISOString().slice(0, 10) });
      delete data.listedDays;
      db.prepare('INSERT INTO listings (id, data, sort, published, created_at, updated_at) VALUES (?,?,?,1,?,?)').run(l.id, JSON.stringify(data), i, now(), now());
    });
    setContent('advisors', D.advisors);
    setContent('articles', D.articles);
    setContent('destinations', D.destinations);
    setContent('pages', Object.entries(D.pages).map(([id, p]) => Object.assign({ id }, p)));
    setContent('img', D.IMG);
    setContent('settings', { siteName: 'Meridian', leadWebhook: '', notifyEmail: '', mapTiles: '', mapAttribution: '', mapTint: true, leadAutoAssign: true });
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return true;
}

function audit(admin, action, target, detail) {
  db.prepare('INSERT INTO audit (admin_id, admin_name, action, target, detail, at) VALUES (?,?,?,?,?,?)').run(admin ? admin.id : null, admin ? admin.name : 'system', action, target || null, detail ? JSON.stringify(detail) : null, now());
}

module.exports = { db, now, J, hashPassword, checkPassword, newSession, sessionFor, endSession, endSessionsOf, getContent, setContent, allListings, getListing, saveListing, seedIfEmpty, audit };
