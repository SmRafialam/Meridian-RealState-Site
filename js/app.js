/* Meridian — site behaviour: search & map, listing presentation, saved homes,
   accounts, forms, modals, gallery and navigation. */
(function () {
  'use strict';
  const D = window.MERIDIAN_DATA, API = window.MeridianAPI;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const img = (id, w) => D.U(id, w);
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").toLowerCase();
  let LISTINGS = D.listings;
  const byId = id => LISTINGS.find(l => l.id === id);
  const advisorOf = l => D.advisors.find(a => a.id === (typeof l === 'string' ? l : l.advisor));
  const initials = n => n.split(' ').map(p => p[0]).join('').slice(0, 2);
  const firstName = n => String(n || '').split(' ')[0];

  /* ---------------- formatting ---------------- */
  const fmt = n => '$' + Math.round(n).toLocaleString('en-US');
  const shortMoney = (n, rent) => rent ? '$' + Math.round(n / 1000) + 'K/mo' : n >= 1e6 ? '$' + (+(n / 1e6).toFixed(n >= 1e7 ? 1 : 2)) + 'M' : '$' + Math.round(n / 1000) + 'K';
  const priceText = l => l.status === 'rent' ? fmt(l.price) + ' / mo' : l.status === 'offmarket' ? 'Price on request' : fmt(l.price);
  const pinText = l => l.status === 'offmarket' ? 'Private' : shortMoney(l.price, l.status === 'rent');
  const specList = l => l.type === 'Land' ? [`${l.acres} acres`, 'Land'] : [`${l.beds} bd`, `${l.baths} ba`, `${l.sqft.toLocaleString('en-US')} sq ft`];
  const statusLine = l => l.status === 'sold' ? 'Sold' : l.open ? l.open : l.listedDays <= 7 ? `New — ${l.listedDays} day${l.listedDays === 1 ? '' : 's'}` : l.badge;
  const psf = l => l.sqft && l.status !== 'rent' && l.status !== 'offmarket' ? `${fmt(l.price / l.sqft)}/sf` : '';
  const STATUS = { sale: 'For sale', rent: 'For rent', sold: 'Sold', offmarket: 'Off-market' };

  /* ---------------- toast ---------------- */
  const toastEl = $('#toast'); let toastT;
  function toast(msg, action) {
    toastEl.innerHTML = esc(msg) + (action ? ` <button type="button">${esc(action.label)}</button>` : '');
    if (action) toastEl.querySelector('button').onclick = () => { toastEl.classList.remove('on'); action.run(); };
    toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), action ? 5000 : 3200);
  }

  /* ---------------- saved homes ---------------- */
  let saved = new Set(API.saved());
  const heart = (l, extra = '') => `<button type="button" class="heart ${extra}" data-save="${l.id}" aria-label="Save ${esc(l.address)}" aria-pressed="false">♥</button>`;
  function refreshSaved() {
    $$('[data-save]').forEach(b => {
      const on = saved.has(b.dataset.save); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      if (b.dataset.label) b.innerHTML = on ? '♥ Saved' : '♡ Save';
    });
    $$('[data-saved-count]').forEach(c => { c.textContent = saved.size; c.classList.toggle('has', saved.size > 0); });
    if (!$('#drawer').hidden) renderDrawer();
  }
  function toggleSave(id) {
    const l = byId(id); if (!l) return;
    if (saved.has(id)) { saved.delete(id); toast('Removed from saved homes', { label: 'Undo', run: () => toggleSave(id) }); }
    else { saved.add(id); toast(`Saved ${l.address}`, { label: 'View saved', run: openDrawer }); }
    API.setSaved([...saved]); refreshSaved();
  }

  /* ---------------- destinations & featured ---------------- */
  function destCount(q) { return LISTINGS.filter(l => l.status !== 'sold' && matchesQuery(l, q)).length; }
  function renderDestinations() {
    $('#destGrid').innerHTML = D.destinations.map(d => {
      const n = destCount(d.q);
      return `<button type="button" class="dcard" data-action="search" data-q="${esc(d.q)}" data-reset>
        <span class="ph"><img src="${img(d.img, 700)}" alt="${esc(d.name)}" loading="lazy"></span>
        <b>${esc(d.name)}</b><small>${esc(d.sub)}</small><em>${n} ${n === 1 ? 'residence' : 'residences'}</em></button>`;
    }).join('');
  }
  function cardHTML(l) {
    const a = advisorOf(l);
    return `<article class="card" data-action="listing" data-id="${l.id}" tabindex="0" aria-label="${esc(l.address)}, ${esc(priceText(l))}">
      <div class="ph"><img src="${img(l.images[0], 900)}" alt="${esc(l.address)}" loading="lazy">
        <span class="tagpill">${esc(l.badge)}</span>${heart(l)}<button type="button" class="tourbtn" data-action="tour" data-id="${l.id}" aria-label="3D tour of ${esc(l.address)}"><i>▶</i> 3D tour</button></div>
      <div class="body">
        <div class="prow"><span class="price">${esc(priceText(l))}</span><span class="psf">${psf(l)}</span></div>
        <div><div class="addr">${esc(l.address)}</div><div class="city">${esc(l.city)}, ${esc(l.region)}</div></div>
        <div class="specs">${specList(l).map(esc).join('<i>|</i>')}</div>
        <div class="agent"><span class="ava">${a.photo ? `<img src="${img(a.photo, 80)}" alt="">` : initials(a.name)}</span>${esc(a.name)}</div>
      </div></article>`;
  }
  function renderFeatured() {
    $('#featuredGrid').innerHTML = LISTINGS.filter(l => l.featured).map(cardHTML).join('');
    $('#allLink').textContent = `All ${LISTINGS.filter(l => l.status !== 'sold').length} listings →`;
  }

  /* ---------------- search ---------------- */
  const S = { q: '', status: 'sale', max: 30, beds: 0, baths: 0, types: new Set(), amen: new Set(), newdev: false, intl: false, sort: 'new', bounds: false, selected: 'coastline-44' };
  const TYPES = ['House', 'Estate', 'Condominium', 'Townhouse', 'Land'];
  const AMEN = ['Waterfront', 'Pool', 'Guesthouse', 'Tennis', 'Elevator', 'Vineyard'];
  const maxPrice = () => S.max >= 30 ? Infinity : S.status === 'rent' ? S.max * 5000 : S.max * 1e6;
  function matchesQuery(l, q) {
    if (!q) return true;
    const hay = norm([l.address, l.city, l.region, l.zip, l.country, l.type, l.badge].join(' '));
    return norm(q).split(/[\s,]+/).filter(Boolean).every(w => hay.includes(w));
  }
  function matches(l, skip) {
    if (l.status !== S.status) return false;
    if (!matchesQuery(l, S.q)) return false;
    if (l.price > maxPrice()) return false;
    if (S.beds && l.beds < S.beds) return false;
    if (S.baths && l.baths < S.baths) return false;
    if (skip !== 'types' && S.types.size && !S.types.has(l.type)) return false;
    for (const a of S.amen) if (!l.amenities.includes(a)) return false;
    if (S.newdev && !l.tags.includes('newdev')) return false;
    if (S.intl && l.country === 'US') return false;
    if (S.bounds && map && !map.getBounds().contains([l.lat, l.lng])) return false;
    return true;
  }
  const SORTS = { new: (a, b) => a.listedDays - b.listedDays, priceDesc: (a, b) => b.price - a.price, priceAsc: (a, b) => a.price - b.price, size: (a, b) => (b.sqft || b.acres * 4e4) - (a.sqft || a.acres * 4e4) };

  function syncControls() {
    $('#q').value = S.q;
    $$('#statusSeg button').forEach(b => b.classList.toggle('on', b.dataset.status === S.status));
    $$('#bedsSeg button').forEach(b => b.classList.toggle('on', +b.dataset.beds === S.beds));
    $$('#bathsSeg button').forEach(b => b.classList.toggle('on', +b.dataset.baths === S.baths));
    $('#price').value = S.max; $('#sort').value = S.sort;
    $('#newdevOnly').checked = S.newdev; $('#intlOnly').checked = S.intl; $('#boundsOnly').checked = S.bounds;
    $$('#amen button').forEach(b => b.classList.toggle('on', S.amen.has(b.dataset.amen)));
    $$('#types input').forEach(i => i.checked = S.types.has(i.value));
    updatePriceLabel();
  }
  function updatePriceLabel() {
    const rent = S.status === 'rent';
    $('#priceLabel').textContent = S.max >= 30 ? 'Any price' : 'Up to ' + shortMoney(maxPrice(), rent);
    $('#priceMin').textContent = rent ? '$5K/mo' : '$1M'; $('#priceMax').textContent = rent ? '$150K+/mo' : '$30M+';
  }
  function buildFilters() {
    $('#amen').innerHTML = AMEN.map(a => `<button type="button" data-amen="${a}" aria-pressed="false">${a}</button>`).join('');
    renderTypeCounts();
  }
  function renderTypeCounts() {
    const pool = LISTINGS.filter(l => matches(l, 'types'));
    $('#types').innerHTML = TYPES.map(t => `<label class="check"><input type="checkbox" value="${t}" ${S.types.has(t) ? 'checked' : ''}><span class="box"></span><span>${t}</span><span class="n">${pool.filter(l => l.type === t).length}</span></label>`).join('');
  }

  let lastResults = [];
  function renderResults(fit = true) {
    const res = LISTINGS.filter(l => matches(l)).sort(SORTS[S.sort]);
    lastResults = res;
    $('#count').textContent = res.length;
    $('#countLabel').textContent = res.length === 1 ? (S.bounds ? 'home in view' : 'home') : (S.bounds ? 'homes in view' : 'homes');
    $('#liveLabel').textContent = S.bounds ? 'Map area' : STATUS[S.status];
    $('#results').innerHTML = res.length ? res.map(l => `
      <div class="res ${l.id === S.selected ? 'sel' : ''}" data-action="listing" data-id="${l.id}" data-scroll="1" role="button" tabindex="0">
        <div class="ph"><img src="${img(l.images[0], 300)}" alt="" loading="lazy"><button type="button" class="tourbtn sm" data-action="tour" data-id="${l.id}" aria-label="3D tour of ${esc(l.address)}"><i>▶</i> 3D</button></div>
        <div>
          <div class="rtop"><span class="rp">${esc(priceText(l))}</span>${heart(l)}</div>
          <div class="rb">${esc(statusLine(l))}</div>
          <div class="ra">${esc(l.address)}</div><div class="rc">${esc(l.city)}, ${esc(l.region)}</div>
          <div class="rs">${specList(l).map(s => `<span>${esc(s)}</span>`).join('')}</div>
        </div></div>`).join('')
      : `<div class="empty">No homes match these filters${S.bounds ? ' in this part of the map' : ''}.<br><button type="button" class="btn btn-line btn-sm" id="emptyReset">Reset filters</button></div>`;
    const er = $('#emptyReset'); if (er) er.onclick = resetFilters;
    renderTypeCounts();
    renderMarkers(res, fit && !S.bounds);
    refreshSaved();
  }
  function resetFilters() {
    Object.assign(S, { q: '', max: 30, beds: 0, baths: 0, types: new Set(), amen: new Set(), newdev: false, intl: false, sort: 'new', bounds: false });
    syncControls(); renderResults();
  }
  function openSearch(opts = {}) {
    if (opts.reset) Object.assign(S, { q: '', max: 30, beds: 0, baths: 0, types: new Set(), amen: new Set(), newdev: false, intl: false, bounds: false });
    if (opts.status) S.status = opts.status;
    if (opts.q != null) S.q = opts.q;
    if (opts.max) S.max = opts.max;
    if (opts.beds != null) S.beds = +opts.beds;
    if (opts.tag === 'newdev') { S.newdev = true; S.status = 'sale'; }
    if (opts.tag === 'international') { S.intl = true; S.status = 'sale'; }
    syncControls(); renderResults();
    if (opts.scroll !== false) $('#search').scrollIntoView({ behavior: 'smooth' });
  }

  function bindSearch() {
    let t; $('#q').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { S.q = e.target.value.trim(); renderResults(); }, 180); });
    $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); S.q = e.target.value.trim(); renderResults(); } });
    $('#statusSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.status = b.dataset.status; if (S.status !== 'sale') S.newdev = false; syncControls(); renderResults(); });
    $('#bedsSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.beds = +b.dataset.beds; syncControls(); renderResults(); });
    $('#bathsSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.baths = +b.dataset.baths; syncControls(); renderResults(); });
    $('#price').addEventListener('input', e => { S.max = +e.target.value; updatePriceLabel(); });
    $('#price').addEventListener('change', () => renderResults());
    $('#types').addEventListener('change', e => { const i = e.target; if (i.checked) S.types.add(i.value); else S.types.delete(i.value); renderResults(); });
    $('#amen').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.amen; S.amen.has(a) ? S.amen.delete(a) : S.amen.add(a); syncControls(); renderResults(); });
    $('#newdevOnly').addEventListener('change', e => { S.newdev = e.target.checked; if (S.newdev) S.status = 'sale'; syncControls(); renderResults(); });
    $('#intlOnly').addEventListener('change', e => { S.intl = e.target.checked; renderResults(); });
    $('#sort').addEventListener('change', e => { S.sort = e.target.value; renderResults(false); });
    $('#boundsOnly').addEventListener('change', e => { S.bounds = e.target.checked; renderResults(!S.bounds); });
    $('#resetBtn').addEventListener('click', resetFilters);
    $$('.fjump button').forEach(b => b.addEventListener('click', () => {
      const g = $('#' + b.dataset.jump); $('#sgrid').classList.add('show-filters');
      g.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); g.classList.add('flash'); setTimeout(() => g.classList.remove('flash'), 900);
    }));
    $('#mview').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const v = b.dataset.view, g = $('#sgrid');
      if (v === 'filters') { const on = !g.classList.contains('show-filters'); g.classList.toggle('show-filters', on); b.classList.toggle('on', on); return; }
      $$('#mview [data-view=list],#mview [data-view=map]').forEach(x => x.classList.toggle('on', x === b));
      g.classList.toggle('show-map', v === 'map'); if (v === 'map' && map) setTimeout(() => { map.invalidateSize(); renderMarkers(lastResults, true); }, 50);
    });
    // hover sync list <-> map
    $('#results').addEventListener('mouseover', e => { const r = e.target.closest('.res'); hl(r && r.dataset.id); });
    $('#results').addEventListener('mouseleave', () => hl(null));
  }

  /* ---------------- map ---------------- */
  let map = null, layer = null; const markers = {};
  function initMap() {
    if (!window.L) { $('#map').innerHTML = '<div class="empty">The map could not load. Check your connection — the list still works.</div>'; return; }
    map = L.map('map', { scrollWheelZoom: false, worldCopyJump: true, zoomControl: true }).setView([40, -40], 2);
    const C = window.MERIDIAN_CONFIG;
    L.tileLayer(C.mapTiles, { maxZoom: 19, attribution: C.mapAttribution, className: C.mapTint ? 'tint' : '' }).addTo(map);
    layer = L.layerGroup().addTo(map);
    map.on('moveend', () => { if (S.bounds) renderResults(false); });
    map.on('click', () => map.scrollWheelZoom.enable());
    map.on('mouseout', () => map.scrollWheelZoom.disable());
    // The map can start hidden (phone list view) or change size with the window: re-measure, and re-frame
    // the results if it was laid out at zero size or the user has not moved it yet.
    let wasHidden = !$('#map').offsetWidth, touched = false;
    map.on('dragstart zoomstart', e => { if (e.hard !== false && !fitting) touched = true; });
    if ('ResizeObserver' in window) new ResizeObserver(() => {
      const w = $('#map').offsetWidth; if (!w) { wasHidden = true; return; }
      map.invalidateSize();
      if ((wasHidden || !touched) && !S.bounds) fitTo(lastResults);
      wasHidden = false;
    }).observe($('#map'));
  }
  let fitting = false;
  function fitTo(res) {
    if (!map || !res.length || !$('#map').offsetWidth) return;
    fitting = true;
    if (res.length === 1) map.setView([res[0].lat, res[0].lng], 12, { animate: false });
    else map.fitBounds(L.latLngBounds(res.map(l => [l.lat, l.lng])), { padding: [50, 50], maxZoom: 12, animate: false });
    setTimeout(() => fitting = false, 50);
  }
  function renderMarkers(res, fit) {
    if (!map) return;
    layer.clearLayers(); for (const k in markers) delete markers[k];
    res.forEach(l => {
      const icon = L.divIcon({ className: 'mp', html: `<div class="mpin ${l.status === 'sold' ? 'sold' : ''} ${l.id === S.selected ? 'sel' : ''}" data-id="${l.id}">${esc(pinText(l))}</div>`, iconSize: [0, 0] });
      const m = L.marker([l.lat, l.lng], { icon, title: l.address, riseOnHover: true, keyboard: true }).addTo(layer);
      m.bindPopup(`<div class="pop"><img src="${img(l.images[0], 480)}" alt=""><div><b>${esc(priceText(l))}</b><span>${esc(l.address)} · ${esc(l.city)}<br>${specList(l).map(esc).join(' · ')}</span><div class="pop-acts"><button type="button" data-action="listing" data-id="${l.id}">View listing</button><button type="button" class="ghost" data-action="tour" data-id="${l.id}">▶ 3D tour</button></div></div></div>`, { closeButton: true, offset: [0, -24] });
      m.on('mouseover', () => hl(l.id)); m.on('mouseout', () => hl(null));
      m.on('popupopen', ev => { const b = ev.popup.getElement().querySelector('[data-action=listing]'); if (b) b.onclick = () => openListing(l.id); });
      markers[l.id] = m;
    });
    if (fit) fitTo(res);
  }
  function hl(id) {
    $$('.mpin.hl').forEach(p => p.classList.remove('hl'));
    $$('.res.hl').forEach(r => r.classList.remove('hl'));
    if (!id) return;
    const p = $(`.mpin[data-id="${id}"]`); if (p) p.classList.add('hl');
    const r = $(`.res[data-id="${id}"]`); if (r) r.classList.add('hl');
  }

  /* ---------------- listing presentation ---------------- */
  let tab = 'overview';
  function openListing(id, { scroll = true, push = true } = {}) {
    const l = byId(id); if (!l) return;
    S.selected = id; tab = 'overview';
    renderDetail(l);
    $$('.res').forEach(r => r.classList.toggle('sel', r.dataset.id === id));
    $$('.mpin').forEach(p => p.classList.toggle('sel', p.dataset.id === id));
    if (push) history.replaceState(null, '', '#listing/' + id);
    if (push || !openListing.seen) API.track('view', id); openListing.seen = true;
    if (scroll) $('#listing').scrollIntoView({ behavior: 'smooth' });
    closeModal(); closeDrawer(); if (map) map.closePopup();
  }
  function renderDetail(l) {
    const a = advisorOf(l), ims = l.images;
    const badge = l.status === 'sold' ? `Sold ${new Date(l.soldOn).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}` : l.status === 'rent' ? 'For rent' : l.status === 'offmarket' ? 'Private listing' : l.tags.includes('newdev') ? 'New development' : l.exclusive ? 'Represented exclusively' : 'For sale';
    const stats = [[l.beds, 'Bedrooms'], [l.baths, 'Baths'], [l.sqft ? l.sqft.toLocaleString('en-US') : 0, 'Interior sq ft'], [l.acres, 'Acres'], [l.built, 'Built']].filter(s => s[0]);
    const cta = { sale: ['showing', 'Request a private showing'], rent: ['rental', 'Apply to rent'], offmarket: ['access', 'Request access'], sold: ['valuation', 'Value my home'] }[l.status];
    $('#detail').innerHTML = `
      <div class="gal">
        <button type="button" class="main" data-lb="0" aria-label="Open photo gallery"><img src="${img(ims[0], 1400)}" alt="${esc(l.address)}"><span class="cnt">1 / ${ims.length} ⤢</span></button>
        <button type="button" class="gal-tour" data-action="tour" data-id="${l.id}"><i>▶</i> Take the 3D motion tour <small>${(l.tour || []).length} stops</small></button>
        <div class="side">
          <button type="button" data-lb="${1 % ims.length}" aria-label="Open photo 2"><img src="${img(ims[1 % ims.length], 900)}" alt="" loading="lazy"></button>
          <button type="button" data-lb="${2 % ims.length}" aria-label="Open photo 3"><img src="${img(ims[2 % ims.length], 900)}" alt="" loading="lazy"></button>
        </div>
      </div>
      <div class="det">
        <div>
          <div class="det-top"><h3>${esc(priceText(l))}</h3><span class="badge">${esc(badge)}</span>
            <div class="det-tools"><button type="button" data-save="${l.id}" data-label="1">♡ Save</button><button type="button" data-action="share" data-id="${l.id}">↗ Share</button></div></div>
          <div class="det-addr">${esc(l.address)} · ${esc(l.city)}, ${esc(l.region)} ${esc(l.zip)}</div>
          <div class="det-stats">${stats.map(s => `<div><b>${esc(s[0])}</b><span>${s[1]}</span></div>`).join('')}</div>
          <div class="tabs" role="tablist">${[['overview', 'Overview'], ['rooms', l.type === 'Land' ? 'Approvals' : 'Rooms'], ['hood', 'Neighborhood'], ['history', 'Tax & History']].map(([k, n]) => `<button type="button" role="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${n}</button>`).join('')}</div>
          <div class="tabpane" id="tabpane" role="tabpanel"></div>
          <div class="det-cta">
            <button type="button" class="btn btn-dark" data-action="form" data-form="${cta[0]}" data-id="${l.id}">${cta[1]}</button>
            <button type="button" class="btn btn-line" data-action="tour" data-id="${l.id}">▶ 3D tour</button>
            ${l.status === 'sold' ? `<button type="button" class="btn btn-line" data-action="similar" data-id="${l.id}">See similar homes</button>` : `<button type="button" class="btn btn-line" data-action="brochure" data-id="${l.id}">Download the brochure</button>`}
          </div>
        </div>
        <div class="side-col">
          <div class="agent-card">
            <div class="who"><span class="big-ava">${a.photo ? `<img src="${img(a.photo, 200)}" alt="${esc(a.name)}">` : initials(a.name)}</span>
              <div><button type="button" class="nm" data-action="advisor" data-id="${a.id}" style="background:none;border:0;color:inherit;text-align:left">${esc(a.name)}</button><div class="tt">${esc(a.title)}</div></div></div>
            <div class="acts">
              <button type="button" class="btn btn-gold" data-action="form" data-form="message" data-id="${l.id}">Message ${esc(firstName(a.name))}</button>
              <a class="btn btn-ghost-l" href="tel:${a.phone.replace(/[^+\d]/g, '')}">${esc(a.phone)}</a>
            </div>
          </div>
          <div class="fin" id="fin"></div>
        </div>
      </div>`;
    renderTab(l); renderFinance(l); refreshSaved();
    $$('#detail [data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; $$('#detail [data-tab]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); renderTab(l); });
    $$('#detail [data-lb]').forEach(b => b.onclick = () => openLightbox(l, +b.dataset.lb));
  }
  function renderTab(l) {
    const p = $('#tabpane');
    if (tab === 'overview') p.innerHTML = `<p>${esc(l.desc)}</p>${l.amenities.length ? `<p><b style="font-weight:500">Features:</b> ${l.amenities.map(esc).join(' · ')}</p>` : ''}`;
    if (tab === 'rooms') p.innerHTML = `<ul class="kv">${l.rooms.map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ul>`;
    if (tab === 'hood') p.innerHTML = `<p>${esc(l.hood)}</p><p><button type="button" class="link-u" data-action="mapto" data-id="${l.id}">Show on the map →</button></p>`;
    if (tab === 'history') {
      const tax = l.status === 'rent' ? null : Math.round(l.price * l.taxRate);
      p.innerHTML = `<ul class="kv">${tax != null ? `<li><b>Est. annual property tax</b><span>${tax ? fmt(tax) : 'None'}</span></li>` : ''}${l.history.map(([d, e, v]) => `<li><b>${esc(new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }))} · ${esc(e)}</b><span>${esc(v)}</span></li>`).join('')}</ul>`;
    }
  }
  const FIN = { down: 20, rate: 5.85, term: 30 };
  function renderFinance(l) {
    const f = $('#fin');
    if (l.status === 'rent') {
      f.innerHTML = `<div class="flabel">Monthly rent</div><div class="big">${fmt(l.price)}</div><div class="sub">${l.badge === 'Seasonal' ? 'Seasonal, December–March' : '12-month lease, furnished'}</div>
        <div class="fin-rows"><div><span>Security deposit</span><span>${fmt(l.price * 2)}</span></div><div><span>Available</span><span>${l.badge === 'Seasonal' ? 'Dec 1' : 'Now'}</span></div><div><span>Pets</span><span>On approval</span></div></div>
        <button type="button" class="link-u" data-action="form" data-form="rental" data-id="${l.id}">Apply to rent</button>`;
      return;
    }
    if (l.status === 'sold') {
      f.innerHTML = `<div class="flabel">Sold for</div><div class="big">${fmt(l.price)}</div><div class="sub">${esc(new Date(l.soldOn).toLocaleDateString('en-US', { dateStyle: 'long' }))}</div>
        <div class="fin-rows"><div><span>Days to contract</span><span>9</span></div><div><span>Represented</span><span>Seller</span></div></div>
        <button type="button" class="link-u" data-action="sell">What is my home worth?</button>`;
      return;
    }
    const calc = () => {
      const P = l.price * (1 - FIN.down / 100), r = FIN.rate / 100 / 12, n = FIN.term * 12;
      const pi = r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n;
      const tax = l.price * l.taxRate / 12, ins = l.price * (l.amenities.includes('Waterfront') ? 0.0059 : 0.0035) / 12, hoa = l.hoa || 0;
      return { pi, tax, ins, hoa, total: pi + tax + ins + hoa };
    };
    const draw = () => {
      const c = calc(), jumbo = l.price * (1 - FIN.down / 100) > 766550;
      $('#finBig').textContent = fmt(c.total);
      $('#finSub').textContent = `${FIN.down}% down · ${FIN.term}-yr ${jumbo ? 'jumbo ' : ''}at ${FIN.rate}%`;
      $('#finRows').innerHTML = [['Principal & interest', c.pi], ['Property taxes', c.tax], [l.amenities.includes('Waterfront') ? 'Insurance (coastal)' : 'Insurance', c.ins], ['HOA / association', c.hoa]].map(([k, v]) => `<div><span>${k}</span><span>${fmt(v)}</span></div>`).join('');
    };
    f.innerHTML = `<div class="flabel">Estimated monthly</div><div class="big" id="finBig"></div><div class="sub" id="finSub"></div>
      <div class="fin-ctl">
        <label>Down<select id="finDown">${[10, 20, 25, 30, 40, 50].map(v => `<option value="${v}" ${v === FIN.down ? 'selected' : ''}>${v}%</option>`).join('')}</select></label>
        <label>Rate %<input id="finRate" type="number" min="0" max="20" step="0.05" value="${FIN.rate}" inputmode="decimal"></label>
        <label>Term<select id="finTerm"><option value="30" ${FIN.term === 30 ? 'selected' : ''}>30 yr</option><option value="15" ${FIN.term === 15 ? 'selected' : ''}>15 yr</option></select></label>
      </div>
      <div class="fin-rows" id="finRows"></div>
      <button type="button" class="link-u" data-action="form" data-form="prequal" data-id="${l.id}">Get pre-qualified</button>`;
    $('#finDown').onchange = e => { FIN.down = +e.target.value; draw(); };
    $('#finRate').oninput = e => { const v = parseFloat(e.target.value); if (v >= 0 && v <= 20) { FIN.rate = v; draw(); } };
    $('#finTerm').onchange = e => { FIN.term = +e.target.value; draw(); };
    draw();
  }

  /* ---------------- brochure (print / save as PDF) ---------------- */
  function brochure(l) {
    const a = advisorOf(l), w = window.open('', '_blank');
    if (!w) { toast('Please allow pop-ups to download the brochure.'); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(l.address)} — Meridian</title>
      <link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:wght@400;500&family=Jost:wght@300;400&family=IBM+Plex+Mono&display=swap" rel="stylesheet">
      <style>body{font-family:Jost,sans-serif;color:#1A1613;margin:0;padding:40px;max-width:900px;margin:auto}h1,h2{font-family:'Bodoni Moda',serif;font-weight:400}h1{font-size:44px;margin:24px 0 4px}h2{font-size:24px;margin:30px 0 10px}
      .m{font-family:'IBM Plex Mono',monospace;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#8A6A3E}img{width:100%;display:block}.g{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
      .s{display:flex;gap:30px;border-top:1px solid #ddd;border-bottom:1px solid #ddd;padding:14px 0;margin:20px 0}.s b{font-family:'Bodoni Moda',serif;font-size:22px;font-weight:400;display:block}p,li{font-weight:300;line-height:1.7}
      @media print{body{padding:0}.np{display:none}}</style></head><body>
      <div class="m">Meridian · Private Residential Brokerage</div><h1>${esc(priceText(l))}</h1><div>${esc(l.address)} · ${esc(l.city)}, ${esc(l.region)} ${esc(l.zip)}</div>
      <div class="s">${[[l.beds, 'Bedrooms'], [l.baths, 'Baths'], [l.sqft && l.sqft.toLocaleString('en-US'), 'Sq ft'], [l.acres, 'Acres'], [l.built, 'Built']].filter(x => x[0]).map(x => `<div><b>${x[0]}</b><span class="m">${x[1]}</span></div>`).join('')}</div>
      <img src="${img(l.images[0], 1600)}"><div class="g">${l.images.slice(1, 5).map(i => `<img src="${img(i, 800)}">`).join('')}</div>
      <h2>The house</h2><p>${esc(l.desc)}</p><h2>Rooms</h2><ul>${l.rooms.map(([k, v]) => `<li><b>${esc(k)}</b> — ${esc(v)}</li>`).join('')}</ul>
      <h2>Neighborhood</h2><p>${esc(l.hood)}</p><h2>Your advisor</h2><p>${esc(a.name)}, ${esc(a.title)}<br>${esc(a.phone)} · ${esc(a.email)}</p>
      <p class="m">Information deemed reliable but not guaranteed. ${esc(location.origin + location.pathname)}#listing/${l.id}</p>
      <button class="np" onclick="print()" style="padding:12px 22px;background:#1A1613;color:#fff;border:0;cursor:pointer">Print / Save as PDF</button>
      <script>window.onload=()=>setTimeout(()=>print(),600)<\/script></body></html>`);
    w.document.close();
  }

  /* ---------------- lightbox ---------------- */
  const lb = $('#lightbox'); let LB = null, lbOpener = null;
  function openLightbox(l, i) {
    lbOpener = document.activeElement; LB = { l, i };
    lb.hidden = false; document.body.style.overflow = 'hidden'; drawLB();
  }
  function drawLB() {
    const { l, i } = LB, n = l.images.length;
    lb.innerHTML = `<img src="${img(l.images[i], 2000)}" alt="${esc(l.address)} — photo ${i + 1} of ${n}">
      <button type="button" class="lb-btn prev" aria-label="Previous photo">←</button><button type="button" class="lb-btn next" aria-label="Next photo">→</button>
      <button type="button" class="lb-x" aria-label="Close gallery">×</button><div class="lb-c">${i + 1} / ${n}</div>`;
    lb.querySelector('.prev').onclick = e => { e.stopPropagation(); LB.i = (i - 1 + n) % n; drawLB(); };
    lb.querySelector('.next').onclick = e => { e.stopPropagation(); LB.i = (i + 1) % n; drawLB(); };
    lb.querySelector('.lb-x').onclick = closeLightbox;
    lb.querySelector('.lb-x').focus();
  }
  function closeLightbox() { lb.hidden = true; LB = null; document.body.style.overflow = ''; lbOpener && lbOpener.focus && lbOpener.focus(); }
  lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
  let tx = 0; lb.addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
  lb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - tx; if (LB && Math.abs(d) > 50) { const n = LB.l.images.length; LB.i = (LB.i + (d < 0 ? 1 : -1) + n) % n; drawLB(); } });

  /* ---------------- modal ---------------- */
  const modal = $('#modal'), box = $('#modalBox'); let opener = null;
  function openModal(html, { wide = false } = {}) {
    if (modal.hidden) opener = document.activeElement;
    box.className = 'modal-box' + (wide ? ' wide' : '');
    box.innerHTML = `<button type="button" class="x" data-close aria-label="Close">×</button>` + html;
    modal.hidden = false; document.body.style.overflow = 'hidden';
    const f = box.querySelector('input:not([type=hidden]),select,textarea') || box.querySelector('.x'); setTimeout(() => f && f.focus(), 30);
  }
  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true; box.innerHTML = ''; document.body.style.overflow = '';
    opener && opener.focus && document.contains(opener) && opener.focus();
  }
  function trap(e, root) {
    if (e.key !== 'Tab') return;
    const f = $$('a[href],button:not([disabled]),input,select,textarea,[tabindex="0"]', root).filter(x => x.offsetParent !== null);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------------- forms ---------------- */
  const today = () => new Date().toISOString().slice(0, 10);
  const F = {
    name: { n: 'name', l: 'Full name', req: 1, ac: 'name' },
    email: { n: 'email', l: 'Email', t: 'email', req: 1, ac: 'email' },
    phone: { n: 'phone', l: 'Phone', t: 'tel', ac: 'tel' },
    phoneReq: { n: 'phone', l: 'Phone', t: 'tel', req: 1, ac: 'tel' },
    msg: { n: 'message', l: 'Message', t: 'textarea', full: 1 },
  };
  const FORMS = {
    showing: { title: 'Request a private showing', sub: (l, a) => `${l.address}, ${l.city}. ${firstName(a.name)} will confirm your time within a few hours.`, submit: 'Request showing',
      fields: [F.name, F.email, F.phoneReq, { n: 'date', l: 'Preferred date', t: 'date', req: 1, min: today }, { n: 'time', l: 'Time', t: 'select', opts: ['Morning (9–12)', 'Midday (12–2)', 'Afternoon (2–5)', 'Evening (5–7)', 'Virtual tour'], req: 1 }, F.msg],
      done: (d, l) => `Your showing request for ${l.address} on ${new Date(d.date + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} is in. We’ll confirm by email.` },
    rental: { title: 'Apply to rent', sub: l => `${l.address}, ${l.city} · ${fmt(l.price)} / month`, submit: 'Send application',
      fields: [F.name, F.email, F.phoneReq, { n: 'moveIn', l: 'Move-in date', t: 'date', req: 1, min: today }, { n: 'length', l: 'Length of stay', t: 'select', opts: ['1–3 months', 'Season', '6 months', '12 months', '12+ months'], req: 1 }, { n: 'occupants', l: 'Occupants', t: 'number', min: 1 }, F.msg],
      done: (d, l) => `Thanks — your application for ${l.address} is with the leasing team.` },
    access: { title: 'Request access', sub: l => `${l.address} is shown privately. Tell us a little about your search and we’ll send the full brochure.`, submit: 'Request access',
      fields: [F.name, F.email, F.phoneReq, { n: 'agent', l: 'Working with an agent?', t: 'select', opts: ['No', 'Yes'], req: 1 }, { n: 'budget', l: 'Budget', t: 'select', opts: ['Under $5M', '$5M–$10M', '$10M–$20M', '$20M+'], req: 1 }, F.msg],
      done: () => 'Request received. An advisor will verify and send access within one business day.' },
    message: { title: (l, a) => `Message ${firstName(a.name)}`, sub: (l, a) => `${a.name} · ${a.title}`, submit: 'Send message',
      fields: [F.name, F.email, F.phone, { ...F.msg, req: 1, value: l => l ? `I’m interested in ${l.address}, ${l.city}. ` : '' }],
      done: (d, l, a) => `Your message is with ${firstName(a.name)}, who usually replies the same day.` },
    prequal: { title: 'Get pre-qualified', sub: l => `For ${l.address} or similar homes. A Meridian lending partner will contact you; there is no credit check at this step.`, submit: 'Start pre-qualification',
      fields: [F.name, F.email, F.phoneReq, { n: 'price', l: 'Target price', t: 'text', value: l => l ? fmt(l.price) : '', req: 1 }, { n: 'down', l: 'Down payment', t: 'select', opts: ['10%', '20%', '25%', '30%+', 'All cash'], req: 1 }, { n: 'income', l: 'Annual income', t: 'select', opts: ['Under $250K', '$250K–$500K', '$500K–$1M', '$1M+', 'Prefer not to say'] }],
      done: () => 'Thank you. A lending partner will be in touch within one business day.' },
    valuation: { title: 'Request a valuation', sub: () => 'A private, no-obligation assessment from the advisor who knows your street — usually within two business days.', submit: 'Request valuation',
      fields: [{ n: 'address', l: 'Property address', req: 1, full: 1, ac: 'street-address', value: (l, x) => x.address || '' }, F.name, F.email, F.phone, { n: 'timing', l: 'Thinking of selling', t: 'select', opts: ['Now', 'In 3–6 months', 'In 6–12 months', 'Just curious'], req: 1 }, F.msg],
      done: d => `We’ll prepare a valuation for ${d.address} and be in touch within two business days.` },
    newsletter: { title: 'The Quarterly, by email', sub: () => 'Our market desk’s read on all 42 markets, four times a year. No spam; unsubscribe any time.', submit: 'Subscribe',
      fields: [{ ...F.email, full: 1 }, { ...F.name, req: 0 }, { n: 'market', l: 'Market of interest', t: 'select', opts: ['All markets', 'East End & New York', 'California', 'Mountain West', 'Europe', 'Middle East & Asia'] }],
      done: d => `You’re subscribed with ${d.email}. The next issue goes out at the end of the quarter.` },
    contact: { title: 'Contact Meridian', sub: () => 'Tell us what you need and the right advisor will reply, usually the same day. Or call +1 (212) 555 0100.', submit: 'Send',
      fields: [F.name, F.email, F.phone, { n: 'topic', l: 'Topic', t: 'select', opts: ['Buying', 'Selling', 'Renting', 'Press', 'Something else'], req: 1 }, { ...F.msg, req: 1 }],
      done: () => 'Thanks — we’ve got your message and will reply shortly.' },
    careers: { title: 'Apply to Meridian', sub: () => 'Tell us about yourself and the market you know best.', submit: 'Send application',
      fields: [F.name, F.email, F.phone, { n: 'market', l: 'Market', t: 'select', opts: ['New York', 'East End', 'California', 'Chicago', 'Southeast', 'Mountain West', 'International'], req: 1 }, { n: 'link', l: 'LinkedIn or portfolio', t: 'url', full: 1 }, { ...F.msg, l: 'About you', req: 1 }],
      done: () => 'Thank you for applying. Our team reads every application and will reply within two weeks.' },
  };
  const val = (v, l, x) => typeof v === 'function' ? v(l, x) : v;
  function fieldHTML(f, l, x, sess) {
    const id = 'f_' + f.n, v = f.value ? val(f.value, l, x) : sess && (f.n === 'name' || f.n === 'email') ? sess[f.n] : '';
    const req = f.req ? 'required aria-required="true"' : '';
    let input;
    if (f.t === 'textarea') input = `<textarea id="${id}" name="${f.n}" ${req}>${esc(v)}</textarea>`;
    else if (f.t === 'select') input = `<select id="${id}" name="${f.n}" ${req}><option value="">Choose…</option>${f.opts.map(o => `<option>${esc(o)}</option>`).join('')}</select>`;
    else input = `<input id="${id}" name="${f.n}" type="${f.t || 'text'}" value="${esc(v)}" ${f.ac ? `autocomplete="${f.ac}"` : ''} ${f.min ? `min="${val(f.min)}"` : ''} ${req}>`;
    return `<label class="fld ${f.full || f.t === 'textarea' ? 'full' : ''}" for="${id}"><span>${esc(f.l)}${f.req ? ' *' : ''}</span>${input}<em></em></label>`;
  }
  function validate(form, fields) {
    let ok = true;
    fields.forEach(f => {
      const el = form.elements[f.n], v = (el.value || '').trim(), wrap = el.closest('.fld'); let msg = '';
      if (f.req && !v) msg = 'Required';
      else if (v && f.t === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'Enter a valid email';
      else if (v && f.t === 'tel' && v.replace(/\D/g, '').length < 7) msg = 'Enter a valid phone number';
      else if (v && f.t === 'date' && f.min && v < val(f.min)) msg = 'Choose a future date';
      else if (v && f.t === 'url' && !/^https?:\/\/\S+\.\S+/.test(v)) msg = 'Enter a full link starting with https://';
      wrap.classList.toggle('bad', !!msg); wrap.querySelector('em').textContent = msg; if (msg && ok) { el.focus(); ok = false; }
    });
    const c = form.elements.consent; if (c && !c.checked) { ok && c.focus(); ok = false; form.querySelector('.consent').style.color = '#B4472B'; }
    return ok;
  }
  function openForm(type, listingId, extra = {}) {
    const cfg = FORMS[type]; if (!cfg) return;
    const l = listingId ? byId(listingId) : null, a = l ? advisorOf(l) : extra.advisor ? advisorOf(extra.advisor) : D.advisors[0], sess = API.session();
    const T = v => typeof v === 'function' ? v(l, a) : v;
    openModal(`<h2 class="m-title" id="modalTitle">${esc(T(cfg.title))}</h2><p class="m-sub">${esc(T(cfg.sub))}</p>
      <form class="form" novalidate>${cfg.fields.map(f => fieldHTML(f, l, extra, sess)).join('')}
        <label class="consent"><input type="checkbox" name="consent" required><span>I agree to be contacted about this request. See our <a href="#" data-action="page" data-page="privacy" style="text-decoration:underline">privacy policy</a>.</span></label>
        <div class="err" hidden></div>
        <div class="actions"><button class="btn btn-dark" type="submit">${esc(cfg.submit)}</button><button class="btn btn-line" type="button" data-close>Cancel</button></div>
      </form>`);
    const form = box.querySelector('form');
    form.addEventListener('input', e => { const w = e.target.closest('.fld'); if (w && w.classList.contains('bad')) { w.classList.remove('bad'); w.querySelector('em').textContent = ''; } if (e.target.name === 'consent') form.querySelector('.consent').style.color = ''; });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!validate(form, cfg.fields)) return;
      const data = Object.fromEntries(new FormData(form)); delete data.consent;
      const btn = form.querySelector('[type=submit]'), err = form.querySelector('.err');
      btn.disabled = true; btn.textContent = 'Sending…'; err.hidden = true;
      try {
        await API.submitLead(type, { ...data, listing: l ? { id: l.id, address: l.address, price: l.price } : undefined, advisor: a ? a.email : undefined });
        const ics = type === 'showing' ? icsLink(l, data) : '';
        box.innerHTML = `<button type="button" class="x" data-close aria-label="Close">×</button><div class="ok"><div class="tick">✓</div>
          <h2 class="m-title" id="modalTitle">Thank you${data.name ? ', ' + esc(firstName(data.name)) : ''}.</h2><p class="m-sub">${esc(cfg.done(data, l, a))}</p>
          <div class="actions" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">${ics}<button type="button" class="btn btn-dark" data-close>Done</button></div></div>`;
        box.querySelector('[data-close]').focus();
      } catch (ex) { err.textContent = ex.message || 'Something went wrong. Please try again.'; err.hidden = false; btn.disabled = false; btn.textContent = cfg.submit; }
    });
  }
  function icsLink(l, d) {
    const start = { 'Morning (9–12)': '100000', 'Midday (12–2)': '123000', 'Afternoon (2–5)': '150000', 'Evening (5–7)': '173000', 'Virtual tour': '120000' }[d.time] || '120000';
    const day = d.date.replace(/-/g, ''), end = String(+start.slice(0, 2) + 1).padStart(2, '0') + start.slice(2);
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meridian//Showing//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@meridian`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART:${day}T${start}`, `DTEND:${day}T${end}`, `SUMMARY:Showing (requested): ${l.address}`, `LOCATION:${l.address}, ${l.city}, ${l.region}`, `DESCRIPTION:Pending confirmation from Meridian. ${location.origin + location.pathname}#listing/${l.id}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return `<a class="btn btn-line" download="meridian-showing.ics" href="data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}">Add to calendar</a>`;
  }

  /* ---------------- accounts ---------------- */
  function refreshAccount() {
    const s = API.session();
    $$('[data-account-label]').forEach(b => b.textContent = s ? (b.closest('.mnav') ? 'My account' : firstName(s.name)) : 'Sign in');
  }
  function authModal(mode = 'in') {
    const up = mode === 'up';
    openModal(`<h2 class="m-title" id="modalTitle">${up ? 'Create your account' : 'Welcome back'}</h2>
      <p class="m-sub">${up ? 'Save homes across visits, track your requests and get new listings first.' : 'Sign in to see your saved homes and requests.'}</p>
      <div class="m-tabs"><button type="button" class="${up ? '' : 'on'}" data-auth="in">Sign in</button><button type="button" class="${up ? 'on' : ''}" data-auth="up">Create account</button></div>
      <form class="form" novalidate>
        ${up ? fieldHTML({ n: 'name', l: 'Full name', req: 1, ac: 'name', full: 1 }) : ''}
        ${fieldHTML({ n: 'email', l: 'Email', t: 'email', req: 1, ac: 'email', full: 1 })}
        ${fieldHTML({ n: 'password', l: up ? 'Password (8+ characters)' : 'Password', t: 'password', req: 1, ac: up ? 'new-password' : 'current-password', full: 1 })}
        <div class="err" hidden></div>
        <div class="actions"><button class="btn btn-dark" type="submit">${up ? 'Create account' : 'Sign in'}</button>${up ? '' : '<button type="button" class="link-u" data-auth="reset" style="font-size:11px">Forgot password?</button>'}</div>
      </form>`);
    $$('[data-auth]', box).forEach(b => b.onclick = () => b.dataset.auth === 'reset' ? resetModal() : authModal(b.dataset.auth));
    const form = box.querySelector('form'), fields = [up && { n: 'name', req: 1 }, { n: 'email', t: 'email', req: 1 }, { n: 'password', t: 'password', req: 1 }].filter(Boolean);
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (!validate(form, fields)) return;
      const d = Object.fromEntries(new FormData(form)), err = form.querySelector('.err'), btn = form.querySelector('[type=submit]');
      if (up && d.password.length < 8) { err.textContent = 'Use at least 8 characters for your password.'; err.hidden = false; return; }
      btn.disabled = true; err.hidden = true;
      try {
        const s = up ? await API.signUp(d) : await API.signIn(d);
        saved = new Set(API.saved()); refreshSaved(); refreshAccount(); closeModal();
        toast(up ? `Welcome to Meridian, ${firstName(s.name)}.` : `Welcome back, ${firstName(s.name)}.`);
      } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
    });
  }
  function resetModal() {
    openModal(`<h2 class="m-title" id="modalTitle">Reset your password</h2><p class="m-sub">Enter your email and we’ll send you a link to choose a new password.</p>
      <form class="form" novalidate>${fieldHTML({ n: 'email', l: 'Email', t: 'email', req: 1, ac: 'email', full: 1 })}<div class="err" hidden></div>
      <div class="actions"><button class="btn btn-dark" type="submit">Send reset link</button><button type="button" class="link-u" data-auth="in" style="font-size:11px">Back to sign in</button></div></form>`);
    box.querySelector('[data-auth]').onclick = () => authModal('in');
    const form = box.querySelector('form');
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (!validate(form, [{ n: 'email', t: 'email', req: 1 }])) return;
      await API.submitLead('password-reset', { email: form.elements.email.value.trim() });
      box.querySelector('.m-sub').textContent = 'If an account exists for that email, a reset link is on its way. Check your inbox (and spam folder).';
      form.remove();
    });
  }
  function accountModal() {
    const s = API.session(), reqs = API.myRequests().slice(0, 6);
    openModal(`<h2 class="m-title" id="modalTitle">Hi, ${esc(firstName(s.name))}</h2><p class="m-sub">${esc(s.email)}</p>
      <ul class="acct-menu"><li><button type="button" data-acct="saved">Saved homes (${saved.size})</button></li><li><button type="button" data-acct="search">Search homes</button></li><li><button type="button" data-acct="out">Sign out</button></li></ul>
      <h3 class="flabel" style="margin-top:30px">Your recent requests</h3>${reqs.length ? reqs.map(r => `<div class="req"><b>${esc(r.type.replace('-', ' '))}</b>${r.listing ? ' · ' + esc(r.listing.address) : r.address ? ' · ' + esc(r.address) : ''}<span>${esc(new Date(r.submittedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }))}</span></div>`).join('') : '<p class="m-sub" style="margin:10px 0 0">No requests yet.</p>'}`);
    $$('[data-acct]', box).forEach(b => b.onclick = () => {
      const k = b.dataset.acct; closeModal();
      if (k === 'saved') openDrawer();
      if (k === 'search') openSearch({ reset: true });
      if (k === 'out') { API.signOut(); saved = new Set(API.saved()); refreshSaved(); refreshAccount(); toast('You’re signed out.'); }
    });
  }

  /* ---------------- saved drawer ---------------- */
  const drawer = $('#drawer');
  function renderDrawer() {
    const list = [...saved].map(byId).filter(Boolean), s = API.session();
    $('#drawerBox').innerHTML = `<button type="button" class="x" data-close aria-label="Close">×</button>
      <div class="eyebrow">Your list</div><h2 class="m-title">Saved homes</h2>
      ${list.length ? `<ul class="mini-list">${list.map(l => `<li><div class="mini"><img src="${img(l.images[0], 240)}" alt=""><button type="button" data-action="listing" data-id="${l.id}" style="background:none;border:0;text-align:left"><b>${esc(priceText(l))}</b><span>${esc(l.address)} · ${esc(l.city)}</span></button>${heart(l)}</div></li>`).join('')}</ul>`
        : '<p class="m-sub">No saved homes yet. Tap ♥ on any home to keep it here.</p>'}
      ${s ? '' : `<p class="m-sub" style="margin-top:24px">Saved on this device. <button type="button" class="link-u" data-action="account" style="font-size:11px">Sign in</button> to keep them on your account.</p>`}
      ${list.length ? `<button type="button" class="btn btn-dark" style="margin-top:24px;width:100%" data-action="form" data-form="showing" data-id="${list[0].id}">Book a viewing</button>` : `<button type="button" class="btn btn-dark" style="margin-top:12px" data-action="search" data-reset>Browse listings</button>`}`;
    refreshSavedIconsOnly();
  }
  function refreshSavedIconsOnly() { $$('#drawerBox [data-save]').forEach(b => b.classList.toggle('on', saved.has(b.dataset.save))); }
  function openDrawer() { closeModal(); opener = document.activeElement; renderDrawer(); drawer.hidden = false; document.body.style.overflow = 'hidden'; setTimeout(() => $('#drawerBox .x').focus(), 30); }
  function closeDrawer() { if (drawer.hidden) return; drawer.hidden = true; document.body.style.overflow = ''; }

  /* ---------------- advisors, journal, pages ---------------- */
  function renderAdvisors() {
    $('#advisorGrid').innerHTML = D.advisors.filter(a => a.photo).map(a => `<button type="button" class="acard" data-action="advisor" data-id="${a.id}">
      <div class="ph"><img src="${img(a.photo, 700)}" alt="${esc(a.name)}" loading="lazy"></div><b>${esc(a.name)}</b><em>${esc(a.region)}</em><small>${esc(a.closed)} closed · ${a.years} yrs</small></button>`).join('');
  }
  function advisorModal(id) {
    const a = advisorOf(id), ls = LISTINGS.filter(l => l.advisor === id && l.status !== 'sold');
    openModal(`<div class="adv-modal"><div class="ph">${a.photo ? `<img src="${img(a.photo, 500)}" alt="${esc(a.name)}">` : initials(a.name)}</div>
      <div><div class="eyebrow">${esc(a.title)}</div><h2 class="m-title" id="modalTitle">${esc(a.name)}</h2><p class="m-sub">${esc(a.closed)} closed · ${a.years} years · ${esc(a.region)}</p>
      <div class="m-body"><p>${esc(a.bio)}</p></div>
      <div class="det-cta" style="margin-top:22px"><button type="button" class="btn btn-dark btn-sm" data-action="form" data-form="message" data-advisor="${a.id}">Message ${esc(firstName(a.name))}</button>
      <a class="btn btn-line btn-sm" href="tel:${a.phone.replace(/[^+\d]/g, '')}">Call</a><a class="btn btn-line btn-sm" href="mailto:${esc(a.email)}">Email</a></div></div></div>
      ${ls.length ? `<h3 class="flabel" style="margin-top:30px">Currently representing</h3><ul class="mini-list">${ls.map(l => `<li><button type="button" class="mini" data-action="listing" data-id="${l.id}"><img src="${img(l.images[0], 240)}" alt=""><span><b>${esc(priceText(l))}</b><span>${esc(l.address)} · ${esc(l.city)}</span></span><span class="mono gold">${STATUS[l.status]}</span></button></li>`).join('')}</ul>` : ''}`, { wide: true });
  }
  function renderJournal() {
    $('#journalGrid').insertAdjacentHTML('beforeend', D.articles.filter(a => a.id !== 'quarterly').map(a => `<button type="button" class="art" data-action="article" data-id="${a.id}">
      <div class="ph"><img src="${img(a.img, 800)}" alt="" loading="lazy"></div><em>${esc(a.kicker)}</em><b>${esc(a.title)}</b><p>${esc(a.dek)}</p></button>`).join(''));
  }
  function articleModal(id) {
    const a = D.articles.find(x => x.id === id); if (!a) return;
    openModal(`<div class="m-hero"><img src="${img(a.img, 1400)}" alt=""></div><div class="eyebrow">${esc(a.kicker)}</div><h2 class="m-title" id="modalTitle">${esc(a.title)}</h2>
      <p class="m-sub">${esc(a.dek)}</p><div class="m-body">${a.body.map(p => `<p>${esc(p)}</p>`).join('')}</div>
      <div class="det-cta" style="margin-top:28px"><button type="button" class="btn btn-dark btn-sm" data-action="form" data-form="newsletter">Get the Quarterly by email</button><button type="button" class="btn btn-line btn-sm" data-action="share-article" data-id="${a.id}">Share</button></div>`, { wide: true });
  }
  function pageModal(id) {
    const p = D.pages[id]; if (!p) return;
    openModal(`<div class="eyebrow">Meridian</div><h2 class="m-title" id="modalTitle">${esc(p.title)}</h2><div class="m-body">${p.body.map(x => `<p>${esc(x)}</p>`).join('')}</div>
      <div class="det-cta" style="margin-top:26px">${p.form ? `<button type="button" class="btn btn-dark btn-sm" data-action="form" data-form="${p.form}">Apply now</button>` : ''}<button type="button" class="btn btn-line btn-sm" data-action="form" data-form="contact">Contact us</button></div>`);
  }

  /* ---------------- share ---------------- */
  async function share(url, title) {
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* cancelled */ } }
    try { await navigator.clipboard.writeText(url); toast('Link copied to clipboard'); } catch { prompt('Copy this link:', url); }
  }

  /* ---------------- global actions ---------------- */
  document.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) { e.preventDefault(); closeModal(); closeDrawer(); return; }
    const sv = e.target.closest('[data-save]'); if (sv) { e.preventDefault(); e.stopPropagation(); toggleSave(sv.dataset.save); return; }
    const t = e.target.closest('[data-action]'); if (!t) return;
    const act = t.dataset.action, id = t.dataset.id;
    if (t.tagName === 'A' && (t.getAttribute('href') || '').startsWith('#')) e.preventDefault();
    closeMenu();
    switch (act) {
      case 'search': closeModal(); closeDrawer(); openSearch({ status: t.dataset.status, tag: t.dataset.tag, q: t.dataset.q, reset: t.hasAttribute('data-reset') || !!t.dataset.tag || !!t.dataset.status }); break;
      case 'listing': openListing(id, { scroll: true }); break;
      case 'sell': closeModal(); $('#sell').scrollIntoView({ behavior: 'smooth' }); setTimeout(() => $('#valAddress').focus({ preventScroll: true }), 600); break;
      case 'saved': openDrawer(); break;
      case 'account': closeDrawer(); API.session() ? accountModal() : authModal('in'); break;
      case 'form': closeDrawer(); openForm(t.dataset.form, id, { advisor: t.dataset.advisor }); break;
      case 'page': pageModal(t.dataset.page); break;
      case 'article': articleModal(id); break;
      case 'advisor': advisorModal(id); break;
      case 'brochure': brochure(byId(id)); break;
      case 'share': share(location.origin + location.pathname + '#listing/' + id, byId(id).address + ' — Meridian'); break;
      case 'share-article': share(location.origin + location.pathname + '#journal', D.articles.find(a => a.id === id).title); break;
      case 'similar': { const l = byId(id); openSearch({ reset: true, status: 'sale', q: l.region }); break; }
      case 'mapto': { const l = byId(id); openSearch({ reset: true, status: l.status, scroll: true }); setTimeout(() => { if (map) { map.setView([l.lat, l.lng], 13); markers[l.id] && markers[l.id].openPopup(); } }, 500); break; }
    }
  });
  document.addEventListener('keydown', e => {
    if (!lb.hidden) { if (e.key === 'Escape') closeLightbox(); if (e.key === 'ArrowRight') lb.querySelector('.next').click(); if (e.key === 'ArrowLeft') lb.querySelector('.prev').click(); return; }
    if (!modal.hidden) { if (e.key === 'Escape') closeModal(); else trap(e, box); return; }
    if (!drawer.hidden) { if (e.key === 'Escape') closeDrawer(); else trap(e, $('#drawerBox')); return; }
    const card = e.target.closest && e.target.closest('[data-action][tabindex="0"]');
    if (card && (e.key === 'Enter' || e.key === ' ') && !e.target.closest('button:not([data-action])')) { e.preventDefault(); card.click(); }
  });

  /* ---------------- header / mobile menu ---------------- */
  const burger = $('#burger'), mnav = $('#mnav');
  function closeMenu() { if (mnav.hidden) return; mnav.hidden = true; burger.setAttribute('aria-expanded', 'false'); }
  burger.addEventListener('click', () => { const open = mnav.hidden; mnav.hidden = !open; burger.setAttribute('aria-expanded', open); });
  addEventListener('resize', () => { if (innerWidth > 1024) closeMenu(); });
  // highlight the nav item for the section in view
  const navMap = { advisors: 'Advisors', journal: 'Journal', sell: 'Sell' };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      $$('.nav a').forEach(a => a.classList.toggle('on', a.textContent === navMap[en.target.id]));
    }), { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(navMap).forEach(id => io.observe($('#' + id)));
  }

  /* ---------------- valuation form (footer) ---------------- */
  $('#valForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#valAddress').value.trim(), note = $('#valNote');
    if (v.length < 6) { note.textContent = 'Please enter the full property address.'; note.classList.add('err'); $('#valAddress').focus(); return; }
    note.textContent = 'We never share your address. Ever.'; note.classList.remove('err');
    openForm('valuation', null, { address: v });
  });

  /* ---------------- routing ---------------- */
  function route() {
    const m = location.hash.match(/^#listing\/([\w-]+)/);
    if (m && byId(m[1])) openListing(m[1], { scroll: true, push: false });
  }
  addEventListener('hashchange', route);

  /* ---------------- boot ---------------- */
  async function boot() {
    $('#year').textContent = new Date().getFullYear();
    LISTINGS = await API.listings();
    renderDestinations(); renderFeatured(); renderAdvisors(); renderJournal();
    buildFilters(); bindSearch(); initMap(); syncControls(); renderResults();
    renderDetail(byId(S.selected)); refreshSaved(); refreshAccount();
    if (API.session() && window.MERIDIAN_CONFIG.apiBase) API.syncSaved().then(refreshSaved);
    route();
  }
  window.MeridianApp = { openSearch, openListing, openForm, byId, listings: () => LISTINGS, toast };
  boot();
})();
