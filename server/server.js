/* Meridian server: serves the public site, its JSON API and the admin dashboard at /admin.
   Node 22.5+ only, no packages:  node server/server.js   (PORT, HOST, MERIDIAN_DB env vars)
   First visit to /admin creates the owner account (or set ADMIN_EMAIL + ADMIN_PASSWORD). */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const M = require('./db');
const { db, now, J } = M;

const ROOT = path.join(__dirname, '..');
const UPLOADS = path.join(__dirname, 'data', 'uploads');
fs.mkdirSync(UPLOADS, { recursive: true });
const PORT = +process.env.PORT || 8000, HOST = process.env.HOST || '127.0.0.1';
const PROD = process.env.NODE_ENV === 'production';

M.seedIfEmpty();
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && !db.prepare('SELECT 1 FROM admins WHERE email = ?').get(process.env.ADMIN_EMAIL.toLowerCase())) {
  db.prepare('INSERT INTO admins (name, email, hash, role, created_at) VALUES (?,?,?,?,?)').run(process.env.ADMIN_NAME || 'Owner', process.env.ADMIN_EMAIL.toLowerCase(), M.hashPassword(process.env.ADMIN_PASSWORD), 'owner', now());
}

/* ---------------- http helpers ---------------- */
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const bad = (msg, status = 400) => { throw new HttpError(status, msg); };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
const SECURITY = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' };

function send(res, status, body, headers = {}) {
  const isBuf = Buffer.isBuffer(body), isStr = typeof body === 'string';
  const payload = isBuf || isStr ? body : JSON.stringify(body);
  res.writeHead(status, Object.assign({}, SECURITY, { 'Content-Type': isBuf || isStr ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers));
  res.end(payload);
}
function readBody(req, limit = 1e6) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { reject(new HttpError(413, 'That upload is too large.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function readJSON(req) {
  const b = await readBody(req); if (!b.length) return {};
  try { return JSON.parse(b.toString('utf8')); } catch { bad('Invalid JSON body.'); }
}
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
const adminCookie = (token, maxAge) => `mrd_admin=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${PROD ? '; Secure' : ''}`;
const clientIp = req => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;

/* simple fixed-window rate limiter (per IP + bucket) */
const hits = new Map();
function limit(req, bucket, max, windowMs) {
  const k = bucket + '|' + clientIp(req), t = Date.now(), h = hits.get(k);
  if (!h || t - h.start > windowMs) { hits.set(k, { start: t, n: 1 }); return; }
  if (++h.n > max) bad('Too many attempts. Please wait a few minutes and try again.', 429);
}
setInterval(() => { const t = Date.now(); for (const [k, h] of hits) if (t - h.start > 36e5) hits.delete(k); }, 6e5).unref();

/* ---------------- validation ---------------- */
const str = (v, max = 500) => v == null ? '' : String(v).trim().slice(0, max);
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const num = (v, d = null) => v === '' || v == null || isNaN(+v) ? d : +v;
const slug = s => str(s, 80).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const LEAD_TYPES = ['showing', 'rental', 'access', 'message', 'prequal', 'valuation', 'newsletter', 'contact', 'careers', 'password-reset'];
const LEAD_STATUSES = ['new', 'contacted', 'scheduled', 'won', 'lost', 'spam'];
const STATUSES = ['sale', 'rent', 'sold', 'offmarket'];
const TYPES = ['House', 'Estate', 'Condominium', 'Townhouse', 'Land'];
const AMENITIES = ['Waterfront', 'Pool', 'Guesthouse', 'Tennis', 'Elevator', 'Vineyard'];
const ROLES = ['owner', 'editor', 'agent'];

function cleanListing(b, existing) {
  const l = Object.assign({}, existing || {});
  const S = (k, max) => { if (k in b) l[k] = str(b[k], max); };
  const N = k => { if (k in b) l[k] = num(b[k]); };
  ['address', 'city', 'region', 'zip', 'country', 'badge', 'open', 'advisor', 'listedAt', 'soldOn'].forEach(k => S(k, 200));
  ['desc', 'hood'].forEach(k => S(k, 5000));
  ['price', 'beds', 'baths', 'sqft', 'acres', 'built', 'lat', 'lng', 'hoa', 'taxRate'].forEach(N);
  if ('status' in b) l.status = STATUSES.includes(b.status) ? b.status : bad('Unknown status.');
  if ('type' in b) l.type = TYPES.includes(b.type) ? b.type : bad('Unknown property type.');
  ['featured', 'exclusive', 'published'].forEach(k => { if (k in b) l[k] = !!b[k]; });
  if ('amenities' in b) l.amenities = [].concat(b.amenities || []).filter(a => AMENITIES.includes(a));
  if ('tags' in b) l.tags = [].concat(b.tags || []).map(t => str(t, 40)).filter(Boolean);
  if ('images' in b) l.images = [].concat(b.images || []).map(i => str(i, 600)).filter(Boolean).slice(0, 40);
  if ('rooms' in b) l.rooms = [].concat(b.rooms || []).map(r => [str(r[0], 120), str(r[1], 400)]).filter(r => r[0]).slice(0, 40);
  if ('history' in b) l.history = [].concat(b.history || []).map(r => [str(r[0], 20), str(r[1], 120), str(r[2], 60)]).filter(r => r[0] || r[1]).slice(0, 60);
  if ('tour' in b) l.tour = [].concat(b.tour || []).map(s => ({ img: str(s.img, 600), name: str(s.name, 80) || 'Room', note: str(s.note, 300), x: Math.min(95, Math.max(5, num(s.x, 50))), y: Math.min(92, Math.max(8, num(s.y, 50))) })).filter(s => s.img).slice(0, 30);
  // required fields & defaults
  for (const k of ['address', 'city', 'status', 'type', 'advisor']) if (!l[k]) bad(`Please fill in ${k}.`);
  if (l.price == null || l.price < 0) bad('Please enter a price.');
  if (l.lat == null || l.lng == null || Math.abs(l.lat) > 90 || Math.abs(l.lng) > 180) bad('Please place the listing on the map (latitude and longitude).');
  if (!M.getContent('advisors', []).some(a => a.id === l.advisor)) bad('Choose an advisor.');
  l.images = l.images && l.images.length ? l.images : bad('Add at least one photo.');
  l.amenities = l.amenities || []; l.tags = l.tags || []; l.rooms = l.rooms || []; l.history = l.history || [];
  l.beds = l.beds || 0; l.baths = l.baths || 0; l.sqft = l.sqft || 0; l.taxRate = l.taxRate ?? 0.011; l.hoa = l.hoa || 0;
  l.desc = l.desc || ''; l.hood = l.hood || ''; l.badge = l.badge || ({ sale: 'For sale', rent: 'For rent', sold: 'Sold', offmarket: 'Off-market' })[l.status];
  l.listedAt = l.listedAt || new Date().toISOString().slice(0, 10);
  if (l.status === 'sold' && !l.soldOn) l.soldOn = new Date().toISOString().slice(0, 10);
  if (!l.tour || !l.tour.length) l.tour = l.images.map((img, i) => ({ img, name: i === 0 ? 'Arrival' : (l.rooms[i - 1] || ['Room ' + (i + 1)])[0], note: (l.rooms[i - 1] || [])[1] || '', x: [58, 42, 64, 36, 54, 47][i % 6], y: [46, 56, 38, 44, 62, 34][i % 6] }));
  if (l.published === undefined) l.published = true;
  return l;
}

/* ---------------- public data for the site ---------------- */
function siteData() {
  return {
    listings: M.allListings({ publishedOnly: true }).map(l => { const o = Object.assign({}, l); delete o.views; delete o.tours; delete o.createdAt; delete o.updatedAt; delete o.sort; delete o.published; return o; }),
    advisors: M.getContent('advisors', []), articles: M.getContent('articles', []), destinations: M.getContent('destinations', []),
    pages: Object.fromEntries(M.getContent('pages', []).map(p => { const o = Object.assign({}, p); delete o.id; return [p.id, o]; })),
    IMG: M.getContent('img', {}),
  };
}
function dataJs() {
  const d = JSON.stringify(siteData()).replace(/</g, '\\u003c');
  return `/* Generated by the Meridian server from its database. Edit content in /admin. */
(function () {
  const U = (id, w = 1400) => /^(https?:)?\\//.test(id) ? id : \`https://images.unsplash.com/photo-\${id}?auto=format&fit=crop&w=\${w}&q=80\`;
  window.MERIDIAN_DATA = Object.assign({ U }, ${d});
})();\n`;
}
function siteConfig() {
  const s = M.getContent('settings', {});
  const c = { apiBase: '/api', leadEndpoint: '/api/leads', events: true };
  if (s.mapTiles) { c.mapTiles = s.mapTiles; c.mapAttribution = s.mapAttribution || ''; }
  if (s.mapTint === false) c.mapTint = false;
  return c;
}

/* ---------------- auth ---------------- */
function currentUser(req) {
  const m = /^Bearer\s+(.+)$/.exec(req.headers.authorization || ''); if (!m) return null;
  const s = M.sessionFor('user', m[1]); if (!s) return null;
  const u = db.prepare('SELECT * FROM users WHERE id = ? AND disabled = 0').get(s.subject_id);
  return u ? Object.assign(u, { token: m[1] }) : null;
}
function currentAdmin(req) {
  const t = cookies(req).mrd_admin; const s = M.sessionFor('admin', t); if (!s) return null;
  const a = db.prepare('SELECT id, name, email, role, advisor_id, disabled FROM admins WHERE id = ?').get(s.subject_id);
  return a && !a.disabled ? Object.assign(a, { token: t }) : null;
}
function requireAdmin(req, roles) {
  const a = currentAdmin(req); if (!a) bad('Please sign in.', 401);
  // cross-site protection on top of SameSite=Strict: mutating calls must come from our own pages
  if (req.method !== 'GET' && req.headers['x-meridian-admin'] !== '1') bad('Missing request header.', 403);
  if (roles && !roles.includes(a.role)) bad('Your role cannot do that.', 403);
  return a;
}
const publicAdmin = a => ({ id: a.id, name: a.name, email: a.email, role: a.role, advisorId: a.advisor_id || null, disabled: !!a.disabled, createdAt: a.created_at, lastLogin: a.last_login });

/* ---------------- leads ---------------- */
function leadRow(r) {
  return { id: r.id, type: r.type, status: r.status, name: r.name, email: r.email, phone: r.phone, listingId: r.listing_id, advisor: r.advisor, data: J(r.data) || {}, notes: J(r.notes) || [], createdAt: r.created_at, updatedAt: r.updated_at };
}
function leadsFor(admin) {
  const rows = db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all().map(leadRow);
  return admin.role === 'agent' ? rows.filter(l => l.advisor && l.advisor === admin.advisor_id) : rows;
}
async function forwardLead(lead) {
  const hook = M.getContent('settings', {}).leadWebhook; if (!hook) return;
  try { await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead), signal: AbortSignal.timeout(8000) }); }
  catch (e) { console.warn('[meridian] lead webhook failed:', e.message); }
}

/* ---------------- stats ---------------- */
function stats(admin) {
  const L = M.allListings(), leads = leadsFor(admin), day = 864e5, t = Date.now();
  const since = d => leads.filter(l => t - Date.parse(l.createdAt) < d * day).length;
  const byDay = []; for (let i = 29; i >= 0; i--) { const d = new Date(t - i * day).toISOString().slice(0, 10); byDay.push({ date: d, n: leads.filter(l => l.createdAt.slice(0, 10) === d).length }); }
  const count = (arr, f) => arr.reduce((m, x) => (m[f(x)] = (m[f(x)] || 0) + 1, m), {});
  const ev = db.prepare("SELECT kind, COUNT(*) AS n FROM events WHERE at >= ? GROUP BY kind").all(new Date(t - 30 * day).toISOString());
  const active = L.filter(l => l.published && (l.status === 'sale' || l.status === 'rent'));
  return {
    listings: { total: L.length, published: L.filter(l => l.published).length, drafts: L.filter(l => !l.published).length, active: active.length, byStatus: count(L, l => l.status), byType: count(L, l => l.type),
      activeValue: active.filter(l => l.status === 'sale').reduce((s, l) => s + l.price, 0) },
    leads: { total: leads.length, last7: since(7), prev7: since(14) - since(7), last30: since(30), open: leads.filter(l => ['new', 'contacted', 'scheduled'].includes(l.status)).length, new: leads.filter(l => l.status === 'new').length,
      byType: count(leads, l => l.type), byStatus: count(leads, l => l.status), byDay },
    users: { total: db.prepare('SELECT COUNT(*) AS n FROM users').get().n, last30: db.prepare('SELECT COUNT(*) AS n FROM users WHERE created_at >= ?').get(new Date(t - 30 * day).toISOString()).n,
      saved: db.prepare('SELECT COUNT(*) AS n FROM saved').get().n },
    events: Object.fromEntries(ev.map(e => [e.kind, e.n])),
    topListings: L.filter(l => l.views || l.tours).sort((a, b) => (b.views + b.tours * 2) - (a.views + a.tours * 2)).slice(0, 6).map(l => ({ id: l.id, address: l.address, city: l.city, views: l.views, tours: l.tours, image: l.images[0] })),
    mostSaved: db.prepare('SELECT listing_id AS id, COUNT(*) AS n FROM saved GROUP BY listing_id ORDER BY n DESC LIMIT 5').all(),
    recentLeads: leads.slice(0, 6),
  };
}

/* ---------------- router ---------------- */
const routes = [];
const route = (method, pattern, handler) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), handler });

// ---- public API (used by the site through js/api.js) ----
route('GET', '/api/health', () => ({ ok: true, time: now() }));
route('GET', '/api/listings', () => siteData().listings);
route('GET', '/api/content', () => siteData());
route('POST', '/api/leads', async (req) => {
  limit(req, 'lead', 20, 36e5);
  const b = await readJSON(req);
  const type = LEAD_TYPES.includes(b.type) ? b.type : bad('Unknown form.');
  if (b.website) return { ok: true }; // honeypot
  const email = str(b.email, 200).toLowerCase();
  if (email && !isEmail(email)) bad('Please enter a valid email address.');
  if (type !== 'password-reset' && !email && !str(b.phone)) bad('Please include an email or phone number.');
  const listingId = b.listing && typeof b.listing === 'object' ? str(b.listing.id, 80) : str(b.listing, 80);
  const listing = listingId ? M.getListing(listingId) : null;
  const advisors = M.getContent('advisors', []);
  const settings = M.getContent('settings', {});
  let advisor = (advisors.find(a => a.email && a.email === str(b.advisor, 200)) || {}).id || null;
  if (!advisor && listing && settings.leadAutoAssign !== false) advisor = listing.advisor;
  const data = {}; for (const [k, v] of Object.entries(b)) if (!['type', 'website'].includes(k)) data[k] = typeof v === 'object' ? v : str(v, 4000);
  data.ip = clientIp(req); data.userAgent = str(req.headers['user-agent'], 300);
  const t = now();
  const r = db.prepare('INSERT INTO leads (type, name, email, phone, listing_id, advisor, data, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(type, str(b.name, 200), email, str(b.phone, 60), listing ? listing.id : null, advisor, JSON.stringify(data), t, t);
  const lead = leadRow(db.prepare('SELECT * FROM leads WHERE id = ?').get(r.lastInsertRowid));
  forwardLead(lead);
  return { ok: true, id: lead.id };
});
route('POST', '/api/events', async (req) => {
  limit(req, 'event', 300, 36e5);
  const b = await readJSON(req);
  if (!['view', 'tour', 'search'].includes(b.kind)) return { ok: false };
  const id = str(b.listing, 80) || null;
  db.prepare('INSERT INTO events (kind, listing_id, at) VALUES (?,?,?)').run(b.kind, id, now());
  if (id && b.kind === 'view') db.prepare('UPDATE listings SET views = views + 1 WHERE id = ?').run(id);
  if (id && b.kind === 'tour') db.prepare('UPDATE listings SET tours = tours + 1 WHERE id = ?').run(id);
  return { ok: true };
});
route('POST', '/api/auth/signup', async (req) => {
  limit(req, 'signup', 10, 36e5);
  const b = await readJSON(req);
  const name = str(b.name, 120), email = str(b.email, 200).toLowerCase(), pw = String(b.password || '');
  if (!name) bad('Please enter your name.'); if (!isEmail(email)) bad('Please enter a valid email address.');
  if (pw.length < 8) bad('Use at least 8 characters for your password.');
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) bad('An account with this email already exists. Sign in instead.', 409);
  const r = db.prepare('INSERT INTO users (name, email, hash, created_at, last_login) VALUES (?,?,?,?,?)').run(name, email, M.hashPassword(pw), now(), now());
  return { name, email, token: M.newSession('user', r.lastInsertRowid, 60) };
});
route('POST', '/api/auth/signin', async (req) => {
  limit(req, 'signin', 15, 9e5);
  const b = await readJSON(req);
  const email = str(b.email, 200).toLowerCase();
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!u || !M.checkPassword(b.password, u.hash)) bad('That email and password don’t match an account.', 401);
  if (u.disabled) bad('This account has been disabled. Contact us for help.', 403);
  db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(now(), u.id);
  return { name: u.name, email: u.email, token: M.newSession('user', u.id, 60) };
});
route('POST', '/api/auth/signout', (req) => { const u = currentUser(req); if (u) M.endSession(u.token); return { ok: true }; });
route('GET', '/api/me/saved', (req) => {
  const u = currentUser(req) || bad('Please sign in.', 401);
  return { ids: db.prepare('SELECT listing_id FROM saved WHERE user_id = ? ORDER BY created_at').all(u.id).map(r => r.listing_id) };
});
route('PUT', '/api/me/saved', async (req) => {
  const u = currentUser(req) || bad('Please sign in.', 401);
  const ids = [...new Set([].concat((await readJSON(req)).ids || []).map(i => str(i, 80)).filter(Boolean))].slice(0, 500);
  db.exec('BEGIN');
  try {
    const keep = new Set(ids), have = db.prepare('SELECT listing_id FROM saved WHERE user_id = ?').all(u.id).map(r => r.listing_id);
    have.filter(i => !keep.has(i)).forEach(i => db.prepare('DELETE FROM saved WHERE user_id = ? AND listing_id = ?').run(u.id, i));
    ids.filter(i => !have.includes(i)).forEach(i => db.prepare('INSERT INTO saved (user_id, listing_id, created_at) VALUES (?,?,?)').run(u.id, i, now()));
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return { ids };
});

// ---- admin: session ----
route('GET', '/api/admin/setup', () => ({ needsSetup: !db.prepare('SELECT COUNT(*) AS n FROM admins').get().n }));
route('POST', '/api/admin/setup', async (req, res) => {
  if (db.prepare('SELECT COUNT(*) AS n FROM admins').get().n) bad('Setup is already done. Sign in instead.', 409);
  const b = await readJSON(req);
  const name = str(b.name, 120), email = str(b.email, 200).toLowerCase();
  if (!name || !isEmail(email)) bad('Enter your name and a valid email.');
  if (String(b.password || '').length < 10) bad('Use at least 10 characters for the owner password.');
  const r = db.prepare('INSERT INTO admins (name, email, hash, role, created_at, last_login) VALUES (?,?,?,?,?,?)').run(name, email, M.hashPassword(b.password), 'owner', now(), now());
  res.setHeader('Set-Cookie', adminCookie(M.newSession('admin', r.lastInsertRowid, 7), 7 * 86400));
  M.audit({ id: r.lastInsertRowid, name }, 'setup', 'owner account');
  return { ok: true };
});
route('POST', '/api/admin/login', async (req, res) => {
  limit(req, 'admin-login', 10, 9e5);
  const b = await readJSON(req);
  const a = db.prepare('SELECT * FROM admins WHERE email = ?').get(str(b.email, 200).toLowerCase());
  if (!a || !M.checkPassword(b.password, a.hash)) bad('Wrong email or password.', 401);
  if (a.disabled) bad('This team account is disabled.', 403);
  db.prepare('UPDATE admins SET last_login = ? WHERE id = ?').run(now(), a.id);
  res.setHeader('Set-Cookie', adminCookie(M.newSession('admin', a.id, 7), 7 * 86400));
  M.audit(a, 'login');
  return publicAdmin(a);
});
route('POST', '/api/admin/logout', (req, res) => { const a = currentAdmin(req); if (a) M.endSession(a.token); res.setHeader('Set-Cookie', adminCookie('', 0)); return { ok: true }; });
route('GET', '/api/admin/me', (req) => { const a = requireAdmin(req); return Object.assign(publicAdmin(db.prepare('SELECT * FROM admins WHERE id = ?').get(a.id)), { options: { statuses: STATUSES, types: TYPES, amenities: AMENITIES, leadStatuses: LEAD_STATUSES, leadTypes: LEAD_TYPES, roles: ROLES } }); });
route('PUT', '/api/admin/me/password', async (req) => {
  const a = requireAdmin(req), b = await readJSON(req), row = db.prepare('SELECT * FROM admins WHERE id = ?').get(a.id);
  if (!M.checkPassword(b.current, row.hash)) bad('Your current password is wrong.', 401);
  if (String(b.password || '').length < 10) bad('Use at least 10 characters.');
  db.prepare('UPDATE admins SET hash = ? WHERE id = ?').run(M.hashPassword(b.password), a.id);
  M.audit(a, 'change password'); return { ok: true };
});

// ---- admin: dashboard ----
route('GET', '/api/admin/stats', (req) => stats(requireAdmin(req)));
route('GET', '/api/admin/audit', (req) => { requireAdmin(req, ['owner']); return db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 300').all().map(r => Object.assign(r, { detail: J(r.detail) })); });

// ---- admin: listings ----
route('GET', '/api/admin/listings', (req) => { requireAdmin(req); return M.allListings(); });
route('GET', '/api/admin/listings/:id', (req, res, p) => { requireAdmin(req); return M.getListing(p.id) || bad('Listing not found.', 404); });
route('POST', '/api/admin/listings', async (req) => {
  const a = requireAdmin(req, ['owner', 'editor']), b = await readJSON(req);
  let id = slug(b.id || b.address || ''); if (!id) bad('Please fill in the address.');
  if (M.getListing(id)) { let n = 2; while (M.getListing(id + '-' + n)) n++; id += '-' + n; }
  const l = cleanListing(b); l.id = id;
  const saved = M.saveListing(l, { isNew: true }); M.audit(a, 'create listing', id); return saved;
});
route('PUT', '/api/admin/listings/:id', async (req, res, p) => {
  const a = requireAdmin(req, ['owner', 'editor']), cur = M.getListing(p.id) || bad('Listing not found.', 404);
  const b = await readJSON(req), l = cleanListing(b, cur); l.id = cur.id;
  const changed = Object.keys(b).filter(k => JSON.stringify(b[k]) !== JSON.stringify(cur[k]));
  const saved = M.saveListing(l); M.audit(a, 'update listing', p.id, { fields: changed.slice(0, 20) }); return saved;
});
route('POST', '/api/admin/listings/:id/duplicate', (req, res, p) => {
  const a = requireAdmin(req, ['owner', 'editor']), cur = M.getListing(p.id) || bad('Listing not found.', 404);
  let id = cur.id + '-copy', n = 2; while (M.getListing(id)) id = cur.id + '-copy-' + n++;
  const l = Object.assign({}, cur, { id, address: cur.address + ' (copy)', published: false, featured: false, listedAt: new Date().toISOString().slice(0, 10) });
  const saved = M.saveListing(l, { isNew: true }); M.audit(a, 'duplicate listing', p.id, { to: id }); return saved;
});
route('PUT', '/api/admin/listings-order', async (req) => {
  const a = requireAdmin(req, ['owner', 'editor']), ids = (await readJSON(req)).ids || [];
  ids.forEach((id, i) => db.prepare('UPDATE listings SET sort = ? WHERE id = ?').run(i, str(id, 80)));
  M.audit(a, 'reorder listings'); return { ok: true };
});
route('POST', '/api/admin/listings-bulk', async (req) => {
  const a = requireAdmin(req, ['owner', 'editor']), b = await readJSON(req), ids = [].concat(b.ids || []);
  for (const id of ids) {
    const cur = M.getListing(id); if (!cur) continue;
    if (b.action === 'delete') { db.prepare('DELETE FROM listings WHERE id = ?').run(id); db.prepare('DELETE FROM saved WHERE listing_id = ?').run(id); continue; }
    const patch = b.action === 'publish' ? { published: true } : b.action === 'unpublish' ? { published: false } : b.action === 'feature' ? { featured: true } : b.action === 'unfeature' ? { featured: false } : STATUSES.includes(b.action) ? { status: b.action } : bad('Unknown action.');
    M.saveListing(cleanListing(patch, cur));
  }
  M.audit(a, 'bulk ' + b.action, ids.length + ' listings', { ids: ids.slice(0, 50) }); return { ok: true };
});
route('DELETE', '/api/admin/listings/:id', (req, res, p) => {
  const a = requireAdmin(req, ['owner', 'editor']); M.getListing(p.id) || bad('Listing not found.', 404);
  db.prepare('DELETE FROM listings WHERE id = ?').run(p.id); db.prepare('DELETE FROM saved WHERE listing_id = ?').run(p.id);
  M.audit(a, 'delete listing', p.id); return { ok: true };
});

// ---- admin: leads ----
route('GET', '/api/admin/leads', (req) => leadsFor(requireAdmin(req)));
route('PUT', '/api/admin/leads/:id', async (req, res, p) => {
  const a = requireAdmin(req), b = await readJSON(req);
  const lead = leadsFor(a).find(l => l.id === +p.id) || bad('Lead not found.', 404);
  const sets = [], vals = [];
  if ('status' in b) { if (!LEAD_STATUSES.includes(b.status)) bad('Unknown status.'); sets.push('status = ?'); vals.push(b.status); }
  if ('advisor' in b && a.role !== 'agent') { sets.push('advisor = ?'); vals.push(str(b.advisor, 80) || null); }
  if (b.note) { const notes = lead.notes.concat([{ at: now(), by: a.name, text: str(b.note, 4000) }]); sets.push('notes = ?'); vals.push(JSON.stringify(notes)); }
  if (sets.length) db.prepare(`UPDATE leads SET ${sets.join(', ')}, updated_at = ? WHERE id = ?`).run(...vals, now(), lead.id);
  M.audit(a, 'update lead', '#' + lead.id, { status: b.status, advisor: b.advisor, note: !!b.note });
  return leadRow(db.prepare('SELECT * FROM leads WHERE id = ?').get(lead.id));
});
route('DELETE', '/api/admin/leads/:id', (req, res, p) => {
  const a = requireAdmin(req, ['owner', 'editor']);
  db.prepare('DELETE FROM leads WHERE id = ?').run(+p.id); M.audit(a, 'delete lead', '#' + p.id); return { ok: true };
});
route('GET', '/api/admin/leads.csv', (req, res) => {
  const a = requireAdmin(req), q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = [['id', 'created', 'type', 'status', 'name', 'email', 'phone', 'listing', 'advisor', 'message', 'date', 'time']]
    .concat(leadsFor(a).map(l => [l.id, l.createdAt, l.type, l.status, l.name, l.email, l.phone, l.listingId, l.advisor, l.data.message, l.data.date, l.data.time]));
  M.audit(a, 'export leads');
  send(res, 200, '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n'), { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="meridian-leads-${new Date().toISOString().slice(0, 10)}.csv"` });
});

// ---- admin: site accounts ----
route('GET', '/api/admin/users', (req) => {
  requireAdmin(req, ['owner', 'editor']);
  return db.prepare('SELECT u.id, u.name, u.email, u.disabled, u.created_at AS createdAt, u.last_login AS lastLogin, (SELECT COUNT(*) FROM saved s WHERE s.user_id = u.id) AS saved FROM users u ORDER BY u.created_at DESC').all()
    .map(u => Object.assign(u, { disabled: !!u.disabled, savedIds: db.prepare('SELECT listing_id FROM saved WHERE user_id = ?').all(u.id).map(r => r.listing_id), leads: db.prepare('SELECT COUNT(*) AS n FROM leads WHERE email = ?').get(u.email).n }));
});
route('PUT', '/api/admin/users/:id', async (req, res, p) => {
  const a = requireAdmin(req, ['owner', 'editor']), b = await readJSON(req);
  db.prepare('UPDATE users SET disabled = ? WHERE id = ?').run(b.disabled ? 1 : 0, +p.id);
  if (b.disabled) M.endSessionsOf('user', +p.id);
  M.audit(a, b.disabled ? 'disable user' : 'enable user', '#' + p.id); return { ok: true };
});
route('DELETE', '/api/admin/users/:id', (req, res, p) => {
  const a = requireAdmin(req, ['owner']);
  M.endSessionsOf('user', +p.id); db.prepare('DELETE FROM users WHERE id = ?').run(+p.id);
  M.audit(a, 'delete user', '#' + p.id); return { ok: true };
});

// ---- admin: content collections (advisors, articles, destinations, pages) ----
const COLLECTIONS = {
  advisors: { id: b => slug(b.id || b.name), fields: { name: 120, title: 160, region: 160, closed: 40, years: 0, phone: 60, email: 200, photo: 600, bio: 4000 }, required: ['name', 'email'] },
  articles: { id: b => slug(b.id || b.title), fields: { kicker: 120, title: 200, img: 600, dek: 600, body: -1 }, required: ['title'] },
  destinations: { id: b => slug(b.id || b.name), fields: { name: 120, sub: 120, q: 120, img: 600 }, required: ['name', 'q', 'img'] },
  pages: { id: b => slug(b.id || b.title), fields: { title: 160, body: -1, form: 40 }, required: ['title'] },
};
function cleanItem(coll, b, existing) {
  const C = COLLECTIONS[coll], o = Object.assign({}, existing || {});
  for (const [k, max] of Object.entries(C.fields)) {
    if (!(k in b)) continue;
    if (max === -1) o[k] = [].concat(b[k] || []).map(x => str(x, 8000)).filter(Boolean);
    else if (max === 0) o[k] = num(b[k], 0);
    else o[k] = b[k] === null ? null : str(b[k], max);
  }
  for (const k of C.required) if (!o[k] || (Array.isArray(o[k]) && !o[k].length)) bad(`Please fill in ${k}.`);
  if (coll === 'advisors' && !isEmail(o.email)) bad('Enter a valid email for the advisor.');
  if (coll === 'pages' && o.form === '') delete o.form;
  return o;
}
route('GET', '/api/admin/content/:coll', (req, res, p) => { requireAdmin(req); COLLECTIONS[p.coll] || bad('Unknown collection.', 404); return M.getContent(p.coll, []); });
route('POST', '/api/admin/content/:coll', async (req, res, p) => {
  const a = requireAdmin(req, ['owner', 'editor']); COLLECTIONS[p.coll] || bad('Unknown collection.', 404);
  const b = await readJSON(req), list = M.getContent(p.coll, []);
  const item = cleanItem(p.coll, b); let id = COLLECTIONS[p.coll].id(b) || bad('Please fill in a name.');
  if (list.some(x => x.id === id)) { let n = 2; while (list.some(x => x.id === id + '-' + n)) n++; id += '-' + n; }
  item.id = id; list.push(item); M.setContent(p.coll, list); M.audit(a, 'create ' + p.coll.replace(/s$/, ''), id); return item;
});
route('PUT', '/api/admin/content/:coll/:id', async (req, res, p) => {
  const a = requireAdmin(req, ['owner', 'editor']); COLLECTIONS[p.coll] || bad('Unknown collection.', 404);
  const list = M.getContent(p.coll, []), i = list.findIndex(x => x.id === p.id); if (i < 0) bad('Not found.', 404);
  list[i] = Object.assign(cleanItem(p.coll, await readJSON(req), list[i]), { id: p.id });
  M.setContent(p.coll, list); M.audit(a, 'update ' + p.coll.replace(/s$/, ''), p.id); return list[i];
});
route('DELETE', '/api/admin/content/:coll/:id', (req, res, p) => {
  const a = requireAdmin(req, ['owner', 'editor']); COLLECTIONS[p.coll] || bad('Unknown collection.', 404);
  if (p.coll === 'advisors' && M.allListings().some(l => l.advisor === p.id)) bad('Reassign this advisor’s listings before deleting them.', 409);
  M.setContent(p.coll, M.getContent(p.coll, []).filter(x => x.id !== p.id)); M.audit(a, 'delete ' + p.coll.replace(/s$/, ''), p.id); return { ok: true };
});

// ---- admin: team ----
route('GET', '/api/admin/team', (req) => { requireAdmin(req, ['owner']); return db.prepare('SELECT * FROM admins ORDER BY created_at').all().map(publicAdmin); });
route('POST', '/api/admin/team', async (req) => {
  const a = requireAdmin(req, ['owner']), b = await readJSON(req);
  const name = str(b.name, 120), email = str(b.email, 200).toLowerCase();
  if (!name || !isEmail(email)) bad('Enter a name and valid email.');
  if (!ROLES.includes(b.role)) bad('Choose a role.');
  if (String(b.password || '').length < 10) bad('Use a temporary password of at least 10 characters.');
  if (db.prepare('SELECT 1 FROM admins WHERE email = ?').get(email)) bad('That email already has a team account.', 409);
  const r = db.prepare('INSERT INTO admins (name, email, hash, role, advisor_id, created_at) VALUES (?,?,?,?,?,?)').run(name, email, M.hashPassword(b.password), b.role, str(b.advisorId, 80) || null, now());
  M.audit(a, 'add team member', email, { role: b.role }); return publicAdmin(db.prepare('SELECT * FROM admins WHERE id = ?').get(r.lastInsertRowid));
});
route('PUT', '/api/admin/team/:id', async (req, res, p) => {
  const a = requireAdmin(req, ['owner']), b = await readJSON(req), id = +p.id;
  const t = db.prepare('SELECT * FROM admins WHERE id = ?').get(id) || bad('Not found.', 404);
  const owners = db.prepare("SELECT COUNT(*) AS n FROM admins WHERE role = 'owner' AND disabled = 0").get().n;
  if (t.role === 'owner' && owners === 1 && ((b.role && b.role !== 'owner') || b.disabled)) bad('Keep at least one active owner.', 409);
  if ('role' in b) { if (!ROLES.includes(b.role)) bad('Choose a role.'); db.prepare('UPDATE admins SET role = ? WHERE id = ?').run(b.role, id); }
  if ('advisorId' in b) db.prepare('UPDATE admins SET advisor_id = ? WHERE id = ?').run(str(b.advisorId, 80) || null, id);
  if ('disabled' in b) { db.prepare('UPDATE admins SET disabled = ? WHERE id = ?').run(b.disabled ? 1 : 0, id); if (b.disabled) M.endSessionsOf('admin', id); }
  if (b.password) { if (String(b.password).length < 10) bad('Use at least 10 characters.'); db.prepare('UPDATE admins SET hash = ? WHERE id = ?').run(M.hashPassword(b.password), id); M.endSessionsOf('admin', id); }
  M.audit(a, 'update team member', t.email, { role: b.role, disabled: b.disabled, password: !!b.password });
  return publicAdmin(db.prepare('SELECT * FROM admins WHERE id = ?').get(id));
});
route('DELETE', '/api/admin/team/:id', (req, res, p) => {
  const a = requireAdmin(req, ['owner']), id = +p.id;
  if (id === a.id) bad('You cannot remove yourself.', 409);
  const t = db.prepare('SELECT * FROM admins WHERE id = ?').get(id) || bad('Not found.', 404);
  M.endSessionsOf('admin', id); db.prepare('DELETE FROM admins WHERE id = ?').run(id);
  M.audit(a, 'remove team member', t.email); return { ok: true };
});

// ---- admin: settings & uploads ----
route('GET', '/api/admin/settings', (req) => { requireAdmin(req, ['owner']); return M.getContent('settings', {}); });
route('PUT', '/api/admin/settings', async (req) => {
  const a = requireAdmin(req, ['owner']), b = await readJSON(req), s = M.getContent('settings', {});
  for (const k of ['siteName', 'notifyEmail', 'mapTiles', 'mapAttribution']) if (k in b) s[k] = str(b[k], 600);
  if ('leadWebhook' in b) { const u = str(b.leadWebhook, 600); if (u && !/^https:\/\//.test(u)) bad('The webhook must be an https:// URL.'); s.leadWebhook = u; }
  for (const k of ['mapTint', 'leadAutoAssign']) if (k in b) s[k] = !!b[k];
  M.setContent('settings', s); M.audit(a, 'update settings'); return s;
});
route('POST', '/api/admin/uploads', async (req) => {
  const a = requireAdmin(req, ['owner', 'editor']);
  const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }[(req.headers['content-type'] || '').split(';')[0]];
  if (!ext) bad('Upload a JPG, PNG, WebP or GIF image.', 415);
  const buf = await readBody(req, 12e6); if (!buf.length) bad('The file is empty.');
  const sig = buf.subarray(0, 12).toString('hex');
  if (!/^ffd8ff|^89504e47|^52494646.{8}57454250|^47494638/.test(sig)) bad('That file is not a valid image.', 415);
  const name = crypto.randomBytes(9).toString('base64url') + ext;
  fs.writeFileSync(path.join(UPLOADS, name), buf);
  M.audit(a, 'upload image', name); return { url: '/uploads/' + name };
});

/* ---------------- static files ---------------- */
function serveFile(req, res, file, extraHeaders = {}) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return notFound(req, res);
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const etag = `"${st.size.toString(16)}-${st.mtimeMs.toString(16)}"`;
    if (req.headers['if-none-match'] === etag) { res.writeHead(304); return res.end(); }
    res.writeHead(200, Object.assign({}, SECURITY, { 'Content-Type': type, 'Content-Length': st.size, ETag: etag, 'Cache-Control': 'no-cache' }, extraHeaders));
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}
function notFound(req, res) { send(res, 404, req.url.startsWith('/api/') ? { error: 'Not found.' } : 'Not found.'); }
const BLOCKED = /^\/(server|\.git|\.claude|node_modules)(\/|$)|\/\.[^/]/;
function staticHandler(req, res, pathname) {
  if (pathname === '/' || pathname === '/index.html') {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
      .replace('<script src="js/api.js"></script>', `<script>window.MERIDIAN_CONFIG = ${JSON.stringify(siteConfig())};</script>\n  <script src="js/api.js"></script>`);
    return send(res, 200, html, { 'Content-Type': 'text/html; charset=utf-8' });
  }
  if (pathname === '/js/data.js') return send(res, 200, dataJs(), { 'Content-Type': 'text/javascript; charset=utf-8' });
  if (pathname === '/admin') { res.writeHead(301, { Location: '/admin/' }); return res.end(); }
  if (pathname === '/admin/') return serveFile(req, res, path.join(ROOT, 'admin', 'index.html'), { 'X-Frame-Options': 'DENY' });
  if (pathname.startsWith('/uploads/')) return serveFile(req, res, path.join(UPLOADS, path.basename(pathname)), { 'Cache-Control': 'public, max-age=31536000, immutable' });
  if (BLOCKED.test(pathname)) return notFound(req, res);
  const file = path.normalize(path.join(ROOT, pathname));
  if (!file.startsWith(ROOT + path.sep)) return notFound(req, res);
  serveFile(req, res, file);
}

/* ---------------- server ---------------- */
const server = http.createServer(async (req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return send(res, 400, 'Bad request'); }
  try {
    if (pathname.startsWith('/api/')) {
      const r = routes.find(r => r.method === req.method && r.re.test(pathname));
      if (!r) return notFound(req, res);
      const out = await r.handler(req, res, r.re.exec(pathname).groups || {});
      if (!res.headersSent) send(res, 200, out);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    staticHandler(req, res, pathname);
  } catch (e) {
    if (!(e instanceof HttpError)) console.error('[meridian]', req.method, pathname, e);
    if (!res.headersSent) send(res, e.status || 500, { error: e instanceof HttpError ? e.message : 'Something went wrong on our side.' });
  }
});
server.listen(PORT, HOST, () => console.log(`Meridian running at http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}  ·  dashboard: /admin`));
