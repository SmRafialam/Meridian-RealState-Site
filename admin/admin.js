/* Meridian dashboard — listings, 3D tours, leads, accounts, content, team and settings.
   Talks to the Meridian server's /api/admin endpoints with a same-site, HttpOnly session cookie. */
(function () {
  'use strict';
  const app = document.getElementById('app');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const U = (id, w = 800) => !id ? '' : /^(https?:)?\//.test(id) ? id : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;
  const money = n => n == null ? '—' : '$' + Math.round(n).toLocaleString('en-US');
  const short = n => n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? '$' + (+(n / 1e6).toFixed(1)) + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + n;
  const priceOf = l => l.status === 'rent' ? money(l.price) + '/mo' : money(l.price);
  const initials = n => String(n || '?').split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase();
  const clone = o => JSON.parse(JSON.stringify(o));
  const ago = iso => {
    if (!iso) return '—'; const s = (Date.now() - Date.parse(iso)) / 1000;
    if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.floor(s / 86400) + ' d ago';
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: new Date(iso).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  };
  const fullDate = iso => iso ? new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

  /* ---------- icons ---------- */
  const P = {
    home: 'M3 11 12 4l9 7M5 10v10h14V10', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', inbox: 'M3 13h5l1 3h6l1-3h5M5 5h14l2 8v6H3v-6z',
    users: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M21 19v-1a4 4 0 0 0-3-3.9M15 4.1a3 3 0 0 1 0 5.8',
    badge: 'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8M6 21v-1a6 6 0 0 1 12 0v1', book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5', pin: 'M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12M12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
    file: 'M14 3H6v18h12V7zM14 3v4h4', shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z', cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.6 15H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 9.7 4.4V4a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2', plus: 'M12 5v14M5 12h14', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4', out: 'M15 4h4v16h-4M10 17l5-5-5-5M15 12H3',
    ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', down: 'M12 4v12M6 10l6 6 6-6M4 20h16', up: 'M18 15l-6-6-6 6', dn: 'M6 9l6 6 6-6', x: 'M6 6l12 12M18 6 6 18', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', menu: 'M4 7h16M4 12h16M4 17h16', key: 'M15 7a4 4 0 1 1-3.5 6L5 19l-2-2 1-1 2 1 1-1-1-2 3.5-3.5A4 4 0 0 1 15 7', play: 'M8 5v14l11-7z', star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z', upload: 'M12 16V4M6 10l6-6 6 6M4 20h16',
  };
  const I = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;

  /* ---------- api ---------- */
  async function api(method, path, body, raw) {
    const opt = { method, headers: { 'X-Meridian-Admin': '1' }, credentials: 'same-origin' };
    if (raw) { opt.body = raw; opt.headers['Content-Type'] = raw.type || 'application/octet-stream'; }
    else if (body !== undefined) { opt.body = JSON.stringify(body); opt.headers['Content-Type'] = 'application/json'; }
    const r = await fetch('/api/admin' + path, opt);
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 && path !== '/login') { me = null; renderLogin(); throw new Error(data.error || 'Please sign in.'); }
    if (!r.ok) throw new Error(data.error || 'Request failed (' + r.status + ')');
    return data;
  }
  async function upload(file) {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('Upload a JPG, PNG, WebP or GIF image.');
    if (file.size > 12e6) throw new Error('Images must be under 12 MB.');
    return (await api('POST', '/uploads', undefined, file)).url;
  }

  /* ---------- toast & dialogs ---------- */
  let toastT;
  function toast(msg, opts = {}) {
    const t = $('#toast'); clearTimeout(toastT);
    t.className = 'toast' + (opts.error ? ' err' : ''); t.innerHTML = `<span>${esc(msg)}</span>${opts.action ? `<button type="button">${esc(opts.action)}</button>` : ''}`;
    t.hidden = false; if (opts.action) t.querySelector('button').onclick = () => { t.hidden = true; opts.onAction(); };
    toastT = setTimeout(() => t.hidden = true, opts.action ? 7000 : 3200);
  }
  const fail = e => toast(e.message || String(e), { error: true });
  const dlg = $('#dlg'), dbox = $('.dlg-box', dlg);
  let dlgResolve = null, dlgReturn = null;
  function openDialog({ title, body, foot, wide, onOpen }) {
    dlgReturn = document.activeElement;
    dbox.className = 'dlg-box' + (wide ? ' wide' : '');
    dbox.innerHTML = `<div class="dlg-h"><h2 id="dlgTitle">${esc(title)}</h2><button type="button" class="iconbtn" data-dlg-close aria-label="Close">${I('x')}</button></div><div class="dlg-b">${body}</div>${foot ? `<div class="dlg-f">${foot}</div>` : ''}`;
    dlg.hidden = false;
    const f = dbox.querySelector('input:not([type=hidden]),select,textarea,button.dark'); (f || dbox).focus && (f || dbox.querySelector('button')).focus();
    if (onOpen) onOpen(dbox);
    return new Promise(r => dlgResolve = r);
  }
  function closeDialog(v) { if (dlg.hidden) return; dlg.hidden = true; dbox.innerHTML = ''; const r = dlgResolve; dlgResolve = null; if (r) r(v); if (dlgReturn && dlgReturn.focus) dlgReturn.focus(); }
  dlg.addEventListener('click', e => { if (e.target.closest('[data-dlg-close]')) closeDialog(null); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden) closeDialog(null); });
  function confirmBox(title, text, okLabel = 'Delete', danger = true) {
    return openDialog({ title, body: `<p style="margin:0;line-height:1.55">${text}</p>`, foot: `<button type="button" class="btn" data-dlg-close>Cancel</button><button type="button" class="btn ${danger ? 'danger' : 'dark'}" id="dlgOk">${esc(okLabel)}</button>`,
      onOpen: b => { b.querySelector('#dlgOk').onclick = () => closeDialog(true); b.querySelector('#dlgOk').focus(); } });
  }
  /* form dialog: fields = [{k,label,type,options,value,required,hint,span}] → resolves with values, or null */
  function formDialog(title, fields, { submit = 'Save', wide, onSubmit } = {}) {
    const body = `<div class="formerr" hidden></div><div class="grid g2">${fields.map(fieldHTML).join('')}</div>`;
    return openDialog({ title, wide, body, foot: `<button type="button" class="btn" data-dlg-close>Cancel</button><button type="button" class="btn dark" id="dlgOk">${esc(submit)}</button>`,
      onOpen: b => {
        bindImageFields(b);
        b.querySelector('#dlgOk').onclick = async () => {
          const vals = readFields(b, fields), errEl = b.querySelector('.formerr');
          const missing = fields.find(f => f.required && !String(vals[f.k] ?? '').trim());
          if (missing) { errEl.textContent = `Please fill in ${missing.label.toLowerCase()}.`; errEl.hidden = false; return; }
          const btn = b.querySelector('#dlgOk'); btn.disabled = true;
          try { const out = onSubmit ? await onSubmit(vals) : vals; closeDialog(out ?? vals); }
          catch (e) { errEl.textContent = e.message; errEl.hidden = false; btn.disabled = false; }
        };
      } });
  }
  function fieldHTML(f) {
    const id = 'f_' + f.k, v = f.value ?? '', span = f.span ? ` span${f.span}` : '';
    const label = `<span>${esc(f.label)}${f.required ? '' : f.optional ? ' <i>(optional)</i>' : ''}</span>`;
    let input;
    if (f.type === 'textarea') input = `<textarea id="${id}" data-k="${f.k}" rows="${f.rows || 4}">${esc(v)}</textarea>`;
    else if (f.type === 'select') input = `<select id="${id}" data-k="${f.k}">${f.options.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(lab)}</option>`; }).join('')}</select>`;
    else if (f.type === 'checkbox') return `<label class="check${span}" style="align-self:end"><input type="checkbox" data-k="${f.k}" ${v ? 'checked' : ''}> ${esc(f.label)}</label>`;
    else if (f.type === 'image') input = `<div class="imgfld" data-k="${f.k}"><div style="display:flex;gap:8px"><input class="in" id="${id}" data-k="${f.k}" value="${esc(v)}" placeholder="Unsplash photo ID or image URL"><label class="btn sm" style="height:38px">${I('upload')} Upload<input type="file" accept="image/*" hidden></label></div>${v ? `<img src="${esc(U(v, 400))}" alt="" style="margin-top:8px;max-height:110px;border-radius:6px">` : ''}</div>`;
    else input = `<input id="${id}" data-k="${f.k}" type="${f.type || 'text'}" value="${esc(v)}" ${f.type === 'number' ? 'step="any"' : ''} ${f.auto ? `autocomplete="${f.auto}"` : ''}>`;
    return `<label class="fld${span}" for="${id}">${label}${input}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</label>`;
  }
  function readFields(root, fields) {
    const o = {};
    for (const f of fields) {
      const el = root.querySelector(`[data-k="${f.k}"]:not(.imgfld)`); if (!el) continue;
      o[f.k] = f.type === 'checkbox' ? el.checked : f.type === 'number' ? (el.value === '' ? null : +el.value) : el.value;
    }
    return o;
  }
  function bindImageFields(root) {
    $$('.imgfld', root).forEach(w => {
      const inp = w.querySelector('input.in'), file = w.querySelector('input[type=file]');
      const show = () => { let img = w.querySelector('img'); if (!inp.value) { img && img.remove(); return; } if (!img) { img = document.createElement('img'); img.style.cssText = 'margin-top:8px;max-height:110px;border-radius:6px'; w.appendChild(img); } img.src = U(inp.value.trim(), 400); };
      inp.addEventListener('change', show);
      file.addEventListener('change', async () => { if (!file.files[0]) return; try { inp.value = await upload(file.files[0]); show(); inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { fail(e); } file.value = ''; });
    });
  }

  /* ---------- state ---------- */
  let me = null, OPT = {}, view = { name: '' };
  const cache = {};
  async function load(key, path, force) { if (!cache[key] || force) cache[key] = await api('GET', path); return cache[key]; }
  const advisors = () => cache.advisors || [];
  const advName = id => (advisors().find(a => a.id === id) || {}).name || (id ? id : 'Unassigned');
  const can = (...roles) => me && roles.includes(me.role);

  /* ---------- auth screens ---------- */
  const ART = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=70';
  function authShell(inner) {
    app.innerHTML = `<div class="auth"><div class="auth-art" style="background-image:url('${ART}')"><div><b>Every listing, lead and client — in one place.</b><span>The Meridian dashboard: publish homes and 3D tours, answer enquiries, and see what buyers are looking at.</span></div></div>
      <div class="auth-form"><div class="brand"><b>MERIDIAN</b><small>Dashboard</small></div>${inner}</div></div>`;
  }
  async function renderLogin() {
    const probe = await fetch('/api/admin/setup').then(r => r.ok ? r.json() : null).catch(() => null);
    if (!probe) return authShell(`<h1>The dashboard needs its server</h1><p>This copy of the site is static hosting (for example GitHub Pages), which can’t run the Meridian backend. The public website works here; the dashboard, accounts database and leads inbox run on the Node server.</p>
      <p>Run <code>npm start</code> in the project folder and open <code>http://localhost:8000/admin/</code>, or open the dashboard on your Node host.</p><a href="../" class="btn wide">← Back to the website</a>`);
    const { needsSetup } = probe;
    if (needsSetup) {
      authShell(`<h1>Create the owner account</h1><p>This is the first sign-in. The owner can add the rest of the team, with their own roles, from Team.</p>
        <form id="authF" class="grid"><div class="formerr" hidden></div>
        ${fieldHTML({ k: 'name', label: 'Your name', required: true, auto: 'name' })}${fieldHTML({ k: 'email', label: 'Work email', type: 'email', required: true, auto: 'email' })}
        ${fieldHTML({ k: 'password', label: 'Password', type: 'password', required: true, auto: 'new-password', hint: 'At least 10 characters.' })}
        <button class="btn dark wide" type="submit">Create account &amp; continue</button></form>`);
    } else {
      authShell(`<h1>Sign in</h1><p>Use the email and password your Meridian owner gave you.</p>
        <form id="authF" class="grid"><div class="formerr" hidden></div>
        ${fieldHTML({ k: 'email', label: 'Email', type: 'email', required: true, auto: 'username' })}${fieldHTML({ k: 'password', label: 'Password', type: 'password', required: true, auto: 'current-password' })}
        <button class="btn dark wide" type="submit">Sign in</button><a href="/" class="hint" style="text-align:center">← Back to the website</a></form>`);
    }
    const f = $('#authF'); f.querySelector('input').focus();
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const v = Object.fromEntries($$('[data-k]', f).map(i => [i.dataset.k, i.value])), err = f.querySelector('.formerr'), btn = f.querySelector('button');
      btn.disabled = true; err.hidden = true;
      try {
        const r = await fetch('/api/admin/' + (needsSetup ? 'setup' : 'login'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
        const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Could not sign in.');
        await start();
      } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
    });
  }

  /* ---------- shell ---------- */
  const NAV = [
    ['Overview', '', 'home'], ['Listings', 'listings', 'grid'], ['Leads', 'leads', 'inbox'],
    ['grp', 'People', ['owner', 'editor']], ['Site accounts', 'accounts', 'users', ['owner', 'editor']], ['Advisors', 'advisors', 'badge', ['owner', 'editor']],
    ['grp', 'Content', ['owner', 'editor']], ['Journal', 'journal', 'book', ['owner', 'editor']], ['Destinations', 'destinations', 'pin', ['owner', 'editor']], ['Pages', 'pages', 'file', ['owner', 'editor']],
    ['grp', 'Admin', ['owner']], ['Team', 'team', 'shield', ['owner']], ['Settings', 'settings', 'cog', ['owner']], ['Activity', 'activity', 'clock', ['owner']],
  ];
  function shell(title, { actions = '', crumb = '', body = '' } = {}) {
    const section = view.name;
    const newLeads = (cache.leads || []).filter(l => l.status === 'new').length;
    app.innerHTML = `<div class="shell" id="shell">
      <aside class="side"><div class="brand"><b>MERIDIAN</b><small>Dashboard</small></div>
        <nav class="nav" aria-label="Dashboard">${NAV.filter(n => !n[n[0] === 'grp' ? 2 : 3] || n[n[0] === 'grp' ? 2 : 3].includes(me.role)).map(n => n[0] === 'grp' ? `<div class="grp">${n[1]}</div>`
          : `<a href="#/${n[1]}" class="${section === (n[1] || 'overview') ? 'on' : ''}">${I(n[2])}<span>${n[0]}</span>${n[1] === 'leads' && newLeads ? `<span class="pill">${newLeads}</span>` : ''}</a>`).join('')}
          <div class="grp">Website</div><a href="/" target="_blank" rel="noopener">${I('ext')}<span>View site</span></a></nav>
        <div class="side-foot"><span class="ava">${esc(initials(me.name))}</span><div class="who"><b>${esc(me.name)}</b><span>${esc(me.role)}</span></div>
          <button type="button" class="iconbtn" id="pwBtn" title="Change password" aria-label="Change password">${I('key')}</button>
          <button type="button" class="iconbtn" id="outBtn" title="Sign out" aria-label="Sign out">${I('out')}</button></div>
      </aside>
      <div class="main"><header class="top"><button type="button" class="iconbtn burger" id="burger" aria-label="Menu">${I('menu')}</button>${crumb}<h1>${esc(title)}</h1><div class="grow"></div>${actions}</header>
        <main class="page" id="page">${body}</main></div></div>`;
    $('#outBtn').onclick = async () => { await api('POST', '/logout').catch(() => { }); me = null; renderLogin(); };
    $('#pwBtn').onclick = changePassword;
    $('#burger').onclick = () => $('#shell').classList.toggle('menu');
    $('.side').addEventListener('click', e => { if (e.target.closest('a')) $('#shell').classList.remove('menu'); });
    document.title = title + ' · Meridian dashboard';
    return $('#page');
  }
  async function changePassword() {
    await formDialog('Change your password', [
      { k: 'current', label: 'Current password', type: 'password', required: true, span: 2, auto: 'current-password' },
      { k: 'password', label: 'New password', type: 'password', required: true, span: 2, auto: 'new-password', hint: 'At least 10 characters.' }],
      { submit: 'Change password', onSubmit: v => api('PUT', '/me/password', v) }) && toast('Password changed');
  }

  /* ---------- router ---------- */
  let dirty = false, leaveGuard = null;
  window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  let lastHash = location.hash;
  window.addEventListener('hashchange', async () => {
    if (dirty && !(await confirmBox('Discard changes?', 'You have unsaved changes on this page.', 'Discard', true))) { history.replaceState(null, '', lastHash); return; }
    dirty = false; route();
  });
  function route() {
    lastHash = location.hash;
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    const [sec = 'overview', id] = parts;
    view = { name: sec, id };
    const R = { overview: viewOverview, listings: id ? () => viewListing(id) : viewListings, leads: () => viewLeads(id), accounts: viewAccounts, advisors: () => viewCollection('advisors'), journal: () => viewCollection('articles'),
      destinations: () => viewCollection('destinations'), pages: () => viewCollection('pages'), team: viewTeam, settings: viewSettings, activity: viewActivity };
    (R[sec] || viewOverview)().catch(e => { shell('Something went wrong', { body: `<div class="card empty"><b>${esc(e.message)}</b>Try reloading the page.</div>` }); });
    scrollTo(0, 0);
  }
  const go = h => { location.hash = h; };

  /* =====================================================================
     OVERVIEW
     ===================================================================== */
  async function viewOverview() {
    shell('Overview', { body: '<div class="boot" style="height:40vh">Loading…</div>' });
    const [s] = await Promise.all([api('GET', '/stats'), load('advisors', '/content/advisors'), load('leads', '/leads', true)]);
    const d7 = s.leads.last7 - s.leads.prev7;
    const kpi = (label, val, sub, href, cls = '') => `<${href ? `a href="${href}"` : 'div'} class="card kpi"><span>${label}</span><b>${val}</b><small class="${cls}">${sub}</small></${href ? 'a' : 'div'}>`;
    const page = shell('Overview', {
      actions: can('owner', 'editor') ? `<a class="btn dark" href="#/listings/new">${I('plus')} New listing</a>` : '',
      body: `<div class="kpis">
        ${kpi('Active listings', s.listings.active, `${short(s.listings.activeValue)} for sale · ${s.listings.drafts} draft${s.listings.drafts === 1 ? '' : 's'}`, '#/listings')}
        ${kpi('New leads · 7 days', s.leads.last7, s.leads.prev7 || s.leads.last7 ? `${d7 >= 0 ? '▲' : '▼'} ${Math.abs(d7)} vs previous 7 days` : 'No leads yet', '#/leads', d7 > 0 ? 'up' : d7 < 0 ? 'down' : '')}
        ${kpi('Open leads', s.leads.open, `${s.leads.new} not contacted yet`, '#/leads', s.leads.new ? 'down' : '')}
        ${kpi('Site accounts', s.users.total, `${s.users.last30} joined in 30 days`, can('owner', 'editor') ? '#/accounts' : '')}
        ${kpi('Listing views · 30 days', (s.events.view || 0).toLocaleString('en-US'), 'Detail pages opened')}
        ${kpi('3D tours · 30 days', (s.events.tour || 0).toLocaleString('en-US'), `${s.users.saved} homes saved by accounts`)}
      </div>
      <div class="dash">
        <section class="card wide"><div class="card-h"><h2>Leads per day</h2><span class="sub">Last 30 days · ${s.leads.last30} total</span></div><div class="card-b"><div class="chart" id="leadChart"></div></div></section>
        <section class="card"><div class="card-h"><h2>Most viewed listings</h2><span class="sub">Views and 3D tour opens</span><div class="grow"></div><a class="btn sm ghost" href="#/listings">All listings</a></div><div class="card-b">
          ${s.topListings.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Listing</th><th class="num">Views</th><th class="num">3D tours</th></tr></thead><tbody>
          ${s.topListings.map(l => `<tr data-href="#/listings/${esc(l.id)}"><td style="width:66px"><img class="thumb" src="${esc(U(l.image, 200))}" alt=""></td><td><div class="t1">${esc(l.address)}</div><div class="t2">${esc(l.city)}</div></td><td class="num">${l.views}</td><td class="num">${l.tours}</td></tr>`).join('')}</tbody></table></div>`
          : `<div class="empty"><b>No visits recorded yet</b>Views and tour opens appear here as people use the site.</div>`}</div></section>
        <section class="card"><div class="card-h"><h2>Recent leads</h2><div class="grow"></div><a class="btn sm ghost" href="#/leads">Inbox</a></div><div class="card-b"><div class="list">
          ${s.recentLeads.length ? s.recentLeads.map(l => `<a class="li" href="#/leads/${l.id}"><span class="ava">${esc(initials(l.name || l.email))}</span><div class="grow"><div class="t1">${esc(l.name || l.email || 'Anonymous')}</div><div class="t2">${esc(typeLabel(l.type))}${l.data.listing ? ' · ' + esc(l.data.listing.address) : ''}</div></div><span class="st ${l.status}">${esc(l.status)}</span></a>`).join('')
          : `<div class="empty"><b>No leads yet</b>Showing requests, messages and valuations from the site land here.</div>`}</div></div></section>
        <section class="card"><div class="card-h"><h2>Leads by form</h2><span class="sub">All time</span></div><div class="card-b">${hbars(s.leads.byType, typeLabel, 'No leads yet')}</div></section>
        <section class="card"><div class="card-h"><h2>Listings by status</h2><span class="sub">${s.listings.total} total</span></div><div class="card-b">${hbars(s.listings.byStatus, k => ({ sale: 'For sale', rent: 'For rent', sold: 'Sold', offmarket: 'Off-market' })[k] || k)}</div></section>
      </div>`,
    });
    barChart($('#leadChart'), s.leads.byDay);
    page.addEventListener('click', e => { const tr = e.target.closest('tr[data-href]'); if (tr) go(tr.dataset.href); });
  }
  const TYPE_LABELS = { showing: 'Showing request', rental: 'Rental application', access: 'Access request', message: 'Message to advisor', prequal: 'Pre-qualification', valuation: 'Valuation', newsletter: 'Newsletter', contact: 'Contact form', careers: 'Careers', 'password-reset': 'Password reset' };
  const typeLabel = t => TYPE_LABELS[t] || t;
  function hbars(obj, label = k => k, emptyText = 'Nothing yet') {
    const rows = Object.entries(obj || {}).sort((a, b) => b[1] - a[1]); if (!rows.length) return `<div class="empty">${emptyText}</div>`;
    const max = Math.max(...rows.map(r => r[1]));
    return `<div class="hbars">${rows.map(([k, v]) => `<div class="hb"><span class="lbl" title="${esc(label(k))}">${esc(label(k))}</span><span class="trk"><span class="fill" style="width:${(v / max * 100).toFixed(1)}%"></span></span><span class="val">${v}</span></div>`).join('')}</div>`;
  }
  /* single-series column chart (one hue, no legend needed), with hover tooltip */
  function barChart(el, data) {
    const W = 900, H = 220, pl = 30, pr = 8, pt = 10, pb = 26, max = Math.max(4, ...data.map(d => d.n));
    const step = Math.ceil(max / 4), top = step * 4, cw = (W - pl - pr) / data.length, bw = Math.max(4, cw - 6);
    const y = v => pt + (H - pt - pb) * (1 - v / top);
    let g = ''; for (let i = 0; i <= 4; i++) { const v = step * i; g += `<line class="gridl" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${pl - 6}" y="${y(v) + 3.5}" text-anchor="end">${v}</text>`; }
    const bars = data.map((d, i) => {
      const x = pl + i * cw + (cw - bw) / 2, h = Math.max(d.n ? 2 : 0, y(0) - y(d.n)), r = Math.min(4, bw / 2, h);
      const path = d.n ? `M${x},${y(0)} V${y(0) - h + r} Q${x},${y(0) - h} ${x + r},${y(0) - h} H${x + bw - r} Q${x + bw},${y(0) - h} ${x + bw},${y(0) - h + r} V${y(0)} Z` : `M${x},${y(0) - 1} h${bw} v1 h-${bw} Z`;
      const lab = (i % 5 === 0 || i === data.length - 1) ? `<text class="axis" x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${new Date(d.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</text>` : '';
      return `<g data-i="${i}"><rect class="hit" x="${pl + i * cw}" y="${pt}" width="${cw}" height="${H - pt - pb}"/><path class="bar ${d.n ? '' : 'zero'}" d="${path}"/>${lab}</g>`;
    }).join('');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Leads per day for the last 30 days">${g}<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" stroke="#D9D0C2"/>${bars}</svg><div class="tip"></div>
      <table class="sr"><caption>Leads per day</caption>${data.map(d => `<tr><td>${d.date}</td><td>${d.n}</td></tr>`).join('')}</table>`;
    const tip = el.querySelector('.tip'), svg = el.querySelector('svg');
    svg.addEventListener('mousemove', e => {
      const g = e.target.closest('g[data-i]'); if (!g) { tip.classList.remove('on'); return; }
      const d = data[+g.dataset.i], b = g.querySelector('.bar').getBoundingClientRect(), box = el.getBoundingClientRect();
      tip.innerHTML = `<b>${d.n}</b> lead${d.n === 1 ? '' : 's'} · ${new Date(d.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`;
      tip.style.left = (b.left - box.left + b.width / 2) + 'px'; tip.style.top = (b.top - box.top - 4) + 'px'; tip.classList.add('on');
    });
    svg.addEventListener('mouseleave', () => tip.classList.remove('on'));
  }

  /* =====================================================================
     LISTINGS
     ===================================================================== */
  const ST_LABEL = { sale: 'For sale', rent: 'For rent', sold: 'Sold', offmarket: 'Off-market' };
  const LF = { q: '', status: '', type: '', pub: '', sort: 'order', dir: 1, sel: new Set() };
  async function viewListings() {
    shell('Listings', { body: '<div class="boot" style="height:40vh">Loading…</div>' });
    await Promise.all([load('listings', '/listings', true), load('advisors', '/content/advisors')]);
    const page = shell('Listings', { actions: can('owner', 'editor') ? `<a class="btn dark" href="#/listings/new">${I('plus')} New listing</a>` : '', body: `
      <div class="toolbar">
        <label class="search"><span class="sr">Search listings</span>${I('search')}<input class="in" id="lq" placeholder="Search address, city, ID…" value="${esc(LF.q)}"></label>
        <select class="in" id="lstatus" aria-label="Status"><option value="">All statuses</option>${OPT.statuses.map(s => `<option value="${s}" ${LF.status === s ? 'selected' : ''}>${ST_LABEL[s]}</option>`).join('')}</select>
        <select class="in" id="ltype" aria-label="Type"><option value="">All types</option>${OPT.types.map(s => `<option ${LF.type === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <select class="in" id="lpub" aria-label="Visibility"><option value="">Published &amp; drafts</option><option value="1" ${LF.pub === '1' ? 'selected' : ''}>Published</option><option value="0" ${LF.pub === '0' ? 'selected' : ''}>Drafts</option><option value="f" ${LF.pub === 'f' ? 'selected' : ''}>Featured</option></select>
        <div class="grow"></div><span class="hint" id="lcount"></span>
      </div>
      <div id="lbulk"></div>
      <div class="card"><div class="tbl-wrap"><table class="tbl" id="ltable"></table></div></div>` });
    const q = $('#lq');
    q.oninput = () => { LF.q = q.value; drawListings(); };
    $('#lstatus').onchange = e => { LF.status = e.target.value; drawListings(); };
    $('#ltype').onchange = e => { LF.type = e.target.value; drawListings(); };
    $('#lpub').onchange = e => { LF.pub = e.target.value; drawListings(); };
    page.addEventListener('click', onListingsClick);
    page.addEventListener('change', e => {
      if (e.target.matches('[data-sel]')) { e.target.checked ? LF.sel.add(e.target.dataset.sel) : LF.sel.delete(e.target.dataset.sel); drawBulk(); }
      if (e.target.matches('#selAll')) { filteredListings().forEach(l => e.target.checked ? LF.sel.add(l.id) : LF.sel.delete(l.id)); drawListings(); }
    });
    drawListings();
  }
  function filteredListings() {
    const q = LF.q.trim().toLowerCase();
    let L = cache.listings.filter(l => (!LF.status || l.status === LF.status) && (!LF.type || l.type === LF.type) && (LF.pub === '' || (LF.pub === 'f' ? l.featured : String(+l.published) === LF.pub))
      && (!q || [l.id, l.address, l.city, l.region, l.zip, l.country, advName(l.advisor)].join(' ').toLowerCase().includes(q)));
    const k = LF.sort, d = LF.dir;
    const val = { order: l => l.sort, price: l => l.price, updated: l => l.updatedAt, views: l => l.views + l.tours, address: l => l.address.toLowerCase() }[k];
    return L.slice().sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * d);
  }
  function drawListings() {
    const L = filteredListings(), all = L.length && L.every(l => LF.sel.has(l.id));
    $('#lcount').textContent = `${L.length} of ${cache.listings.length} listings`;
    const th = (k, label, cls = '') => `<th class="sortable ${cls}" data-sort="${k}" aria-sort="${LF.sort === k ? (LF.dir > 0 ? 'ascending' : 'descending') : 'none'}">${label}${LF.sort === k ? (LF.dir > 0 ? ' ↑' : ' ↓') : ''}</th>`;
    const edit = can('owner', 'editor');
    $('#ltable').innerHTML = `<thead><tr>${edit ? `<th class="cb"><input type="checkbox" id="selAll" aria-label="Select all" ${all ? 'checked' : ''}></th>` : ''}<th></th>${th('address', 'Listing')}<th>Status</th><th>Type</th>${th('price', 'Price', 'num')}<th class="num">Beds · baths</th><th>Advisor</th>${th('views', 'Views · tours', 'num')}${th('updated', 'Updated')}<th>Site</th></tr></thead>
      <tbody>${L.map(l => `<tr data-id="${esc(l.id)}" class="${LF.sel.has(l.id) ? 'sel' : ''}">
        ${edit ? `<td class="cb"><input type="checkbox" data-sel="${esc(l.id)}" aria-label="Select ${esc(l.address)}" ${LF.sel.has(l.id) ? 'checked' : ''}></td>` : ''}
        <td style="width:66px"><img class="thumb" src="${esc(U(l.images[0], 200))}" alt="" loading="lazy"></td>
        <td><div class="t1">${esc(l.address)}${l.featured ? ` <span title="Featured" style="color:var(--gold)">★</span>` : ''}</div><div class="t2">${esc(l.city)}, ${esc(l.region)}</div></td>
        <td><span class="st ${l.status}">${ST_LABEL[l.status]}</span></td><td>${esc(l.type)}</td>
        <td class="num">${l.status === 'offmarket' ? `<span class="t2">${short(l.price)}</span>` : priceOf(l)}</td>
        <td class="num">${l.type === 'Land' ? `${l.acres || 0} ac` : `${l.beds} · ${l.baths}`}</td>
        <td>${esc(advName(l.advisor))}</td><td class="num">${l.views} · ${l.tours}</td><td class="t2">${ago(l.updatedAt)}</td>
        <td>${l.published ? '<span class="st pub">Live</span>' : '<span class="st draft">Draft</span>'}</td></tr>`).join('')
        || `<tr><td colspan="11"><div class="empty"><b>No listings match</b>Try clearing the filters.</div></td></tr>`}</tbody>`;
    drawBulk();
  }
  function drawBulk() {
    const n = LF.sel.size, el = $('#lbulk'); if (!el) return;
    el.innerHTML = n ? `<div class="bulk"><b style="margin-right:6px">${n} selected</b>
      <button class="btn sm" data-bulk="publish">Publish</button><button class="btn sm" data-bulk="unpublish">Unpublish</button><button class="btn sm" data-bulk="feature">Feature</button><button class="btn sm" data-bulk="unfeature">Unfeature</button>
      <select class="in" data-bulkstatus style="height:30px;width:auto;background:transparent;color:#fff;border-color:rgba(255,255,255,.3)"><option value="">Set status…</option>${OPT.statuses.map(s => `<option value="${s}" style="color:#000">${ST_LABEL[s]}</option>`).join('')}</select>
      <div style="flex:1"></div><button class="btn sm danger" data-bulk="delete">${I('trash')} Delete</button><button class="btn sm" data-bulk="clear">Clear</button></div>` : '';
    const s = el.querySelector('[data-bulkstatus]'); if (s) s.onchange = () => s.value && bulk(s.value);
    $$('#ltable tbody tr[data-id]').forEach(tr => tr.classList.toggle('sel', LF.sel.has(tr.dataset.id)));
  }
  async function bulk(action) {
    if (action === 'clear') { LF.sel.clear(); return drawListings(); }
    const ids = [...LF.sel];
    if (action === 'delete' && !(await confirmBox(`Delete ${ids.length} listing${ids.length === 1 ? '' : 's'}?`, 'They are removed from the site and from everyone’s saved homes. This cannot be undone.'))) return;
    try { await api('POST', '/listings-bulk', { action, ids }); LF.sel.clear(); await load('listings', '/listings', true); drawListings(); toast(`Updated ${ids.length} listing${ids.length === 1 ? '' : 's'}`); } catch (e) { fail(e); }
  }
  function onListingsClick(e) {
    const b = e.target.closest('[data-bulk]'); if (b) return bulk(b.dataset.bulk);
    const s = e.target.closest('th[data-sort]'); if (s) { LF.dir = LF.sort === s.dataset.sort ? -LF.dir : (s.dataset.sort === 'updated' || s.dataset.sort === 'views' || s.dataset.sort === 'price' ? -1 : 1); LF.sort = s.dataset.sort; return drawListings(); }
    if (e.target.closest('input,select,button,label')) return;
    const tr = e.target.closest('tr[data-id]'); if (tr) go('#/listings/' + encodeURIComponent(tr.dataset.id));
  }

  /* ---------- listing editor ---------- */
  let ed = null, edMap = null, stopSel = 0;
  const BLANK = () => ({ address: '', city: '', region: '', zip: '', country: 'US', status: 'sale', type: 'House', price: null, beds: 3, baths: 2, sqft: null, acres: null, built: null, badge: '', open: '', advisor: (advisors()[0] || {}).id || '',
    lat: null, lng: null, featured: false, exclusive: false, published: false, tags: [], amenities: [], hoa: 0, taxRate: 0.011, images: [], tour: [], desc: '', rooms: [], hood: '', history: [], listedAt: new Date().toISOString().slice(0, 10) });
  async function viewListing(id) {
    shell('Listing', { body: '<div class="boot" style="height:40vh">Loading…</div>' });
    await load('advisors', '/content/advisors');
    const isNew = id === 'new';
    const src = isNew ? BLANK() : await api('GET', '/listings/' + encodeURIComponent(id));
    ed = clone(src); ed._new = isNew; stopSel = 0; dirty = false;
    drawEditor();
  }
  function drawEditor() {
    const l = ed, ro = !can('owner', 'editor'), isNew = l._new;
    const sel = (k, opts, lab) => fieldHTML({ k, label: lab, type: 'select', options: opts, value: l[k] });
    const F = (k, label, type, extra = {}) => fieldHTML(Object.assign({ k, label, type, value: l[k] ?? '' }, extra));
    const page = shell(isNew ? 'New listing' : l.address, {
      crumb: `<a class="crumb" href="#/listings">Listings /</a>`,
      actions: isNew ? '' : `<a class="btn" href="/#tour/${esc(l.id)}" target="_blank" rel="noopener">${I('play')} 3D tour</a><a class="btn" href="/#listing/${esc(l.id)}" target="_blank" rel="noopener">${I('ext')} View on site</a>`,
      body: `<fieldset ${ro ? 'disabled' : ''} style="border:0;padding:0;margin:0;min-width:0"><div class="edit">
        <div>
          <section class="card sec"><div class="card-h"><h2>Basics</h2></div><div class="card-b">
            <div class="grid g2">${F('address', 'Address', 'text', { required: true, span: 2 })}${F('city', 'City', 'text', { required: true })}${F('region', 'State / region', 'text')}${F('zip', 'ZIP / postcode', 'text', { optional: true })}${F('country', 'Country code', 'text', { hint: 'Two letters, e.g. US, FR, AE. Anything but US counts as international.' })}</div>
            <div class="grid g3">${sel('status', OPT.statuses.map(s => [s, ST_LABEL[s]]), 'Status')}${sel('type', OPT.types, 'Property type')}${F('price', l.status === 'rent' ? 'Rent per month (USD)' : 'Price (USD)', 'number', { required: true })}
              ${sel('advisor', advisors().map(a => [a.id, a.name]), 'Listing advisor')}${F('badge', 'Badge on the photo', 'text', { optional: true, hint: 'e.g. New, Waterfront, Price adj.' })}${F('open', 'Open house', 'text', { optional: true, hint: 'e.g. Open Sun 1–4pm' })}</div>
            ${l.status === 'sold' ? `<div class="grid g3">${F('soldOn', 'Sold on', 'date')}</div>` : ''}
          </div></section>
          <section class="card sec"><div class="card-h"><h2>Details</h2></div><div class="card-b">
            <div class="grid g4">${l.type === 'Land' ? '' : F('beds', 'Bedrooms', 'number') + F('baths', 'Bathrooms', 'number') + F('sqft', 'Interior sq ft', 'number')}${F('acres', 'Lot (acres)', 'number', { optional: true })}
              ${l.type === 'Land' ? '' : F('built', 'Year built', 'number', { optional: true })}${F('hoa', 'HOA per month', 'number', { optional: true })}${F('taxRate', 'Property tax rate', 'number', { hint: 'Yearly, as a fraction: 0.011 = 1.1%' })}${F('listedAt', 'Listed on', 'date')}</div>
            <div class="fld"><span>Features</span><div class="chips">${OPT.amenities.map(a => `<button type="button" class="chip ${l.amenities.includes(a) ? 'on' : ''}" data-amen="${a}" aria-pressed="${l.amenities.includes(a)}">${a}</button>`).join('')}</div></div>
            <div class="fld"><span>Collections</span><div class="chips">${[['newdev', 'New development'], ['international', 'International']].map(([t, n]) => `<button type="button" class="chip ${l.tags.includes(t) ? 'on' : ''}" data-tagt="${t}" aria-pressed="${l.tags.includes(t)}">${n}</button>`).join('')}</div></div>
          </div></section>
          <section class="card sec"><div class="card-h"><h2>Description</h2></div><div class="card-b">
            ${F('desc', 'About the home', 'textarea', { rows: 6 })}${F('hood', 'Neighborhood', 'textarea', { rows: 3 })}
            <div class="fld"><span>${l.type === 'Land' ? 'Approvals & features' : 'Rooms'} <i>(shown on the Rooms tab)</i></span><div class="rows" id="roomRows">${l.rooms.map((r, i) => `<div class="row r2"><input class="in" data-room="${i}" data-c="0" value="${esc(r[0])}" placeholder="Room"><input class="in" data-room="${i}" data-c="1" value="${esc(r[1])}" placeholder="Detail"><button type="button" class="iconbtn" data-delroom="${i}" aria-label="Remove">${I('x')}</button></div>`).join('')}</div>
              <div><button type="button" class="btn sm" id="addRoom">${I('plus')} Add a room</button></div></div>
          </div></section>
          <section class="card sec"><div class="card-h"><h2>Photos</h2><span class="sub">${l.images.length} · the first is the cover</span></div><div class="card-b">
            <div class="photos">${l.images.map((im, i) => `<div class="ph"><img src="${esc(U(im, 400))}" alt="Photo ${i + 1}" loading="lazy">${i === 0 ? '<span class="cover">Cover</span>' : ''}<div class="acts">
              <button type="button" data-pmove="${i}" data-d="-1" title="Move left" aria-label="Move photo left" ${i === 0 ? 'disabled' : ''}>←</button><button type="button" data-pcover="${i}" title="Make cover" aria-label="Make cover">★</button>
              <button type="button" data-pmove="${i}" data-d="1" title="Move right" aria-label="Move photo right" ${i === l.images.length - 1 ? 'disabled' : ''}>→</button><button type="button" class="del" data-pdel="${i}" title="Remove" aria-label="Remove photo">${I('trash')}</button></div></div>`).join('')}</div>
            <div class="drop" id="drop">Drag photos here, or <label style="color:var(--gold);cursor:pointer;text-decoration:underline">choose files<input type="file" id="pfile" accept="image/*" multiple hidden></label> · JPG, PNG or WebP up to 12 MB</div>
            <div class="addphoto"><input class="in" id="purl" placeholder="…or paste an image URL or Unsplash photo ID"><button type="button" class="btn" id="padd">Add photo</button></div>
          </div></section>
          <section class="card sec"><div class="card-h"><h2>3D motion tour</h2><span class="sub">${l.tour.length} stop${l.tour.length === 1 ? '' : 's'}</span><div class="grow"></div><button type="button" class="btn sm" id="tourRebuild">Rebuild from photos</button></div><div class="card-b">${tourEditor()}</div></section>
          <section class="card sec"><div class="card-h"><h2>Location</h2><span class="sub">Click the map to place the pin</span></div><div class="card-b">
            <div class="locmap" id="locmap"></div><div class="grid g2">${F('lat', 'Latitude', 'number', { required: true })}${F('lng', 'Longitude', 'number', { required: true })}</div>
          </div></section>
          <section class="card sec"><div class="card-h"><h2>Tax &amp; history</h2></div><div class="card-b">
            <div class="rows">${l.history.map((r, i) => `<div class="row r3"><input class="in" type="date" data-hist="${i}" data-c="0" value="${esc(r[0])}"><input class="in" data-hist="${i}" data-c="1" value="${esc(r[1])}" placeholder="Event, e.g. Listed"><input class="in" data-hist="${i}" data-c="2" value="${esc(r[2])}" placeholder="Price"><button type="button" class="iconbtn" data-delhist="${i}" aria-label="Remove">${I('x')}</button></div>`).join('')}</div>
            <div><button type="button" class="btn sm" id="addHist">${I('plus')} Add an event</button></div>
          </div></section>
        </div>
        <div class="sticky-col">
          <section class="card"><div class="card-h"><h2>Visibility</h2></div><div class="card-b" style="display:grid;gap:10px">
            ${fieldHTML({ k: 'published', label: 'Published on the website', type: 'checkbox', value: l.published })}
            ${fieldHTML({ k: 'featured', label: 'Featured on the home page', type: 'checkbox', value: l.featured })}
            ${fieldHTML({ k: 'exclusive', label: 'Represented exclusively', type: 'checkbox', value: l.exclusive })}
          </div></section>
          <section class="card preview-card" id="pv"></section>
          ${isNew ? '' : `<section class="card"><div class="card-h"><h2>Performance</h2></div><div class="card-b"><dl class="kv"><dt>Detail views</dt><dd>${l.views}</dd><dt>3D tour opens</dt><dd>${l.tours}</dd><dt>Created</dt><dd>${fullDate(l.createdAt)}</dd><dt>Last saved</dt><dd>${fullDate(l.updatedAt)}</dd><dt>ID</dt><dd style="font-family:var(--mono);font-size:11.5px">${esc(l.id)}</dd></dl></div></section>`}
        </div>
      </div></fieldset>
      ${ro ? '' : `<div class="savebar"><span class="msg ${dirty ? 'dirty' : ''}" id="saveMsg">${dirty ? 'Unsaved changes' : isNew ? 'Not saved yet' : 'All changes saved'}</span><div class="grow"></div>
        ${isNew ? '' : `<button type="button" class="btn danger" id="delL">${I('trash')} Delete</button><button type="button" class="btn" id="dupL">${I('copy')} Duplicate</button>`}
        <button type="button" class="btn dark" id="saveL">${isNew ? 'Create listing' : 'Save changes'}</button></div>`}` });
    drawPreview(); bindEditor(page); drawMap(); bindImageFields(page);
  }
  function tourEditor() {
    const t = ed.tour; if (!t.length) return `<div class="empty"><b>No tour stops yet</b>Add photos, then “Rebuild from photos” to create a stop for each one.</div>`;
    stopSel = Math.min(stopSel, t.length - 1); const s = t[stopSel];
    return `<div class="stops"><div class="stoplist">${t.map((x, i) => `<button type="button" data-stop="${i}" class="${i === stopSel ? 'on' : ''}"><img src="${esc(U(x.img, 120))}" alt=""><span>${i + 1}. ${esc(x.name)}</span></button>`).join('')}
        <button type="button" class="btn sm" id="addStop">${I('plus')} Add stop</button></div>
      <div style="display:grid;gap:12px;align-content:start">
        <div class="spotpick" id="spotpick"><img src="${esc(U(s.img, 1000))}" alt=""><span class="spot" style="left:${s.x}%;top:${s.y}%"></span><span class="lab">${stopSel < t.length - 1 ? `Click to place the hotspot that walks to “${esc(t[stopSel + 1].name)}”` : 'Last stop: the hotspot opens the viewing form'}</span></div>
        <div class="grid g2"><label class="fld"><span>Photo</span><select data-stopk="img">${ed.images.map((im, i) => `<option value="${esc(im)}" ${im === s.img ? 'selected' : ''}>Photo ${i + 1}</option>`).join('')}${ed.images.includes(s.img) ? '' : `<option selected value="${esc(s.img)}">Current photo</option>`}</select></label>
          <label class="fld"><span>Room name</span><input data-stopk="name" value="${esc(s.name)}"></label>
          <label class="fld span2"><span>Caption</span><input data-stopk="note" value="${esc(s.note)}" placeholder="e.g. Glass wall, wood stove"></label></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-stopmove="-1" ${stopSel === 0 ? 'disabled' : ''}>${I('up')} Earlier</button><button type="button" class="btn sm" data-stopmove="1" ${stopSel === t.length - 1 ? 'disabled' : ''}>${I('dn')} Later</button><div style="flex:1"></div><button type="button" class="btn sm danger" id="delStop">${I('trash')} Remove stop</button></div>
      </div></div>`;
  }
  function drawPreview() {
    const l = ed, pv = $('#pv'); if (!pv) return;
    pv.innerHTML = `${l.images[0] ? `<img src="${esc(U(l.images[0], 600))}" alt="">` : '<div class="empty" style="aspect-ratio:4/3;display:grid;place-items:center">No photo yet</div>'}
      <div class="p"><div class="price">${l.price != null ? (l.status === 'offmarket' ? 'Price on request' : priceOf(l)) : '—'}</div><div style="font-weight:500;margin-top:4px">${esc(l.address || 'Address')}</div><div class="hint">${esc([l.city, l.region].filter(Boolean).join(', ') || 'City')}</div>
      <div class="hint" style="margin-top:6px">${l.type === 'Land' ? `${l.acres || 0} acres` : `${l.beds || 0} bd · ${l.baths || 0} ba${l.sqft ? ' · ' + (+l.sqft).toLocaleString('en-US') + ' sq ft' : ''}`}</div>
      <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><span class="st ${l.status}">${ST_LABEL[l.status]}</span>${l.published ? '<span class="st pub">Live</span>' : '<span class="st draft">Draft</span>'}${l.featured ? '<span class="tag">Featured</span>' : ''}</div></div>`;
  }
  function markDirty() { dirty = true; const m = $('#saveMsg'); if (m) { m.textContent = 'Unsaved changes'; m.classList.add('dirty'); } drawPreview(); }
  function bindEditor(page) {
    page.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.room) { ed.rooms[+t.dataset.room][+t.dataset.c] = t.value; return markDirty(); }
      if (t.dataset.hist) { ed.history[+t.dataset.hist][+t.dataset.c] = t.value; return markDirty(); }
      if (t.dataset.stopk) { ed.tour[stopSel][t.dataset.stopk] = t.value; markDirty(); if (t.dataset.stopk === 'name') $$('.stoplist [data-stop]')[stopSel].querySelector('span').textContent = (stopSel + 1) + '. ' + t.value; return; }
      if (t.dataset.k && !t.closest('.imgfld')) {
        const k = t.dataset.k;
        ed[k] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? null : +t.value) : t.value;
        if ((k === 'lat' || k === 'lng') && edMap && ed.lat != null && ed.lng != null) placePin(false);
        markDirty();
      }
    });
    page.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.stopk === 'img') { ed.tour[stopSel].img = t.value; markDirty(); return redrawTour(); }
      if (t.dataset.k === 'status' || t.dataset.k === 'type') return drawEditor();
      if (t.type === 'checkbox' && t.dataset.k) { ed[t.dataset.k] = t.checked; markDirty(); }
      if (t.id === 'pfile') addFiles(t.files);
    });
    page.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) { const sp = e.target.closest('#spotpick'); if (sp) setSpot(e, sp); return; }
      if (b.dataset.amen) { const a = b.dataset.amen, s = new Set(ed.amenities); s.has(a) ? s.delete(a) : s.add(a); ed.amenities = OPT.amenities.filter(x => s.has(x)); b.classList.toggle('on'); b.setAttribute('aria-pressed', s.has(a)); return markDirty(); }
      if (b.dataset.tagt) { const a = b.dataset.tagt, s = new Set(ed.tags); s.has(a) ? s.delete(a) : s.add(a); ed.tags = [...s]; b.classList.toggle('on'); return markDirty(); }
      if (b.id === 'addRoom') { ed.rooms.push(['', '']); markDirty(); drawEditor(); return $$('[data-room]').slice(-2)[0].focus(); }
      if (b.dataset.delroom) { ed.rooms.splice(+b.dataset.delroom, 1); markDirty(); return drawEditor(); }
      if (b.id === 'addHist') { ed.history.unshift([new Date().toISOString().slice(0, 10), '', '']); markDirty(); return drawEditor(); }
      if (b.dataset.delhist) { ed.history.splice(+b.dataset.delhist, 1); markDirty(); return drawEditor(); }
      if (b.dataset.pmove) { const i = +b.dataset.pmove, j = i + +b.dataset.d; [ed.images[i], ed.images[j]] = [ed.images[j], ed.images[i]]; markDirty(); return drawEditor(); }
      if (b.dataset.pcover) { const i = +b.dataset.pcover; ed.images.unshift(ed.images.splice(i, 1)[0]); markDirty(); return drawEditor(); }
      if (b.dataset.pdel) { const im = ed.images.splice(+b.dataset.pdel, 1)[0]; ed.tour = ed.tour.filter(s => s.img !== im); markDirty(); return drawEditor(); }
      if (b.id === 'padd') { const v = $('#purl').value.trim(); if (!v) return; if (!/^(https?:)?\/|^\d+-[0-9a-f]+$/.test(v)) return fail(new Error('Paste a full image URL (https://…) or an Unsplash photo ID like 1600585154340-be6161a56a0c.')); ed.images.push(v); markDirty(); return drawEditor(); }
      if (b.dataset.stop) { stopSel = +b.dataset.stop; return redrawTour(); }
      if (b.id === 'addStop') { if (!ed.images.length) return fail(new Error('Add a photo first.')); ed.tour.push({ img: ed.images[ed.tour.length % ed.images.length], name: 'New room', note: '', x: 50, y: 50 }); stopSel = ed.tour.length - 1; markDirty(); return redrawTour(); }
      if (b.id === 'delStop') { ed.tour.splice(stopSel, 1); stopSel = Math.max(0, stopSel - 1); markDirty(); return redrawTour(); }
      if (b.dataset.stopmove) { const j = stopSel + +b.dataset.stopmove; [ed.tour[stopSel], ed.tour[j]] = [ed.tour[j], ed.tour[stopSel]]; stopSel = j; markDirty(); return redrawTour(); }
      if (b.id === 'tourRebuild') {
        if (ed.tour.length && !(await confirmBox('Rebuild the tour?', 'This replaces the current stops with one stop per photo, named from the Rooms list. You can edit them afterwards.', 'Rebuild', false))) return;
        ed.tour = ed.images.map((img, i) => ({ img, name: i === 0 ? 'Arrival' : (ed.rooms[i - 1] || ['Room ' + (i + 1)])[0] || 'Room ' + (i + 1), note: (ed.rooms[i - 1] || [])[1] || '', x: [58, 42, 64, 36, 54, 47][i % 6], y: [46, 56, 38, 44, 62, 34][i % 6] }));
        stopSel = 0; markDirty(); return drawEditor();
      }
      if (b.id === 'saveL') return saveListing();
      if (b.id === 'dupL') { try { const c = await api('POST', `/listings/${encodeURIComponent(ed.id)}/duplicate`); toast('Duplicated as a draft'); dirty = false; go('#/listings/' + encodeURIComponent(c.id)); } catch (ex) { fail(ex); } return; }
      if (b.id === 'delL') {
        if (!(await confirmBox('Delete this listing?', `<b>${esc(ed.address)}</b> is removed from the site and from everyone’s saved homes. Leads about it are kept. This cannot be undone.`))) return;
        try { await api('DELETE', '/listings/' + encodeURIComponent(ed.id)); dirty = false; toast('Listing deleted'); go('#/listings'); } catch (ex) { fail(ex); }
      }
    });
    const drop = $('#drop');
    if (drop) {
      ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
      ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
      drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));
    }
  }
  function redrawTour() { const sec = $('#spotpick') ? $('#spotpick').closest('.card-b') : $$('.card-h h2').find(h => h.textContent === '3D motion tour').closest('.card').querySelector('.card-b'); sec.innerHTML = tourEditor(); const sub = sec.parentElement.querySelector('.sub'); if (sub) sub.textContent = `${ed.tour.length} stop${ed.tour.length === 1 ? '' : 's'}`; }
  function setSpot(e, el) {
    if (!can('owner', 'editor')) return;
    const r = el.getBoundingClientRect(), s = ed.tour[stopSel];
    s.x = Math.round(Math.min(95, Math.max(5, (e.clientX - r.left) / r.width * 100))); s.y = Math.round(Math.min(92, Math.max(8, (e.clientY - r.top) / r.height * 100)));
    const sp = el.querySelector('.spot'); sp.style.left = s.x + '%'; sp.style.top = s.y + '%'; markDirty();
  }
  async function addFiles(files) {
    const list = [...(files || [])]; if (!list.length) return;
    toast(`Uploading ${list.length} photo${list.length === 1 ? '' : 's'}…`);
    let n = 0; for (const f of list) { try { ed.images.push(await upload(f)); n++; } catch (e) { fail(e); } }
    if (n) { markDirty(); drawEditor(); toast(`Added ${n} photo${n === 1 ? '' : 's'}`); }
  }
  let pin = null;
  function drawMap() {
    const el = $('#locmap'); if (!el) return;
    if (edMap) { edMap.remove(); edMap = null; pin = null; }
    if (!window.L) { el.innerHTML = '<div class="empty">The map could not load. Type the latitude and longitude instead.</div>'; return; }
    edMap = L.map(el, { scrollWheelZoom: false }).setView(ed.lat != null ? [ed.lat, ed.lng] : [30, 0], ed.lat != null ? 13 : 2);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(edMap);
    if (ed.lat != null) placePin(false);
    edMap.on('click', e => { if (!can('owner', 'editor')) return; ed.lat = +e.latlng.lat.toFixed(5); ed.lng = +e.latlng.lng.toFixed(5); $('[data-k=lat]').value = ed.lat; $('[data-k=lng]').value = ed.lng; placePin(false); markDirty(); });
  }
  function placePin(fly) {
    const ll = [ed.lat, ed.lng];
    if (!pin) { pin = L.marker(ll, { draggable: can('owner', 'editor') }).addTo(edMap); pin.on('dragend', () => { const p = pin.getLatLng(); ed.lat = +p.lat.toFixed(5); ed.lng = +p.lng.toFixed(5); $('[data-k=lat]').value = ed.lat; $('[data-k=lng]').value = ed.lng; markDirty(); }); }
    else pin.setLatLng(ll);
    if (fly) edMap.setView(ll, 13);
  }
  async function saveListing() {
    const btn = $('#saveL'); btn.disabled = true;
    const body = clone(ed); delete body._new;
    body.rooms = body.rooms.filter(r => r[0]); body.history = body.history.filter(r => r[0] || r[1]);
    try {
      const out = ed._new ? await api('POST', '/listings', body) : await api('PUT', '/listings/' + encodeURIComponent(ed.id), body);
      dirty = false; toast(ed._new ? 'Listing created' + (out.published ? '' : ' as a draft') : 'Changes saved');
      cache.listings = null;
      if (ed._new) return go('#/listings/' + encodeURIComponent(out.id));
      ed = clone(out); ed._new = false; drawEditor();
    } catch (e) { fail(e); btn.disabled = false; }
  }

  /* =====================================================================
     LEADS
     ===================================================================== */
  const LDF = { status: 'open', type: '', advisor: '', q: '' };
  async function viewLeads(id) {
    shell('Leads', { body: '<div class="boot" style="height:40vh">Loading…</div>' });
    await Promise.all([load('leads', '/leads', true), load('advisors', '/content/advisors'), load('listings', '/listings')]);
    const page = shell('Leads', { actions: `<a class="btn" href="/api/admin/leads.csv" download>${I('down')} Export CSV</a>`, body: `
      <div class="tabs" id="ltabs" role="tablist"></div>
      <div class="toolbar">
        <label class="search"><span class="sr">Search leads</span>${I('search')}<input class="in" id="ldq" placeholder="Search name, email, phone, listing…" value="${esc(LDF.q)}"></label>
        <select class="in" id="ldtype" aria-label="Form"><option value="">All forms</option>${OPT.leadTypes.map(t => `<option value="${t}" ${LDF.type === t ? 'selected' : ''}>${typeLabel(t)}</option>`).join('')}</select>
        ${me.role === 'agent' ? '' : `<select class="in" id="ldadv" aria-label="Advisor"><option value="">All advisors</option><option value="-" ${LDF.advisor === '-' ? 'selected' : ''}>Unassigned</option>${advisors().map(a => `<option value="${a.id}" ${LDF.advisor === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`}
      </div>
      <div class="split"><div class="card"><div class="tbl-wrap"><table class="tbl" id="ldtable"></table></div></div><aside class="card panel-sticky" id="ldpanel"></aside></div>` });
    $('#ldq').oninput = e => { LDF.q = e.target.value; drawLeads(); };
    $('#ldtype').onchange = e => { LDF.type = e.target.value; drawLeads(); };
    const adv = $('#ldadv'); if (adv) adv.onchange = e => { LDF.advisor = e.target.value; drawLeads(); };
    $('#ltabs').onclick = e => { const b = e.target.closest('button'); if (b) { LDF.status = b.dataset.s; drawLeads(); } };
    $('#ldtable').onclick = e => { const tr = e.target.closest('tr[data-id]'); if (tr) history.replaceState(null, '', '#/leads/' + tr.dataset.id), view.id = tr.dataset.id, drawLeads(); };
    drawLeads();
  }
  function drawLeads() {
    const all = cache.leads, q = LDF.q.trim().toLowerCase();
    const base = all.filter(l => (!LDF.type || l.type === LDF.type) && (!LDF.advisor || (LDF.advisor === '-' ? !l.advisor : l.advisor === LDF.advisor))
      && (!q || [l.name, l.email, l.phone, l.data.listing && l.data.listing.address, l.data.message, l.data.address].join(' ').toLowerCase().includes(q)));
    const tabs = [['open', 'Open'], ['all', 'All'], ...OPT.leadStatuses.map(s => [s, s[0].toUpperCase() + s.slice(1)])];
    const inTab = (l, s) => s === 'all' ? true : s === 'open' ? ['new', 'contacted', 'scheduled'].includes(l.status) : l.status === s;
    $('#ltabs').innerHTML = tabs.map(([s, n]) => `<button type="button" role="tab" data-s="${s}" class="${LDF.status === s ? 'on' : ''}" aria-selected="${LDF.status === s}">${n} <em>${base.filter(l => inTab(l, s)).length}</em></button>`).join('');
    const rows = base.filter(l => inTab(l, LDF.status));
    $('#ldtable').innerHTML = `<thead><tr><th>Status</th><th>From</th><th>Form</th><th>About</th><th>Advisor</th><th>Received</th></tr></thead><tbody>${rows.map(l => `
      <tr data-id="${l.id}" class="${String(l.id) === String(view.id) ? 'sel' : ''}"><td><span class="st ${l.status}">${esc(l.status)}</span></td>
      <td><div class="t1">${esc(l.name || '—')}</div><div class="t2">${esc(l.email || l.phone || '')}</div></td><td>${esc(typeLabel(l.type))}</td>
      <td class="t2" style="max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(l.data.listing ? l.data.listing.address : l.data.address || (l.data.message || '').slice(0, 60))}</td>
      <td>${esc(l.advisor ? advName(l.advisor) : '—')}</td><td class="t2" title="${esc(fullDate(l.createdAt))}">${ago(l.createdAt)}</td></tr>`).join('')
      || `<tr><td colspan="6"><div class="empty"><b>${all.length ? 'Nothing here' : 'No leads yet'}</b>${all.length ? 'Try another tab or clear the search.' : 'When someone sends a form on the site — a showing request, a message, a valuation — it appears here.'}</div></td></tr>`}</tbody>`;
    drawLeadPanel();
    const n = all.filter(l => l.status === 'new').length, nav = $('.nav a[href="#/leads"]');
    if (nav) { let pill = nav.querySelector('.pill'); if (!n) pill && pill.remove(); else { if (!pill) { pill = document.createElement('span'); pill.className = 'pill'; nav.appendChild(pill); } pill.textContent = n; } }
  }
  function drawLeadPanel() {
    const p = $('#ldpanel'), l = cache.leads.find(x => String(x.id) === String(view.id));
    if (!l) { p.innerHTML = `<div class="empty"><b>Select a lead</b>Its details, notes and status appear here.</div>`; return; }
    const listing = l.listingId && (cache.listings || []).find(x => x.id === l.listingId);
    const SKIP = ['listing', 'advisor', 'page', 'submittedAt', 'ip', 'userAgent', 'account', 'consent', 'name', 'email', 'phone'];
    const extra = Object.entries(l.data).filter(([k, v]) => !SKIP.includes(k) && v !== '' && v != null && typeof v !== 'object');
    const LBL = { message: 'Message', date: 'Preferred date', time: 'Preferred time', address: 'Property address', budget: 'Budget', moveIn: 'Move-in', term: 'Lease term', timeline: 'Timeline', role: 'Role', market: 'Market', income: 'Income' };
    p.innerHTML = `<div class="card-b">
      <div class="lead-h"><span class="ava" style="width:42px;height:42px">${esc(initials(l.name || l.email))}</span><div style="flex:1;min-width:0"><h3>${esc(l.name || 'Anonymous')}</h3><p>${esc(typeLabel(l.type))} · ${esc(fullDate(l.createdAt))}</p></div></div>
      <div class="contact">${l.email ? `<a class="btn sm" href="mailto:${esc(l.email)}?subject=${encodeURIComponent('Re: your ' + typeLabel(l.type).toLowerCase() + (l.data.listing ? ' — ' + l.data.listing.address : ''))}">✉ ${esc(l.email)}</a>` : ''}${l.phone ? `<a class="btn sm" href="tel:${esc(l.phone.replace(/[^\d+]/g, ''))}">☎ ${esc(l.phone)}</a>` : ''}</div>
      ${listing ? `<a class="li" href="#/listings/${esc(listing.id)}" style="border:1px solid var(--line);border-radius:6px;padding:8px"><img src="${esc(U(listing.images[0], 200))}" alt=""><div class="grow"><div class="t1">${esc(listing.address)}</div><div class="t2">${esc(priceOf(listing))} · ${esc(listing.city)}</div></div></a>` : l.data.listing ? `<div class="hint">About: ${esc(l.data.listing.address)} (listing removed)</div>` : ''}
      <div class="h3">Status</div><div class="pipeline">${OPT.leadStatuses.map(s => `<button type="button" data-lstatus="${s}" class="${l.status === s ? 'on' : ''}" aria-pressed="${l.status === s}">${s}</button>`).join('')}</div>
      ${me.role === 'agent' ? '' : `<div class="h3">Assigned to</div><select class="in" id="ldAssign"><option value="">Unassigned</option>${advisors().map(a => `<option value="${a.id}" ${l.advisor === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`}
      ${extra.length ? `<div class="h3">Details</div><dl class="fields">${extra.map(([k, v]) => `<dt>${esc(LBL[k] || k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
      <div class="h3">Notes</div><div class="notes">${l.notes.map(n => `<div class="note"><small>${esc(n.by)} · ${esc(fullDate(n.at))}</small>${esc(n.text)}</div>`).join('') || '<div class="hint">No notes yet.</div>'}</div>
      <div style="display:flex;gap:8px;margin-top:10px"><textarea class="in" id="ldNote" rows="2" style="height:auto;padding:8px 10px" placeholder="Add a note for the team…"></textarea><button type="button" class="btn dark" id="ldNoteBtn" style="align-self:flex-end">Add</button></div>
      <div class="h3">Source</div><dl class="fields"><dt>Page</dt><dd style="font-size:12px">${esc(l.data.page || '—')}</dd>${l.data.account ? `<dt>Account</dt><dd>${esc(l.data.account)}</dd>` : ''}<dt>Lead ID</dt><dd>#${l.id}</dd></dl>
      ${can('owner', 'editor') ? `<div style="margin-top:18px"><button type="button" class="btn sm danger" id="ldDel">${I('trash')} Delete lead</button></div>` : ''}
    </div>`;
    const upd = async body => { try { const r = await api('PUT', '/leads/' + l.id, body); Object.assign(l, r); drawLeads(); return r; } catch (e) { fail(e); } };
    p.onclick = async e => {
      const s = e.target.closest('[data-lstatus]'); if (s) { await upd({ status: s.dataset.lstatus }); toast('Marked ' + s.dataset.lstatus); }
      if (e.target.closest('#ldNoteBtn')) { const t = $('#ldNote').value.trim(); if (t) { await upd({ note: t }); toast('Note added'); } }
      if (e.target.closest('#ldDel') && await confirmBox('Delete this lead?', 'The enquiry and its notes are removed permanently. To keep a record, mark it Lost or Spam instead.')) {
        try { await api('DELETE', '/leads/' + l.id); cache.leads = cache.leads.filter(x => x.id !== l.id); view.id = null; history.replaceState(null, '', '#/leads'); drawLeads(); toast('Lead deleted'); } catch (ex) { fail(ex); }
      }
    };
    const as = $('#ldAssign'); if (as) as.onchange = async () => { await upd({ advisor: as.value }); toast(as.value ? 'Assigned to ' + advName(as.value) : 'Unassigned'); };
  }

  /* =====================================================================
     SITE ACCOUNTS
     ===================================================================== */
  async function viewAccounts() {
    shell('Site accounts', { body: '<div class="boot" style="height:40vh">Loading…</div>' });
    const [users] = await Promise.all([api('GET', '/users'), load('listings', '/listings')]);
    let q = '';
    const page = shell('Site accounts', { body: `<div class="toolbar"><label class="search"><span class="sr">Search accounts</span>${I('search')}<input class="in" id="uq" placeholder="Search name or email…"></label><div class="grow"></div><span class="hint">${users.length} account${users.length === 1 ? '' : 's'} · people who signed up on the website</span></div>
      <div class="card"><div class="tbl-wrap"><table class="tbl" id="utable"></table></div></div>` });
    const draw = () => {
      const rows = users.filter(u => !q || (u.name + ' ' + u.email).toLowerCase().includes(q));
      $('#utable').innerHTML = `<thead><tr><th>Name</th><th>Joined</th><th>Last sign-in</th><th class="num">Saved homes</th><th class="num">Enquiries</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(u => `
        <tr data-id="${u.id}"><td><div class="t1">${esc(u.name)}</div><div class="t2">${esc(u.email)}</div></td><td class="t2">${ago(u.createdAt)}</td><td class="t2">${ago(u.lastLogin)}</td>
        <td class="num">${u.saved}</td><td class="num">${u.leads}</td><td>${u.disabled ? '<span class="st off">Disabled</span>' : '<span class="st pub">Active</span>'}</td>
        <td style="text-align:right;white-space:nowrap"><button class="btn sm" data-uview="${u.id}">Saved</button> <button class="btn sm" data-utoggle="${u.id}">${u.disabled ? 'Enable' : 'Disable'}</button>${can('owner') ? ` <button class="btn sm danger" data-udel="${u.id}" aria-label="Delete account">${I('trash')}</button>` : ''}</td></tr>`).join('')
        || `<tr><td colspan="7"><div class="empty"><b>${users.length ? 'No matches' : 'No accounts yet'}</b>${users.length ? '' : 'Visitors who create an account to save homes show up here.'}</div></td></tr>`}</tbody>`;
    };
    $('#uq').oninput = e => { q = e.target.value.toLowerCase(); draw(); };
    page.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      const u = users.find(x => x.id === +(b.dataset.uview || b.dataset.utoggle || b.dataset.udel)); if (!u) return;
      if (b.dataset.uview) {
        const L = cache.listings, items = u.savedIds.map(id => L.find(l => l.id === id)).filter(Boolean);
        return openDialog({ title: `${u.name}’s saved homes`, body: items.length ? `<div class="list">${items.map(l => `<a class="li" href="#/listings/${esc(l.id)}" data-dlg-close><img src="${esc(U(l.images[0], 200))}" alt=""><div class="grow"><div class="t1">${esc(l.address)}</div><div class="t2">${esc(priceOf(l))} · ${esc(l.city)}</div></div></a>`).join('')}</div>` : '<div class="empty">Nothing saved yet.</div>' });
      }
      if (b.dataset.utoggle) { try { await api('PUT', '/users/' + u.id, { disabled: !u.disabled }); u.disabled = !u.disabled; draw(); toast(u.disabled ? 'Account disabled and signed out' : 'Account enabled'); } catch (ex) { fail(ex); } }
      if (b.dataset.udel && await confirmBox('Delete this account?', `<b>${esc(u.email)}</b> and their saved homes are removed. Their enquiries stay in Leads. This cannot be undone.`)) {
        try { await api('DELETE', '/users/' + u.id); users.splice(users.indexOf(u), 1); draw(); toast('Account deleted'); } catch (ex) { fail(ex); }
      }
    });
    draw();
  }

  /* =====================================================================
     CONTENT COLLECTIONS (advisors, journal, destinations, pages)
     ===================================================================== */
  const COLL = {
    advisors: { title: 'Advisors', one: 'advisor', thumb: a => a.photo, t1: a => a.name, t2: a => a.title, cols: [['Region', a => a.region], ['Email', a => a.email], ['Listings', a => (cache.listings || []).filter(l => l.advisor === a.id).length, 'num']],
      fields: a => [{ k: 'name', label: 'Name', required: true }, { k: 'title', label: 'Title', value: a.title }, { k: 'region', label: 'Region' }, { k: 'email', label: 'Email', type: 'email', required: true }, { k: 'phone', label: 'Phone' }, { k: 'closed', label: 'Sales closed', hint: 'e.g. $412M' }, { k: 'years', label: 'Years at Meridian', type: 'number' }, { k: 'photo', label: 'Photo', type: 'image', span: 2, optional: true }, { k: 'bio', label: 'Bio', type: 'textarea', span: 2 }] },
    articles: { title: 'Journal', one: 'article', thumb: a => a.img, t1: a => a.title, t2: a => a.kicker, cols: [['Summary', a => (a.dek || '').slice(0, 80) + ((a.dek || '').length > 80 ? '…' : '')]],
      fields: () => [{ k: 'title', label: 'Title', required: true, span: 2 }, { k: 'kicker', label: 'Kicker', hint: 'Small label above the title, e.g. Field note' }, { k: 'img', label: 'Cover image', type: 'image' }, { k: 'dek', label: 'Summary', type: 'textarea', rows: 2, span: 2 }, { k: 'body', label: 'Article', type: 'textarea', rows: 10, span: 2, hint: 'Leave a blank line between paragraphs.', required: true }] },
    destinations: { title: 'Destinations', one: 'destination', thumb: d => d.img, t1: d => d.name, t2: d => d.sub, cols: [['Searches for', d => d.q]],
      fields: () => [{ k: 'name', label: 'Name', required: true }, { k: 'sub', label: 'Subtitle', hint: 'e.g. Colorado' }, { k: 'q', label: 'Search text', required: true, hint: 'What the card searches for, e.g. Aspen' }, { k: 'img', label: 'Image', type: 'image', required: true, span: 2 }] },
    pages: { title: 'Pages', one: 'page', thumb: null, t1: p => p.title, t2: p => '/' + p.id, cols: [['Form', p => p.form || '—'], ['Text', p => ((p.body || [])[0] || '').slice(0, 90) + '…']],
      fields: () => [{ k: 'title', label: 'Title', required: true }, { k: 'form', label: 'Form button', type: 'select', options: [['', 'None'], ['careers', 'Careers application'], ['contact', 'Contact form'], ['valuation', 'Valuation request'], ['newsletter', 'Newsletter']] }, { k: 'body', label: 'Text', type: 'textarea', rows: 10, span: 2, hint: 'Leave a blank line between paragraphs.', required: true }] },
  };
  async function viewCollection(key) {
    const C = COLL[key];
    shell(C.title, { body: '<div class="boot" style="height:40vh">Loading…</div>' });
    const [items] = await Promise.all([api('GET', '/content/' + key), load('listings', '/listings')]);
    if (key === 'advisors') cache.advisors = items;
    const page = shell(C.title, { actions: `<button class="btn dark" id="cNew">${I('plus')} New ${C.one}</button>`, body: `
      <p class="hint" style="margin:0 0 14px">${{ advisors: 'Advisors appear on listings, in the Advisors section and receive leads for their listings.', articles: 'Articles appear in the Journal section of the home page.', destinations: 'Destination cards on the home page; each one runs a search.', pages: 'Footer pages such as About, Privacy and Terms. Their IDs are fixed because the site links to them.' }[key]}</p>
      <div class="card"><div class="tbl-wrap"><table class="tbl" id="ctable"></table></div></div>` });
    const draw = () => {
      $('#ctable').innerHTML = `<thead><tr>${C.thumb ? '<th></th>' : ''}<th>${C.one[0].toUpperCase() + C.one.slice(1)}</th>${C.cols.map(c => `<th class="${c[2] || ''}">${c[0]}</th>`).join('')}<th></th></tr></thead><tbody>${items.map(it => `
        <tr data-id="${esc(it.id)}">${C.thumb ? `<td style="width:66px">${C.thumb(it) ? `<img class="thumb" src="${esc(U(C.thumb(it), 200))}" alt="">` : `<span class="ava">${esc(initials(C.t1(it)))}</span>`}</td>` : ''}
        <td><div class="t1">${esc(C.t1(it))}</div><div class="t2">${esc(C.t2(it) || '')}</div></td>${C.cols.map(c => `<td class="${c[2] || 't2'}">${esc(c[1](it))}</td>`).join('')}
        <td style="text-align:right"><button class="btn sm danger" data-cdel="${esc(it.id)}" aria-label="Delete">${I('trash')}</button></td></tr>`).join('') || `<tr><td colspan="9"><div class="empty">Nothing here yet.</div></td></tr>`}</tbody>`;
    };
    const edit = async it => {
      const fields = C.fields(it || {}).map(f => Object.assign(f, { value: it ? (Array.isArray(it[f.k]) ? it[f.k].join('\n\n') : it[f.k]) : f.type === 'select' ? '' : undefined }));
      const out = await formDialog(it ? `Edit ${C.one}` : `New ${C.one}`, fields, { wide: true, submit: it ? 'Save' : 'Create', onSubmit: async v => {
        if ('body' in v) v.body = String(v.body || '').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
        return it ? api('PUT', `/content/${key}/${encodeURIComponent(it.id)}`, v) : api('POST', '/content/' + key, v);
      } });
      if (!out) return;
      if (it) items[items.indexOf(it)] = out; else items.push(out);
      if (key === 'advisors') cache.advisors = items;
      draw(); toast(it ? 'Saved' : 'Created');
    };
    $('#cNew').onclick = () => edit(null);
    page.addEventListener('click', async e => {
      const d = e.target.closest('[data-cdel]');
      if (d) {
        const it = items.find(x => x.id === d.dataset.cdel);
        if (!(await confirmBox(`Delete this ${C.one}?`, `<b>${esc(C.t1(it))}</b> is removed from the website.${key === 'pages' ? ' Footer links to it will stop working.' : ''}`))) return;
        try { await api('DELETE', `/content/${key}/${encodeURIComponent(it.id)}`); items.splice(items.indexOf(it), 1); draw(); toast('Deleted'); } catch (ex) { fail(ex); }
        return;
      }
      const tr = e.target.closest('tr[data-id]'); if (tr) edit(items.find(x => x.id === tr.dataset.id));
    });
    draw();
  }

  /* =====================================================================
     TEAM, SETTINGS, ACTIVITY (owner)
     ===================================================================== */
  const ROLE_HINT = { owner: 'Everything, including team, settings and activity', editor: 'Listings, leads, accounts and content', agent: 'Only leads assigned to their advisor profile; listings read-only' };
  async function viewTeam() {
    shell('Team', { body: '<div class="boot" style="height:40vh">Loading…</div>' });
    const [team] = await Promise.all([api('GET', '/team'), load('advisors', '/content/advisors')]);
    const page = shell('Team', { actions: `<button class="btn dark" id="tNew">${I('plus')} Add team member</button>`, body: `
      <p class="hint" style="margin:0 0 14px">${Object.entries(ROLE_HINT).map(([r, h]) => `<b style="text-transform:capitalize;color:var(--ink)">${r}</b> — ${h}`).join(' · ')}</p>
      <div class="card"><div class="tbl-wrap"><table class="tbl" id="ttable"></table></div></div>` });
    const draw = () => {
      $('#ttable').innerHTML = `<thead><tr><th>Name</th><th>Role</th><th>Advisor profile</th><th>Last sign-in</th><th>Status</th><th></th></tr></thead><tbody>${team.map(t => `
        <tr data-id="${t.id}"><td><div class="t1">${esc(t.name)}${t.id === me.id ? ' <span class="tag">You</span>' : ''}</div><div class="t2">${esc(t.email)}</div></td>
        <td><select class="in" data-trole="${t.id}" style="height:30px;width:auto" aria-label="Role">${OPT.roles.map(r => `<option value="${r}" ${t.role === r ? 'selected' : ''}>${r[0].toUpperCase() + r.slice(1)}</option>`).join('')}</select></td>
        <td><select class="in" data-tadv="${t.id}" style="height:30px;width:auto" aria-label="Advisor profile"><option value="">—</option>${advisors().map(a => `<option value="${a.id}" ${t.advisorId === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></td>
        <td class="t2">${ago(t.lastLogin)}</td><td>${t.disabled ? '<span class="st off">Disabled</span>' : '<span class="st pub">Active</span>'}</td>
        <td style="text-align:right;white-space:nowrap">${t.id === me.id ? '' : `<button class="btn sm" data-tpw="${t.id}">Reset password</button> <button class="btn sm" data-ttog="${t.id}">${t.disabled ? 'Enable' : 'Disable'}</button> <button class="btn sm danger" data-tdel="${t.id}" aria-label="Remove">${I('trash')}</button>`}</td></tr>`).join('')}</tbody>`;
    };
    const put = async (t, body, msg) => { try { Object.assign(t, await api('PUT', '/team/' + t.id, body)); draw(); toast(msg); } catch (e) { fail(e); draw(); } };
    page.addEventListener('change', e => {
      const t = team.find(x => x.id === +(e.target.dataset.trole || e.target.dataset.tadv)); if (!t) return;
      if (e.target.dataset.trole) put(t, { role: e.target.value }, 'Role updated'); else put(t, { advisorId: e.target.value }, 'Advisor profile updated');
    });
    const onTeamClick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'tNew') {
        const out = await formDialog('Add team member', [
          { k: 'name', label: 'Name', required: true }, { k: 'email', label: 'Email', type: 'email', required: true },
          { k: 'role', label: 'Role', type: 'select', options: OPT.roles.map(r => [r, r[0].toUpperCase() + r.slice(1) + ' — ' + ROLE_HINT[r]]), value: 'editor', span: 2 },
          { k: 'advisorId', label: 'Advisor profile', type: 'select', options: [['', 'None']].concat(advisors().map(a => [a.id, a.name])), hint: 'Agents see the leads for this advisor.' },
          { k: 'password', label: 'Temporary password', type: 'text', required: true, value: tempPw(), hint: 'Share it privately; they can change it after signing in.' }],
          { submit: 'Add member', onSubmit: v => api('POST', '/team', v) });
        if (out) { team.push(out); draw(); toast('Team member added'); }
        return;
      }
      const t = team.find(x => x.id === +(b.dataset.tpw || b.dataset.ttog || b.dataset.tdel)); if (!t) return;
      if (b.dataset.tpw) { const pw = tempPw(); const ok = await formDialog(`Reset ${t.name}’s password`, [{ k: 'password', label: 'New temporary password', required: true, value: pw, span: 2, hint: 'They are signed out everywhere and must use this password next time.' }], { submit: 'Reset password', onSubmit: v => api('PUT', '/team/' + t.id, v) }); if (ok) toast('Password reset'); }
      if (b.dataset.ttog) put(t, { disabled: !t.disabled }, t.disabled ? 'Enabled' : 'Disabled and signed out');
      if (b.dataset.tdel && await confirmBox('Remove this team member?', `<b>${esc(t.email)}</b> loses access to the dashboard immediately.`, 'Remove')) {
        try { await api('DELETE', '/team/' + t.id); team.splice(team.indexOf(t), 1); draw(); toast('Removed'); } catch (ex) { fail(ex); }
      }
    };
    page.addEventListener('click', onTeamClick); $('#tNew').addEventListener('click', onTeamClick);
    draw();
  }
  const tempPw = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map(b => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 56]).join(''); };

  async function viewSettings() {
    shell('Settings', { body: '<div class="boot" style="height:40vh">Loading…</div>' });
    const s = await api('GET', '/settings');
    const fields = [
      { k: 'siteName', label: 'Business name', value: s.siteName },
      { k: 'notifyEmail', label: 'Lead notification email', type: 'email', value: s.notifyEmail, optional: true, hint: 'Recorded for your team. To get emails, point the webhook below at an email service (Zapier, Make, n8n…).' },
      { k: 'leadWebhook', label: 'Lead webhook (https)', value: s.leadWebhook, span: 2, optional: true, hint: 'Every new lead is also POSTed here as JSON — use it for your CRM, Slack or email.' },
      { k: 'leadAutoAssign', label: 'Assign each lead to the listing’s advisor automatically', type: 'checkbox', value: s.leadAutoAssign !== false, span: 2 },
      { k: 'mapTiles', label: 'Map tile URL', value: s.mapTiles, span: 2, optional: true, hint: 'Leave empty for OpenStreetMap. For busy sites use a keyed provider, e.g. https://api.maptiler.com/maps/dataviz/{z}/{x}/{y}.png?key=YOUR_KEY' },
      { k: 'mapAttribution', label: 'Map attribution', value: s.mapAttribution, span: 2, optional: true },
      { k: 'mapTint', label: 'Tint the map to match the site', type: 'checkbox', value: s.mapTint !== false, span: 2 },
    ];
    shell('Settings', { body: `<div class="card" style="max-width:820px"><div class="card-b"><form id="setF" class="grid g2">${fields.map(fieldHTML).join('')}<div class="span2" style="display:flex;justify-content:flex-end"><button class="btn dark" type="submit">Save settings</button></div></form></div></div>` });
    $('#setF').addEventListener('submit', async e => { e.preventDefault(); try { await api('PUT', '/settings', readFields($('#setF'), fields)); toast('Settings saved'); } catch (ex) { fail(ex); } });
  }

  async function viewActivity() {
    shell('Activity', { body: '<div class="boot" style="height:40vh">Loading…</div>' });
    const rows = await api('GET', '/audit');
    shell('Activity', { body: `<p class="hint" style="margin:0 0 14px">Every change made in the dashboard, newest first (last 300).</p><div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Who</th><th>What</th><th>Item</th></tr></thead><tbody>
      ${rows.map(r => `<tr style="cursor:default"><td class="t2" title="${esc(fullDate(r.at))}">${ago(r.at)}</td><td>${esc(r.admin_name)}</td><td style="text-transform:capitalize">${esc(r.action)}</td><td class="t2">${esc(r.target || '')}${r.detail && r.detail.fields ? ' · ' + esc(r.detail.fields.join(', ')) : ''}</td></tr>`).join('') || '<tr><td colspan="4"><div class="empty">No activity yet.</div></td></tr>'}</tbody></table></div></div>` });
  }

  /* ---------- start ---------- */
  async function start() {
    try { const r = await fetch('/api/admin/me', { credentials: 'same-origin' }); if (r.status === 401 || r.status === 404 || !(r.headers.get('content-type') || '').includes('json')) return renderLogin(); me = await r.json(); if (!r.ok) throw new Error(me.error); }
    catch (e) { app.innerHTML = `<div class="boot">Could not reach the server: ${esc(e.message)}</div>`; return; }
    OPT = me.options;
    await Promise.all([load('advisors', '/content/advisors', true), load('leads', '/leads', true)]).catch(() => { });
    route();
  }
  start();
})();
