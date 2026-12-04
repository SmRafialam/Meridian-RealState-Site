/* Meridian 3D motion tour — available on every listing.
   Each listing carries a `tour`: an ordered list of stops ({ img, name, note, x, y }).
   The camera drifts and tilts with the pointer (parallax depth), and moving on zooms
   into the hotspot you picked before the next room settles in — the same motion as the
   hero tour. Open with HomeTour.open(id) or any element with data-action="tour" data-id. */
(function () {
  'use strict';
  const App = () => window.MeridianApp;
  const D = window.MERIDIAN_DATA;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = n => String(n).padStart(2, '0');

  const root = document.createElement('div');
  root.className = 'ht'; root.id = 'ht'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Home tour');
  root.innerHTML = `
    <div class="ht-view"></div>
    <div class="ht-shade"></div>
    <header class="ht-top">
      <div class="ht-id"><span class="ht-kicker">3D motion tour</span><b class="ht-addr"></b><span class="ht-price"></span></div>
      <div class="ht-tools">
        <button type="button" class="ht-play" aria-pressed="false" title="Play the tour automatically">▶ Autoplay</button>
        <button type="button" class="ht-x" aria-label="Close tour">×</button>
      </div>
    </header>
    <div class="ht-caption" aria-live="polite"><span class="ht-step"></span><h2 class="ht-room"></h2><p class="ht-note"></p></div>
    <aside class="ht-panel">
      <div class="ht-ptitle">Rooms on this tour</div>
      <ol class="ht-list"></ol>
      <button type="button" class="ht-cta ht-book"></button>
      <button type="button" class="ht-cta ht-ghost ht-full">Full listing &amp; details</button>
    </aside>
    <div class="ht-nav">
      <button type="button" class="ht-prev" aria-label="Previous room">←</button>
      <div class="ht-bar"><i></i></div>
      <button type="button" class="ht-next" aria-label="Next room">→</button>
    </div>
    <div class="ht-hint">Move your cursor to look around · scroll, ← → or click a glowing hotspot to walk on</div>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);
  const view = $('.ht-view');

  let L = null, stops = [], cur = 0, busy = false, scenes = [], timer = null, lastFocus = null, wheelAt = 0;

  function ctaFor(l) {
    return { sale: ['showing', 'Book a private viewing'], rent: ['rental', 'Apply to rent'], offmarket: ['access', 'Request access'], sold: ['similar', 'See similar homes'] }[l.status];
  }

  function sceneHTML(s, j) {
    const last = j === stops.length - 1, next = stops[j + 1];
    const spot = last
      ? `<button type="button" class="ht-spot end" style="left:${s.x}%;top:${s.y}%" data-book><span class="ring"></span><em>${esc(ctaFor(L)[1])}</em></button>`
      : `<button type="button" class="ht-spot" style="left:${s.x}%;top:${s.y}%" data-go="${j + 1}"><span class="ring"></span><em>${esc(next.name)} →</em></button>`;
    return `<div class="ht-scene" data-i="${j}"><div class="ht-stage"><img src="${D.U(s.img, 1800)}" alt="${esc(s.name)}" draggable="false">${spot}</div></div>`;
  }

  function open(id, start = 0) {
    const l = App().byId(id); if (!l || !l.tour || !l.tour.length) return;
    L = l; stops = l.tour; cur = Math.max(0, Math.min(stops.length - 1, start)); busy = false; stop();
    lastFocus = document.activeElement;
    view.innerHTML = stops.map(sceneHTML).join('');
    scenes = [...view.querySelectorAll('.ht-scene')];
    scenes[cur].classList.add('on');
    $('.ht-addr').textContent = l.address + ' · ' + l.city;
    $('.ht-price').textContent = l.status === 'offmarket' ? 'Price on request' : '$' + l.price.toLocaleString('en-US') + (l.status === 'rent' ? ' / mo' : '');
    $('.ht-book').textContent = ctaFor(l)[1];
    $('.ht-list').innerHTML = stops.map((s, j) => `<li><button type="button" data-go="${j}"><span>${pad(j + 1)}</span><b>${esc(s.name)}</b></button></li>`).join('');
    chrome();
    root.hidden = false; document.documentElement.classList.add('ht-lock');
    requestAnimationFrame(() => root.classList.add('in'));
    $('.ht-x').focus({ preventScroll: true });
    if (location.hash !== '#tour/' + id) history.replaceState(null, '', '#tour/' + id);
    if (window.MeridianAPI) MeridianAPI.track('tour', id);
  }
  function close() {
    if (root.hidden) return;
    stop(); root.classList.remove('in'); root.hidden = true; document.documentElement.classList.remove('ht-lock');
    view.innerHTML = ''; scenes = [];
    if (L && location.hash.startsWith('#tour/')) history.replaceState(null, '', '#listing/' + L.id);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function chrome() {
    const s = stops[cur];
    $('.ht-step').textContent = `${pad(cur + 1)} / ${pad(stops.length)}`;
    $('.ht-room').textContent = s.name; $('.ht-note').textContent = s.note;
    $('.ht-bar i').style.width = ((cur + 1) / stops.length * 100) + '%';
    $('.ht-prev').disabled = cur === 0; $('.ht-next').disabled = cur === stops.length - 1;
    root.querySelectorAll('.ht-list button').forEach((b, j) => { b.classList.toggle('on', j === cur); b.setAttribute('aria-current', j === cur ? 'step' : 'false'); });
    const cap = $('.ht-caption'); cap.classList.remove('show'); void cap.offsetWidth; cap.classList.add('show');
  }

  function go(n, fromSpot) {
    n = Math.max(0, Math.min(stops.length - 1, n));
    if (n === cur || busy) return;
    const a = scenes[cur], b = scenes[n], fwd = n > cur;
    busy = true; cur = n; chrome();
    b.classList.add('on');
    const D_ = reduce ? 1 : 1250, E = 'cubic-bezier(.65,0,.25,1)';
    const sp = fromSpot || a.querySelector('.ht-spot');
    const origin = sp ? `${sp.style.left} ${sp.style.top}` : '50% 50%';
    if (fwd) {
      a.style.transformOrigin = origin; b.style.transformOrigin = '50% 50%';
      a.animate([{ transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }, { transform: 'scale(2.7)', opacity: 0, filter: 'blur(10px)' }], { duration: D_, easing: E, fill: 'forwards' });
      b.animate([{ transform: 'scale(1.4)', opacity: 0, filter: 'blur(8px)' }, { transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }], { duration: D_, delay: reduce ? 0 : 180, easing: E, fill: 'backwards' });
    } else {
      const bs = b.querySelector('.ht-spot');
      a.style.transformOrigin = '50% 50%'; b.style.transformOrigin = bs ? `${bs.style.left} ${bs.style.top}` : '50% 50%';
      a.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.8)', opacity: 0 }], { duration: D_, easing: E, fill: 'forwards' });
      b.animate([{ transform: 'scale(2.5)', opacity: 0, filter: 'blur(10px)' }, { transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }], { duration: D_, easing: E, fill: 'backwards' });
    }
    setTimeout(() => {
      a.classList.remove('on'); a.getAnimations().forEach(x => x.cancel()); b.getAnimations().forEach(x => x.cancel());
      busy = false;
    }, D_ + (fwd && !reduce ? 200 : 20));
  }

  function book() {
    const l = L, [form] = ctaFor(l); close();
    if (form === 'similar') App().openSearch({ reset: true, status: 'sale', q: l.region, scroll: true });
    else App().openForm(form, l.id);
  }

  /* autoplay */
  function stop() { clearInterval(timer); timer = null; const p = $('.ht-play'); if (p) { p.setAttribute('aria-pressed', 'false'); p.textContent = '▶ Autoplay'; } }
  function play() {
    if (cur === stops.length - 1) go(0);
    timer = setInterval(() => { if (cur >= stops.length - 1) return stop(); go(cur + 1); }, 4600);
    $('.ht-play').setAttribute('aria-pressed', 'true'); $('.ht-play').textContent = '❚❚ Pause';
  }

  /* pointer parallax: the "3D" look — the photo tilts and slides against the cursor */
  let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0;
  function loop() {
    cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
    root.style.setProperty('--rx', (cx * 5).toFixed(3) + 'deg'); root.style.setProperty('--ry', (-cy * 4).toFixed(3) + 'deg');
    root.style.setProperty('--px', (-cx * 2.2).toFixed(3) + '%'); root.style.setProperty('--py', (-cy * 2.2).toFixed(3) + '%');
    raf = !root.hidden && (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) ? requestAnimationFrame(loop) : 0;
  }
  root.addEventListener('pointermove', e => {
    if (reduce || e.pointerType === 'touch') return;
    tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5;
    if (!raf) raf = requestAnimationFrame(loop);
  });

  /* input */
  root.addEventListener('click', e => {
    if (e.target.closest('.ht-x')) return close();
    if (e.target.closest('.ht-play')) return timer ? stop() : play();
    if (e.target.closest('.ht-prev')) { stop(); return go(cur - 1); }
    if (e.target.closest('.ht-next')) { stop(); return go(cur + 1); }
    if (e.target.closest('[data-book]') || e.target.closest('.ht-book')) return book();
    if (e.target.closest('.ht-full')) { const id = L.id; close(); return App().openListing(id, { scroll: true }); }
    const g = e.target.closest('[data-go]'); if (g) { stop(); go(+g.dataset.go, g.classList.contains('ht-spot') ? g : null); }
  });
  root.addEventListener('wheel', e => {
    e.preventDefault();
    if (Math.abs(e.deltaY) < 12 || busy || Date.now() - wheelAt < 900) return;
    wheelAt = Date.now(); stop(); go(cur + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });
  let t0 = null;
  root.addEventListener('touchstart', e => { t0 = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  root.addEventListener('touchend', e => {
    if (!t0) return; const dx = e.changedTouches[0].clientX - t0[0], dy = e.changedTouches[0].clientY - t0[1]; t0 = null;
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy; if (Math.abs(d) < 45) return;
    stop(); go(cur + (d < 0 ? 1 : -1));
  }, { passive: true });
  addEventListener('keydown', e => {
    if (root.hidden) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); stop(); go(cur + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); stop(); go(cur - 1); }
    else if (e.key === 'Home') { stop(); go(0); } else if (e.key === 'End') { stop(); go(stops.length - 1); }
    else if (e.key === 'Tab') { // keep focus inside the tour
      const f = [...root.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent !== null);
      if (!f.length) return; const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }, true);

  /* entry points: any [data-action="tour"], and #tour/<id> links */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-action="tour"]'); if (!t) return;
    e.preventDefault(); e.stopPropagation(); open(t.dataset.id, +(t.dataset.start || 0));
  }, true);
  function route() { const m = location.hash.match(/^#tour\/([\w-]+)/); if (m && root.hidden) open(m[1]); }
  addEventListener('hashchange', route);
  if (App()) route(); else addEventListener('load', route);

  window.HomeTour = { open, close, isOpen: () => !root.hidden };
})();
