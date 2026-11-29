/* Scentino shop: the cart (kept in this browser), the finder, the catalog filters, the perfume page's order card
   and the checkout's hidden fields. Data: window.SCENTINO from perfumes.js. No framework. */
(() => {
  const KEY = 'scentino-cart';
  const VOL = { p30: '30 ml', p50: '50 ml', oil: 'ulei 6 ml' };
  const base = document.querySelector('link[href$="assets/shop.css"]').getAttribute('href').replace('assets/shop.css', '');
  const lei = n => n.toLocaleString('ro-RO').replace(/ /g, ' ') + ' lei';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DATA = window.SCENTINO || [];
  const BY = Object.fromEntries(DATA.map(p => [p.s, p]));

  /* ---------------------------------------------------------------- cart */
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const write = items => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {} render(); };
  const priceOf = i => { const p = BY[i.slug]; return p ? p[i.vol] || 0 : 0; };
  const titleOf = p => p.n || p.o;
  const count = items => items.reduce((s, i) => s + i.qty, 0);
  const total = items => items.reduce((s, i) => s + priceOf(i) * i.qty, 0);
  const orderText = items => items.map((i, n) => {
    const p = BY[i.slug]; if (!p) return '';
    return `${n + 1}. ${titleOf(p)}${p.c ? ` (cod ${p.c})` : ''} — inspirat de ${p.b} ${p.o} · ${VOL[i.vol]} × ${i.qty} · ${lei(priceOf(i) * i.qty)}${i.order ? ' · la comandă' : ''}`;
  }).filter(Boolean).join('\n') + (items.length ? `\nTotal: ${lei(total(items))}` : '');

  function render() {
    const items = read();
    document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = count(items); el.classList.toggle('has-items', count(items) > 0); });
    const list = document.querySelector('[data-cart-list]');
    if (list) {
      if (!items.length) {
        list.innerHTML = `<p class="cart__empty">Coșul e gol. <a class="link" href="${base}colectie.html">Alege din colecție</a></p>`;
      } else {
        list.innerHTML = items.map((i, n) => {
          const p = BY[i.slug]; if (!p) return '';
          return `<div class="cart__item">
            <img src="${base}img/orig/${p.i}.jpg" alt="" width="72" height="90">
            <div><h3><a href="${base}parfum/${p.s}.html">${esc(titleOf(p))}</a></h3><p>${VOL[i.vol]} · inspirat de ${esc(p.b)} ${esc(p.o)}${p.c ? ' · cod ' + esc(p.c) : ''}${i.order ? ' · la comandă' : ''}</p></div>
            <div class="cart__side"><span>${lei(priceOf(i) * i.qty)}</span>
              <div class="qty"><button type="button" data-cart-qty="${n}" data-d="-1" aria-label="Mai puține ${esc(titleOf(p))}">−</button><output>${i.qty}</output><button type="button" data-cart-qty="${n}" data-d="1" aria-label="Mai multe ${esc(titleOf(p))}">+</button></div>
              <button class="cart__remove" type="button" data-cart-remove="${n}">Scoate</button></div>
          </div>`;
        }).join('') + `<div class="cart__total"><span>Total</span><span>${lei(total(items))}</span></div>`;
      }
    }
    const t = document.querySelector('[data-cart-text]'); if (t) { t.value = orderText(items); t.defaultValue = t.value; }
    const tt = document.querySelector('[data-cart-total]'); if (tt) { tt.value = items.length ? lei(total(items)) : ''; tt.defaultValue = tt.value; }
  }

  document.addEventListener('click', e => {
    const q = e.target.closest('[data-cart-qty]');
    if (q) { const items = read(); const i = items[+q.dataset.cartQty]; if (i) { i.qty = Math.max(1, i.qty + +q.dataset.d); write(items); } return; }
    const r = e.target.closest('[data-cart-remove]');
    if (r) { const items = read(); items.splice(+r.dataset.cartRemove, 1); write(items); }
  });

  /* checkout: an empty cart is not sent; a sent order empties the cart */
  const form = document.querySelector('.cart__form');
  if (form) {
    form.addEventListener('submit', e => {
      if (!read().length) {
        e.preventDefault(); e.stopImmediatePropagation();
        const st = form.querySelector('[data-form-status]'); if (st) st.textContent = 'Coșul e gol: alege întâi o aromă din colecție.';
      }
    }, true);
    const st = form.querySelector('[data-form-status]');
    if (st) new MutationObserver(() => { if (st.textContent === form.dataset.sent) { try { localStorage.removeItem(KEY); } catch {} render(); } })
      .observe(st, { childList: true, characterData: true, subtree: true });
  }

  /* ---------------------------------------------------------------- perfume page: order card */
  document.querySelectorAll('[data-add-to-cart]').forEach(card => {
    const info = JSON.parse(card.dataset.addToCart);
    let qty = 1;
    const out = card.querySelector('[data-qty-out]');
    const note = card.querySelector('[data-order-note]');
    card.querySelectorAll('[data-qty]').forEach(b => b.addEventListener('click', () => { qty = Math.max(1, qty + +b.dataset.qty); out.textContent = qty; }));
    card.addEventListener('submit', e => {
      e.preventDefault();
      const v = card.querySelector('input[name="vol"]:checked'); if (!v) return;
      const items = read();
      const order = v.dataset.stock === 'La comandă';
      const same = items.find(i => i.slug === info.slug && i.vol === v.value);
      if (same) same.qty += qty; else items.push({ slug: info.slug, vol: v.value, qty, order });
      write(items);
      note.innerHTML = `Am pus în coș ${qty} × ${VOL[v.value]}. <a href="${base}comanda.html">Vezi coșul</a>`;
    });
  });

  /* ---------------------------------------------------------------- matching: finder and catalog */
  const want = form => {
    const fd = new FormData(form);
    return { sex: fd.get('sex') || '', season: fd.get('season') || '', fam: fd.getAll('family'), q: (fd.get('q') || '').toString().trim().toLowerCase() };
  };
  const fits = (p, w) => (!w.sex || p.x === w.sex || (p.x === 'unisex' && w.sex !== 'unisex'))
    && (!w.season || p.z.includes(w.season)) && w.fam.every(f => p.f.includes(f));

  const finder = document.querySelector('[data-finder]');
  if (finder && DATA.length) {
    const f = finder.querySelector('form');
    const out = finder.querySelector('.finder__rows');
    const tileHTML = p => `<li><a class="finder__row" href="${base}parfum/${p.s}.html"><img src="${base}img/orig/${p.i}.jpg" alt="Flaconul original ${esc(p.b)} ${esc(p.o)}" width="60" height="80" data-source="reference" data-subject="the original perfume this scent is inspired by"><span class="finder__name"><span class="rows__name">${esc(titleOf(p))}</span><span class="finder__insp">Inspirat de ${esc(p.b)} ${esc(p.o)}${p.st ? ' · ' + p.st : ''}</span></span><span class="rows__value">de la ${Math.min(p.p30, p.p50)} lei</span></a></li>`;
    const run = () => {
      const w = want(f);
      const score = p => (p.st === 'În stoc' ? 2 : 0) + (p.x === w.sex ? 1 : 0) + w.fam.length;
      const hits = DATA.filter(p => fits(p, w)).sort((a, b) => score(b) - score(a) || titleOf(a).localeCompare(titleOf(b)));
      out.innerHTML = hits.length ? hits.slice(0, 6).map(tileHTML).join('')
        : `<li class="catalog__empty">Nicio aromă nu are toate notele alese. Scoate una dintre ele.</li>`;
    };
    f.addEventListener('change', run);
  }

  const cat = document.querySelector('[data-catalog]');
  if (cat) {
    const f = document.querySelector('[data-catalog-filters]');
    const tiles = [...cat.querySelectorAll('.perfume')];
    const cnt = document.querySelector('[data-catalog-count]');
    const empty = document.querySelector('[data-catalog-empty]');
    const run = () => {
      const w = want(f);
      let n = 0;
      tiles.forEach(t => {
        const p = { x: t.dataset.sex, z: t.dataset.season.split(' '), f: t.dataset.family.split(' ').filter(Boolean) };
        const ok = fits(p, w) && (!w.q || t.dataset.search.includes(w.q));
        t.hidden = !ok; if (ok) n++;
      });
      cnt.textContent = n === 1 ? '1 aromă' : `${n} arome`;
      empty.hidden = n > 0;
    };
    f.addEventListener('input', run);
    f.addEventListener('submit', e => e.preventDefault());
    // links from the nav: #pentru-ea, #pentru-el, #unisex, #vara, #iarna
    const preset = () => {
      const h = location.hash.slice(1);
      const map = { 'pentru-ea': ['sex', 'ea'], 'pentru-el': ['sex', 'el'], unisex: ['sex', 'unisex'], vara: ['season', 'vara'], iarna: ['season', 'iarna'] };
      if (map[h]) { const el = f.querySelector(`input[name="${map[h][0]}"][value="${map[h][1]}"]`); if (el) el.checked = true; }
      run();
    };
    window.addEventListener('hashchange', preset);
    preset();
  }

  window.addEventListener('storage', e => { if (e.key === KEY) render(); });
  render();
})();

/* ===== v2: 3D loader, viewer tabs, reveals, parallax ===== */
(function () {
  var me = document.currentScript && document.currentScript.src || '';
  var base = me.replace(/assets\/shop\.js.*$/, '');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function load3d() { if (load3d.p) return load3d.p; return (load3d.p = import(base + 'assets/bottle3d.js')); }
  var start = function () {
    if (document.querySelector('[data-bottle3d]:not([data-lazy])')) load3d();
    // viewer tabs on the perfume page
    document.querySelectorAll('[data-viewer]').forEach(function (v) {
      var tabs = v.querySelectorAll('[data-view]');
      tabs.forEach(function (t) {
        t.addEventListener('click', function () {
          tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t ? 'true' : 'false'); });
          v.querySelectorAll('[data-pane]').forEach(function (p) { p.classList.toggle('is-on', p.dataset.pane === t.dataset.view); });
          if (t.dataset.view === '3d') load3d();
        });
      });
      var img = v.querySelector('[data-tilt]');
      if (img && !reduce && matchMedia('(hover: hover)').matches) {
        var pane = img.parentElement;
        pane.addEventListener('pointermove', function (e) { var r = pane.getBoundingClientRect(); img.style.setProperty('--tx', ((e.clientX - r.left) / r.width - .5) * -14 + 'px'); img.style.setProperty('--ty', ((e.clientY - r.top) / r.height - .5) * -14 + 'px'); });
        pane.addEventListener('pointerleave', function () { img.style.setProperty('--tx', '0px'); img.style.setProperty('--ty', '0px'); });
      }
    });
    // reveal on scroll, staggered inside each group
    if (!reduce && 'IntersectionObserver' in window) {
      var sel = 'main .section-head, main .grid > .tile, main .steps > li, main .faq__item, main .cum__pic, main .finder__form fieldset, main .catalog .tile, main .close__media, main .perfume__text > *, main .viewer';
      var els = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) { return !el.closest('.hero'); });
      var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
      els.forEach(function (el) {
        var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.setProperty('--i', Math.min(sib, 6)); el.classList.add('rv'); io.observe(el);
      });
    }
    // floating ingredients: drift with scroll and with the pointer
    var floats = document.querySelectorAll('[data-depth]');
    if (floats.length && !reduce) {
      var stage = floats[0].closest('.hero__stage');
      var tick = false;
      var onScroll = function () { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; var y = window.scrollY; floats.forEach(function (f) { f.style.setProperty('--py', (-y * f.dataset.depth * .45) + 'px'); }); }); };
      addEventListener('scroll', onScroll, { passive: true }); onScroll();
      if (stage && matchMedia('(hover: hover)').matches) {
        stage.addEventListener('pointermove', function (e) { var r = stage.getBoundingClientRect(); var dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5; floats.forEach(function (f) { f.style.setProperty('--mx', dx * -40 * f.dataset.depth + 'px'); f.style.setProperty('--my', dy * -30 * f.dataset.depth + 'px'); }); });
      }
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
