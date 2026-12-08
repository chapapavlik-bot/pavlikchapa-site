(function () {
  'use strict';

  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var nf = function (dec) {
    return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  };

  /* ── появление блоков ───────────────────────── */
  var sel = '.hero__text, .hero__media, .stat, .case__head, .case__banner, .panel, .res, .metric, .chan, .gal__row, .org, .bars, .step, .chips li, .clist li, .verdict';
  var items = [].slice.call(document.querySelectorAll(sel));
  items.forEach(function (el) { el.classList.add('reveal'); });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ── счётчики цифр: один раз, финал = текст из HTML ── */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var original = el.textContent;
    if (isNaN(target) || motion.matches) { return; }
    var dur = 900, t0 = null, fmt = nf(dec), done = false;
    function finish() { done = true; el.textContent = original; }
    setTimeout(finish, dur + 400);
    function step(ts) {
      if (done) { return; }
      if (t0 === null) { t0 = ts; }
      var p = Math.min((ts - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt.format(target * eased);
      if (p < 1) { requestAnimationFrame(step); } else { finish(); }
    }
    requestAnimationFrame(step);
  }

  var nums = [].slice.call(document.querySelectorAll('.stat [data-count], .res [data-count]'));
  if ('IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { countUp(e.target); io2.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    nums.forEach(function (el) { io2.observe(el); });
  }

  /* ── вкладки площадок ───────────────────────── */
  [].slice.call(document.querySelectorAll('[data-tabs]')).forEach(function (box) {
    var tabs = [].slice.call(box.querySelectorAll('[role="tab"]'));
    var panels = [].slice.call(box.querySelectorAll('[role="tabpanel"]'));

    function show(i, moveFocus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p, k) {
        var on = k === i;
        p.classList.toggle('is-active', on);
        if (on) { p.removeAttribute('hidden'); } else { p.setAttribute('hidden', ''); }
      });
      if (moveFocus) { tabs[i].focus(); }
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(i, false); });
      t.addEventListener('keydown', function (ev) {
        var k = ev.key, n = tabs.length, next = null;
        if (k === 'ArrowRight') { next = (i + 1) % n; }
        else if (k === 'ArrowLeft') { next = (i - 1 + n) % n; }
        else if (k === 'Home') { next = 0; }
        else if (k === 'End') { next = n - 1; }
        if (next !== null) { ev.preventDefault(); show(next, true); }
      });
    });
    show(0, false);
    box.classList.add('is-ready');
  });

  /* ── кнопка «наверх» ────────────────────────── */
  var toTop = document.getElementById('toTop');
  if (toTop) {
    var onScroll = function () { toTop.hidden = window.pageYOffset < window.innerHeight; };
    window.addEventListener('scroll', onScroll, { passive: true });
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: motion.matches ? 'auto' : 'smooth' });
    });
    onScroll();
  }

  /* ── реплика у фото гаснет при прокрутке ────── */
  var fx = document.getElementById('heroFx');
  if (fx) {
    var fade = function () {
      var box = fx.parentNode.getBoundingClientRect();
      /* точка, от которой начинаем гасить: на компьютере фото сразу сверху, на телефоне — ниже кнопок */
      var start = Math.min(box.top + window.pageYOffset, 130);
      var o = Math.max(0, Math.min(1, 1 - (start - box.top) / 220));
      fx.style.opacity = o;
      fx.classList.toggle('is-gone', o === 0);
    };
    window.addEventListener('scroll', fade, { passive: true });
    window.addEventListener('resize', fade);
    fade();
  }

  /* ── лайтбокс ───────────────────────────────── */
  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var lbCount = document.getElementById('lbCount');
  var btnX = document.getElementById('lbX');
  var btnP = document.getElementById('lbPrev');
  var btnN = document.getElementById('lbNext');
  var group = [], idx = 0, lastFocus = null;

  function scopeOf(link) {
    var panel = link.closest('.plat, .tabpanel');
    if (panel) { return panel; }
    return link.closest('.gal') || link.closest('.case') || document;
  }

  function visible(el) {
    return el.offsetParent !== null;
  }

  function render() {
    var link = group[idx];
    var img = link.querySelector('img');
    lbImg.src = link.getAttribute('href');
    lbImg.alt = img ? img.alt : '';
    var cap = link.closest('.shot').querySelector('figcaption');
    lbCap.textContent = (img && img.alt ? img.alt + ' — ' : '') + (cap ? cap.textContent : '');
    lbCount.textContent = (idx + 1) + ' / ' + group.length;
    var many = group.length > 1;
    btnP.hidden = btnN.hidden = !many;
  }

  function open(link) {
    group = [].slice.call(scopeOf(link).querySelectorAll('.shot__link')).filter(visible);
    idx = group.indexOf(link);
    if (idx < 0) { group = [link]; idx = 0; }
    lastFocus = document.activeElement;
    lb.hidden = false;
    document.body.classList.add('lb-open');
    render();
    btnX.focus();
  }

  function close() {
    lb.hidden = true;
    lbImg.removeAttribute('src');
    document.body.classList.remove('lb-open');
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
  }

  function move(dir) {
    if (group.length < 2) { return; }
    idx = (idx + dir + group.length) % group.length;
    render();
  }

  document.addEventListener('click', function (ev) {
    var link = ev.target.closest ? ev.target.closest('.shot__link') : null;
    if (!link) { return; }
    ev.preventDefault();
    open(link);
  });

  btnX.addEventListener('click', close);
  btnP.addEventListener('click', function () { move(-1); });
  btnN.addEventListener('click', function () { move(1); });

  lb.addEventListener('click', function (ev) {
    if (ev.target === lb) { close(); }
  });

  document.addEventListener('keydown', function (ev) {
    if (lb.hidden) { return; }
    if (ev.key === 'Escape') { ev.preventDefault(); close(); return; }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); move(1); return; }
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); move(-1); return; }
    if (ev.key === 'Tab') {
      var f = [btnX, btnP, btnN].filter(function (b) { return !b.hidden; });
      var i = f.indexOf(document.activeElement);
      ev.preventDefault();
      var n = ev.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
      f[n].focus();
    }
  });
})();
