/* Meridian home tour: click a pin or scroll through the hero.
   Going forward zooms the camera into the clicked spot and the next photo settles in;
   going back pulls out again. Houses come from the listings data (Skerry Point, Reine). */
(function () {
  const tour = document.getElementById('tour'); if (!tour) return;
  const App = window.MeridianApp;
  const scenes = [...tour.querySelectorAll('.mt-scene')];
  const stages = scenes.map(s => s.querySelector('.mt-stage'));
  const copy = document.getElementById('mtCopy'), panel = document.getElementById('mtPanel');
  const backBtn = document.getElementById('mtBack'), dotsEl = document.getElementById('mtDots'), hint = document.getElementById('mtHint');
  const N = scenes.length;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sel = { street: 'Skerry Point', house: '6' };
  const search = { status: 'sale', q: '', max: 30, beds: 0 };
  const house = n => App.byId('skerry-house-' + n);
  const money = n => '$' + n.toLocaleString('en-US');
  const shortM = n => '$' + (+(n / 1e6).toFixed(2)) + 'M';
  const ROOMS = [[3, 'Living room', 'Glass wall · wood stove'], [4, 'Dining & kitchen', 'Vaulted ceiling · 10 seats'], [5, 'The view', 'Fjord-facing, all-day light']];
  const top = (n, t) => `<div class="mt-top"><span>Step ${n} of 4</span><span>Meridian</span></div><div class="mt-title">${t}</div><div class="mt-step">0${n}</div>`;
  const rooms = cur => top(4, `Inside House ${sel.house}`) + `<ul class="mt-list">${ROOMS.map(([g, n, s]) =>
    `<li><button type="button" data-go="${g}" class="${g === cur ? 'on' : ''}"><div><b>${n}</b><span>${s}</span></div><em>→</em></button></li>`).join('')}</ul>
    <button type="button" class="mt-cta" data-action="form" data-form="showing" data-id="skerry-house-${sel.house}">Book a private viewing</button>`;
  const opt = (v, label, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${label}</option>`;

  const STEPS = [
    () => ({
      copy: ['Meridian · Reine, Lofoten', 'Drop your <em>pin</em>.', 'Eleven hundred advisors, forty-two markets, and a research desk that reads the street before the listing sheet does.'],
      panel: top(1, 'Choose your street') + `<div class="mt-tabs" role="tablist">${[['sale', 'Buy'], ['rent', 'Rent'], ['sold', 'Sold'], ['offmarket', 'Off-market']].map(([k, n]) => `<button type="button" data-tstatus="${k}" class="${search.status === k ? 'on' : ''}" aria-pressed="${search.status === k}">${n}</button>`).join('')}</div>
        <form id="mtSearch" onsubmit="return false">
        <label class="mt-field"><span>Location</span><input id="mtQ" value="${search.q.replace(/"/g, '&quot;')}" placeholder="City, neighborhood, ZIP or MLS#" autocomplete="off"></label>
        <div class="mt-row">
          <label class="mt-field"><span>Price ceiling</span><select id="mtMax" class="mt-sel">${opt(30, 'Any', search.max)}${opt(2, '$2M', search.max)}${opt(5, '$5M', search.max)}${opt(10, '$10M', search.max)}${opt(20, '$20M', search.max)}</select></label>
          <label class="mt-field"><span>Bedrooms</span><select id="mtBeds" class="mt-sel">${opt(0, 'Any', search.beds)}${opt(2, '2+ beds', search.beds)}${opt(3, '3+ beds', search.beds)}${opt(4, '4+ beds', search.beds)}${opt(5, '5+ beds', search.beds)}</select></label>
        </div>
        <ul class="mt-list" style="margin-top:12px"><li><button type="button" data-go="1" data-street="Skerry Point"><div><b>Skerry Point</b><span>New development · 3 released</span></div><em>from ${shortM(house(4).price)}</em></button></li>
        <li><button type="button" data-go="1" data-street="Bridge Row"><div><b>Bridge Row</b><span>Coming 2027 · register interest</span></div><em>tour →</em></button></li></ul>
        <button type="submit" class="mt-cta" id="mtGo">Search residences →</button></form>
        <div class="mt-foot">Or click a pin on the map to drop in</div>`
    }),
    () => ({
      copy: [`Street · ${sel.street}`, 'Walk the <em>street</em>.', 'Timber homes on the water’s edge, each with its own jetty and a granite peak behind.'],
      panel: top(2, 'Choose your home') + `<ul class="mt-list">${['4', '6', '7'].map(n => { const h = house(n);
        return `<li><button type="button" data-go="2" data-house="${n}"><div><b>House ${n}</b><span>${h.beds} bd · ${h.baths} ba · ${h.sqft.toLocaleString('en-US')} sq ft</span></div><em>${shortM(h.price)}</em></button></li>`; }).join('')}</ul>
        <div class="mt-foot">Click a number on a house to walk up to it</div>`
    }),
    () => {
      const h = house(sel.house);
      return {
        copy: [`${sel.street} · House ${sel.house}`, `House <em>${sel.house}</em>.`, 'Charred spruce cladding, triple glazing and a glacier for a front garden.'],
        panel: top(3, `House ${sel.house} · ${sel.street}`) + `<div class="mt-price"><b>${money(h.price)}</b><span class="mt-tag">Available</span></div>
          <div class="mt-specs"><div>Bedrooms<b>${h.beds}</b></div><div>Bathrooms<b>${h.baths}</b></div><div>Living<b>${h.sqft.toLocaleString('en-US')} sq ft</b></div><div>Plot<b>${h.acres} ac</b></div></div>
          <button type="button" class="mt-cta" data-go="3">Step inside →</button>
          <button type="button" class="mt-cta mt-cta-ghost" data-action="listing" data-id="skerry-house-${sel.house}">Full listing &amp; floor details</button>`
      };
    },
    () => ({ copy: [`House ${sel.house} · Ground floor`, 'Make it <em>home</em>.', 'A full-height glass wall, oak floors and a wood stove for the long evenings.'], panel: rooms(3) }),
    () => ({ copy: [`House ${sel.house} · Dining`, 'Gather <em>here</em>.', 'Vaulted ceiling, a table for ten and morning light from three sides.'], panel: rooms(4) }),
    () => ({ copy: [`House ${sel.house} · The view`, 'Wake up to <em>this</em>.', 'The fjord, the ridge line and nothing else. Book a viewing to see it in person.'], panel: rooms(5) }),
  ];

  dotsEl.innerHTML = STEPS.map((_, i) => `<button type="button" data-go="${i}" aria-label="Tour step ${i + 1}"></button>`).join('');
  let cur = 0, busy = false, lockScroll = 0;

  function render(n, instant) {
    const s = STEPS[n]();
    const put = () => {
      copy.innerHTML = `<div class="mt-eyebrow">${s.copy[0]}</div><h1>${s.copy[1]}</h1><p>${s.copy[2]}</p>`;
      panel.innerHTML = s.panel; copy.classList.remove('fade'); panel.classList.remove('fade');
      bindPanel();
    };
    if (instant) return put();
    copy.classList.add('fade'); panel.classList.add('fade'); setTimeout(put, 350);
  }
  function bindPanel() {
    const f = document.getElementById('mtSearch'); if (!f) return;
    const q = document.getElementById('mtQ'), mx = document.getElementById('mtMax'), bd = document.getElementById('mtBeds');
    q.oninput = () => search.q = q.value; mx.onchange = () => search.max = +mx.value; bd.onchange = () => search.beds = +bd.value;
    f.onsubmit = e => { e.preventDefault(); App.openSearch({ reset: true, status: search.status, q: search.q.trim(), max: search.max, beds: search.beds }); };
  }
  function chrome(n) {
    backBtn.hidden = n === 0; hint.style.display = n === 0 ? '' : 'none';
    [...dotsEl.children].forEach((d, i) => { d.classList.toggle('on', i === n); d.setAttribute('aria-current', i === n ? 'step' : 'false'); });
  }
  function originFor(fromIdx, el) {
    const pin = el && el.closest('.mt-scene') === scenes[fromIdx] ? el : scenes[fromIdx].querySelector('[data-go]');
    return pin ? `${pin.style.left} ${pin.style.top}` : '50% 50%';
  }
  function go(n, el) {
    n = Math.max(0, Math.min(N - 1, n));
    if (n === cur || busy) return;
    const a = stages[cur], b = stages[n], fwd = n > cur, from = cur;
    busy = true; cur = n; render(n); chrome(n);
    scenes[n].classList.add('on');
    const D = reduce ? 1 : 1300, E = 'cubic-bezier(.65,0,.25,1)';
    if (fwd) {
      a.style.transformOrigin = originFor(from, el); b.style.transformOrigin = '50% 50%';
      a.animate([{ transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }, { transform: 'scale(2.6)', opacity: 0, filter: 'blur(8px)' }], { duration: D, easing: E, fill: 'forwards' });
      b.animate([{ transform: 'scale(1.35)', opacity: 0, filter: 'blur(6px)' }, { transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }], { duration: D, delay: reduce ? 0 : 200, easing: E, fill: 'backwards' });
    } else {
      a.style.transformOrigin = '50% 50%'; b.style.transformOrigin = originFor(n, null);
      a.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.82)', opacity: 0 }], { duration: D, easing: E, fill: 'forwards' });
      b.animate([{ transform: 'scale(2.4)', opacity: 0, filter: 'blur(8px)' }, { transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }], { duration: D, easing: E, fill: 'backwards' });
    }
    setTimeout(() => {
      scenes[from].classList.remove('on');
      a.getAnimations().forEach(x => x.cancel()); b.getAnimations().forEach(x => x.cancel());
      busy = false; if (!lockScroll) syncFromScroll();
    }, D + (fwd && !reduce ? 220 : 20));
  }

  const sticky = tour.querySelector('.mt-sticky');
  const stepPx = () => (tour.offsetHeight - sticky.offsetHeight) / (N - 1);
  const hdr = () => document.querySelector('.hdr').offsetHeight;
  const tourTop = () => tour.getBoundingClientRect().top + scrollY - hdr();
  function scrollToStep(n) {
    lockScroll++; scrollTo({ top: tourTop() + n * stepPx() + 1, behavior: 'instant' });
    setTimeout(() => lockScroll--, 1700);
  }
  function syncFromScroll() {
    const p = (scrollY - tourTop()) / stepPx();
    if (p < -0.5 || p > N - 0.5) return;
    const n = Math.max(0, Math.min(N - 1, Math.round(p)));
    if (n !== cur) go(n);
  }
  addEventListener('scroll', () => { if (!lockScroll && !busy) syncFromScroll(); }, { passive: true });

  tour.addEventListener('click', e => {
    const st = e.target.closest('[data-tstatus]');
    if (st) { search.status = st.dataset.tstatus; panel.querySelectorAll('[data-tstatus]').forEach(b => { b.classList.toggle('on', b === st); b.setAttribute('aria-pressed', b === st); }); return; }
    const t = e.target.closest('[data-go]');
    if (!t || busy) return;
    if (t.dataset.street) sel.street = t.dataset.street;
    if (t.dataset.house) sel.house = t.dataset.house;
    const n = +t.dataset.go; go(n, t); scrollToStep(n);
  });
  backBtn.addEventListener('click', () => { if (busy) return; const n = cur >= 3 ? 2 : cur - 1; go(n); scrollToStep(n); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || cur === 0) return;
    if ((window.HomeTour && HomeTour.isOpen()) || !document.getElementById('modal').hidden || !document.getElementById('lightbox').hidden || !document.getElementById('drawer').hidden) return;
    const r = tour.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) backBtn.click();
  });

  render(0, true); chrome(0);
})();
