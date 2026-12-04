/* Meridian data layer.
   Everything the UI sends or reads goes through MeridianAPI, so switching from the
   built-in browser storage to a real backend is a config change, not a rewrite.

   CONFIG
   - leadEndpoint: any URL that accepts a JSON POST (Formspree, Basin, Getform, your own API…).
     Every form (showings, messages, valuations, newsletter, careers…) is POSTed here as
     { type, ...fields, listing, page, submittedAt }. Leave empty to keep leads in this browser only.
   - apiBase: your own backend for accounts and saved homes (POST /auth/signup, /auth/signin,
     GET/PUT /me/saved). Leave empty to keep accounts in this browser only (fine for a demo,
     NOT secure for production: real accounts need a server).
   - mapTiles: map tile URL. OpenStreetMap's free tiles are fine for low traffic; for a busy
     production site use a keyed provider, e.g. 'https://api.maptiler.com/maps/dataviz/{z}/{x}/{y}.png?key=YOUR_KEY'
     (and set mapTint: false if the style already matches the site).
*/
window.MERIDIAN_CONFIG = Object.assign({
  leadEndpoint: '',
  apiBase: '',
  mapTiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  mapAttribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  mapTint: true,
}, window.MERIDIAN_CONFIG || {});

(function () {
  const C = window.MERIDIAN_CONFIG;
  const KEY = 'meridian:v1:';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* private mode: ignore */ } },
    del(k) { try { localStorage.removeItem(KEY + k); } catch { } },
  };

  async function sha256(text) {
    if (!crypto.subtle) return text;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  async function http(method, path, body) {
    const r = await fetch(C.apiBase + path, { method, headers: { 'Content-Type': 'application/json', ...(api.session() ? { Authorization: 'Bearer ' + api.session().token } : {}) }, body: body ? JSON.stringify(body) : undefined, credentials: 'include' });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.message || data.error || 'Request failed (' + r.status + ')');
    return data;
  }

  const api = {
    /* ---------- leads / forms ---------- */
    async submitLead(type, fields) {
      const payload = { type, ...fields, page: location.href, submittedAt: new Date().toISOString() };
      const user = api.session(); if (user) payload.account = user.email;
      if (C.leadEndpoint) {
        const r = await fetch(C.leadEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
        if (!r.ok) throw new Error('We could not send that just now. Please try again or call us.');
      }
      const leads = store.get('leads', []); leads.unshift(payload); store.set('leads', leads.slice(0, 200));
      return { ok: true };
    },
    myRequests() { const u = api.session(); return store.get('leads', []).filter(l => !u || l.account === u.email || l.email === u.email); },

    /* ---------- accounts ---------- */
    session() { return store.get('session', null); },
    async signUp({ name, email, password }) {
      email = email.trim().toLowerCase();
      if (C.apiBase) { const s = await http('POST', '/auth/signup', { name, email, password }); store.set('session', s); await api.syncSaved(); return s; }
      const users = store.get('users', {});
      if (users[email]) throw new Error('An account with this email already exists. Sign in instead.');
      users[email] = { name, email, hash: await sha256(email + ':' + password), created: Date.now() };
      store.set('users', users);
      const s = { name, email, token: 'local' }; store.set('session', s);
      await api.mergeSaved();
      return s;
    },
    async signIn({ email, password }) {
      email = email.trim().toLowerCase();
      if (C.apiBase) { const s = await http('POST', '/auth/signin', { email, password }); store.set('session', s); await api.syncSaved(); return s; }
      const u = store.get('users', {})[email];
      if (!u || u.hash !== await sha256(email + ':' + password)) throw new Error('That email and password don’t match an account.');
      const s = { name: u.name, email, token: 'local' }; store.set('session', s);
      await api.mergeSaved();
      return s;
    },
    signOut() { if (C.apiBase && api.session()) http('POST', '/auth/signout').catch(() => { }); store.del('session'); },

    /* ---------- saved homes (per account, or anonymous) ---------- */
    savedKey() { const u = api.session(); return 'saved:' + (u ? u.email : 'guest'); },
    saved() { return store.get(api.savedKey(), []); },
    async setSaved(ids) {
      store.set(api.savedKey(), ids);
      if (C.apiBase && api.session()) http('PUT', '/me/saved', { ids }).catch(() => { });
      return ids;
    },
    async syncSaved() { // server account: union of the account's saved homes and any saved while signed out
      try {
        const { ids } = await http('GET', '/me/saved');
        const all = new Set(ids); store.get('saved:guest', []).forEach(id => all.add(id)); store.del('saved:guest');
        store.set(api.savedKey(), [...all]);
        if (all.size !== ids.length) await http('PUT', '/me/saved', { ids: [...all] });
      } catch (e) { if (/sign in/i.test(e.message)) store.del('session'); }
    },
    track(kind, listing) { // anonymous view / tour counts for the dashboard (server only)
      if (!C.apiBase || !C.events) return;
      try { fetch(C.apiBase + '/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, listing }), keepalive: true }); } catch { }
    },
    async mergeSaved() { // keep homes saved before signing in
      const guest = store.get('saved:guest', []);
      if (!guest.length) return;
      const mine = new Set(api.saved()); guest.forEach(id => mine.add(id));
      await api.setSaved([...mine]); store.del('saved:guest');
    },

    /* ---------- listings ---------- */
    async listings() {
      if (C.apiBase) { try { return await http('GET', '/listings'); } catch { /* fall back to bundled data */ } }
      return window.MERIDIAN_DATA.listings;
    },
  };
  window.MeridianAPI = api;
})();
