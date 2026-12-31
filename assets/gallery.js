(function () {
  'use strict';
  var root = document.documentElement;
  var T = window.ELEPHANT_TEMPLATES || [];
  var CATS = window.ELEPHANT_CATS || {};
  if (!T.length) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var UI = {
    ru: {
      open: 'Открыть концепт ', status_all: 'Показано {n} из {total}', status_cat: '{cat}: показано {n} из {total}',
      concept_alt: 'Концепт: ', of: 'из', pos: 'Шаблон {i} из {n}',
      val_before: 'видно «до»', val_after: 'видно «после»'
    },
    uk: {
      open: 'Відкрити концепт ', status_all: 'Показано {n} із {total}', status_cat: '{cat}: показано {n} із {total}',
      concept_alt: 'Концепт: ', of: 'з', pos: 'Шаблон {i} з {n}',
      val_before: 'видно «до»', val_after: 'видно «після»'
    },
    en: {
      open: 'Open concept ', status_all: 'Showing {n} of {total}', status_cat: '{cat}: showing {n} of {total}',
      concept_alt: 'Concept: ', of: 'of', pos: 'Template {i} of {n}',
      val_before: 'showing before', val_after: 'showing after'
    }
  };
  function lang() { var l = root.getAttribute('lang'); return l === 'uk' || l === 'en' ? l : 'ru'; }
  function ui(k) { return UI[lang()][k]; }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  function catName(c) { var d = CATS[lang()] || CATS.ru || {}; return d[c] || c; }

  /* ================= gallery ================= */
  var grid = document.getElementById('gallery-grid');
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.tpl'));
  var filters = Array.prototype.slice.call(document.querySelectorAll('.gf'));
  var moreBtn = document.getElementById('gallery-more');
  var moreCount = document.getElementById('gallery-more-count');
  var status = document.getElementById('gallery-status');
  var PAGE = 12;
  var current = 'all';
  var limits = { all: PAGE };
  var byId = {};
  T.forEach(function (t, i) { byId[t.id] = i; });

  function matching() {
    return cards.filter(function (c) { return current === 'all' || c.getAttribute('data-cat') === current; });
  }
  function applyFilter(animate) {
    var list = matching();
    var limit = limits[current] || PAGE;
    var shown = 0;
    cards.forEach(function (c) { c.hidden = true; c.classList.remove('tpl-in'); });
    list.forEach(function (c, i) {
      if (i < limit) {
        c.hidden = false; shown++;
        if (animate && !reduce) {
          c.style.setProperty('--d', Math.min(i % PAGE, 11) * 0.045 + 's');
          void c.offsetWidth;
          c.classList.add('tpl-in');
        }
      }
    });
    var rest = list.length - shown;
    moreBtn.hidden = rest <= 0;
    moreCount.textContent = '+' + Math.min(PAGE, Math.max(rest, 0));
    var s = current === 'all'
      ? fmt(ui('status_all'), { n: shown, total: list.length })
      : fmt(ui('status_cat'), { cat: catName(current), n: shown, total: list.length });
    status.textContent = s;
    filters.forEach(function (b) {
      var on = b.getAttribute('data-filter') === current;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  filters.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-filter');
      if (f === current) return;
      current = f;
      applyFilter(true);
    });
  });
  moreBtn.addEventListener('click', function () {
    var before = limits[current] || PAGE;
    limits[current] = before + PAGE;
    var list = matching();
    applyFilter(false);
    if (!reduce) {
      list.slice(before, before + PAGE).forEach(function (c, i) {
        c.style.setProperty('--d', i * 0.05 + 's');
        void c.offsetWidth;
        c.classList.add('tpl-in');
      });
    }
    var next = list[before];
    if (next) { var a = next.querySelector('a'); if (a) a.focus({ preventScroll: true }); }
    if (moreBtn.hidden) { var first = list[before]; if (first) { var l = first.querySelector('a'); if (l) l.focus({ preventScroll: true }); } }
  });

  function translateCards() {
    var L = lang();
    cards.forEach(function (c) {
      var t = T[byId[c.getAttribute('data-id')]];
      if (!t) return;
      var d = t[L];
      c.querySelector('[data-kind]').textContent = d.kind;
      c.querySelector('img').setAttribute('alt', ui('concept_alt') + t.name + ' — ' + d.kind);
      c.querySelector('a').setAttribute('aria-label', ui('open') + t.name);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cat-label]'), function (el) {
      el.textContent = catName(el.getAttribute('data-cat-label'));
    });
  }

  /* ================= before / after ================= */
  function initBA(ba) {
    var handle = ba.querySelector('.ba-handle');
    var p = 50, dragging = false, touched = false, raf = null, anim = null;
    function set(v, silent) {
      p = Math.max(0, Math.min(100, v));
      ba.style.setProperty('--p', p + '%');
      handle.setAttribute('aria-valuenow', Math.round(p));
      handle.setAttribute('aria-valuetext', Math.round(p) + '% ' + ui('val_before') + ', ' + (100 - Math.round(p)) + '% ' + ui('val_after'));
      ba.classList.toggle('is-low', p < 16);
      ba.classList.toggle('is-high', p > 84);
    }
    function fromEvent(e) {
      var r = ba.getBoundingClientRect();
      return ((e.clientX - r.left) / r.width) * 100;
    }
    function stopAnim() { if (anim) { cancelAnimationFrame(anim); anim = null; } ba.classList.remove('ba-hint'); }
    ba.addEventListener('pointerdown', function (e) {
      if (e.button != null && e.button !== 0) return;
      touched = true; stopAnim();
      dragging = true;
      ba.classList.add('is-drag');
      try { ba.setPointerCapture(e.pointerId); } catch (err) {}
      set(fromEvent(e));
      if (e.target.closest && e.target.closest('.ba-handle')) handle.focus({ preventScroll: true });
      e.preventDefault();
    });
    ba.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var v = fromEvent(e);
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () { set(v); });
    });
    function end(e) {
      if (!dragging) return;
      dragging = false;
      ba.classList.remove('is-drag');
      try { ba.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    ba.addEventListener('pointerup', end);
    ba.addEventListener('pointercancel', end);
    ba.addEventListener('lostpointercapture', function () { dragging = false; });
    handle.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 2, v = null;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v = p - step;
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v = p + step;
      else if (e.key === 'Home') v = 0;
      else if (e.key === 'End') v = 100;
      if (v === null) return;
      e.preventDefault(); e.stopPropagation();
      touched = true; stopAnim();
      set(v);
    });
    set(50);
    ba._ba = {
      reset: function () { set(50); },
      hint: function () {
        if (reduce || touched) return;
        ba.classList.add('ba-hint');
        var start = null, dur = 2200;
        function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
        function frame(ts) {
          if (touched) { anim = null; return; }
          if (start === null) start = ts;
          var k = Math.min(1, (ts - start) / dur);
          /* 50 -> 66 -> 36 -> 50 */
          var v;
          if (k < .34) v = 50 + 16 * ease(k / .34);
          else if (k < .72) v = 66 - 30 * ease((k - .34) / .38);
          else v = 36 + 14 * ease((k - .72) / .28);
          set(v);
          if (k < 1) anim = requestAnimationFrame(frame); else { anim = null; set(50); }
        }
        anim = requestAnimationFrame(frame);
      }
    };
  }
  var bas = Array.prototype.slice.call(document.querySelectorAll('[data-ba]'));
  bas.forEach(initBA);
  var showBA = document.querySelector('.ba-show');
  if (showBA && 'IntersectionObserver' in window) {
    var hinted = false;
    var bio = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting && !hinted) { hinted = true; setTimeout(function () { showBA._ba.hint(); }, 500); bio.disconnect(); }
      });
    }, { threshold: 0.45 });
    bio.observe(showBA);
  }

  /* ================= lightbox ================= */
  var lb = document.getElementById('lightbox');
  var dialog = lb.querySelector('.lb-dialog');
  var img = document.getElementById('lb-img');
  var kubus = document.getElementById('lb-kubus');
  var stage = document.getElementById('lb-stage');
  var info = document.getElementById('lb-info');
  var elIndex = document.getElementById('lb-index');
  var elTotal = document.getElementById('lb-total');
  var elKind = document.getElementById('lb-kind');
  var elName = document.getElementById('lb-name');
  var elDesc = document.getElementById('lb-desc');
  var elNiche = document.getElementById('lb-niche');
  var elExamples = document.getElementById('lb-examples');
  var lbBA = kubus.querySelector('[data-ba]');
  var idx = 0, list = [], opener = null, isOpen = false, closeTimer = null, switchTimer = null;
  var scrollY = 0;

  function visibleList() {
    /* листаем все шаблоны текущей ниши, даже те, что ещё скрыты кнопкой «Показать ещё» */
    var ids = matching().map(function (c) { return c.getAttribute('data-id'); });
    return ids.length ? ids : T.map(function (t) { return t.id; });
  }
  function revealCard(id) {
    var card = cards.filter(function (c) { return c.getAttribute('data-id') === id; })[0];
    if (card && card.hidden) {
      var m = matching();
      var pos = m.indexOf(card);
      limits[current] = Math.max(limits[current] || PAGE, pos + 1);
      applyFilter(false);
    }
    return card;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function render() {
    var id = list[idx];
    var t = T[byId[id]];
    var L = lang();
    var d = t[L];
    var isKubus = id === '05';
    img.hidden = isKubus;
    kubus.hidden = !isKubus;
    if (!isKubus) {
      img.src = 'assets/templates/' + id + '-full.webp';
      img.alt = ui('concept_alt') + t.name + ' — ' + d.kind;
    } else {
      if (lbBA._ba) lbBA._ba.reset();
    }
    elIndex.textContent = pad(idx + 1);
    elTotal.textContent = pad(list.length);
    elKind.textContent = d.kind + ' · ' + catName(t.cat);
    elName.textContent = t.name;
    elDesc.textContent = d.desc;
    elNiche.textContent = d.niche;
    elExamples.innerHTML = '';
    d.examples.forEach(function (x) { var li = document.createElement('li'); li.textContent = x; elExamples.appendChild(li); });
    info.scrollTop = 0;
    /* preload neighbours */
    [1, -1].forEach(function (s) {
      var n = T[byId[list[(idx + s + list.length) % list.length]]];
      if (n && n.id !== '05') { var im = new Image(); im.src = 'assets/templates/' + n.id + '-full.webp'; }
    });
  }

  function lockScroll() {
    scrollY = window.scrollY || window.pageYOffset;
    var sbw = window.innerWidth - root.clientWidth;
    root.classList.add('lb-open');
    if (sbw > 0) document.body.style.paddingRight = sbw + 'px';
  }
  function unlockScroll() {
    root.classList.remove('lb-open');
    document.body.style.paddingRight = '';
  }

  function open(id, from) {
    clearTimeout(closeTimer);
    list = visibleList();
    idx = Math.max(0, list.indexOf(id));
    opener = from || null;
    render();
    lb.hidden = false;
    lb.setAttribute('aria-hidden', 'false');
    lockScroll();
    void lb.offsetWidth;
    lb.classList.add('is-open');
    isOpen = true;
    dialog.focus({ preventScroll: true });
    if (id === '05' && lbBA._ba) setTimeout(function () { lbBA._ba.hint(); }, 650);
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    closeTimer = setTimeout(function () { lb.hidden = true; unlockScroll(); }, reduce ? 0 : 420);
    var id = list[idx];
    var card = revealCard(id);
    var target = opener && document.contains(opener) && opener.getAttribute('data-open') === id ? opener : (card ? card.querySelector('a') : null);
    if (target) {
      var r = target.getBoundingClientRect();
      if (r.top < 90 || r.bottom > window.innerHeight) target.scrollIntoView({ block: 'center' });
      target.focus({ preventScroll: true });
    }
  }
  function go(step) {
    if (!isOpen) return;
    idx = (idx + step + list.length) % list.length;
    clearTimeout(switchTimer);
    if (reduce) { render(); return; }
    lb.style.setProperty('--sx', step > 0 ? '-18px' : '18px');
    lb.classList.add('is-switching');
    switchTimer = setTimeout(function () {
      render();
      lb.style.setProperty('--sx', step > 0 ? '18px' : '-18px');
      requestAnimationFrame(function () { requestAnimationFrame(function () { lb.classList.remove('is-switching'); }); });
      if (list[idx] === '05' && lbBA._ba) setTimeout(function () { lbBA._ba.hint(); }, 500);
    }, 220);
  }

  grid.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-open]');
    if (!a) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    open(a.getAttribute('data-open'), a);
  });
  Array.prototype.forEach.call(lb.querySelectorAll('[data-lb-close]'), function (el) { el.addEventListener('click', close); });
  document.getElementById('lb-prev').addEventListener('click', function () { go(-1); });
  document.getElementById('lb-next').addEventListener('click', function () { go(1); });
  document.getElementById('lb-cta').addEventListener('click', function () {
    /* закрываем окно и переходим по ссылке кнопки (Telegram или блок контактов) */
    var href = this.getAttribute('href');
    isOpen = false;
    lb.classList.remove('is-open');
    lb.hidden = true;
    lb.setAttribute('aria-hidden', 'true');
    unlockScroll();
    if (href && href.charAt(0) === '#') { /* default anchor */ }
  });

  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    var onSlider = e.target && e.target.closest && e.target.closest('.ba-handle');
    if (!onSlider && e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    if (!onSlider && e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'Tab') {
      var f = Array.prototype.filter.call(dialog.querySelectorAll('button, a[href], [tabindex="0"]'), function (el) {
        return !el.hidden && el.offsetParent !== null && !el.closest('[hidden]');
      });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* swipe on touch screens (not when starting on the slider) */
  var sx = 0, sy = 0, swiping = false;
  stage.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1 || (e.target.closest && e.target.closest('[data-ba]'))) { swiping = false; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiping = true;
  }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (!swiping) return;
    swiping = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* ================= language sync ================= */
  function syncLang() {
    translateCards();
    applyFilter(false);
    if (isOpen) render();
  }
  var lastLang = lang();
  new MutationObserver(function () {
    if (lang() !== lastLang) { lastLang = lang(); syncLang(); }
  }).observe(root, { attributes: true, attributeFilter: ['lang'] });
  translateCards();
  applyFilter(false);
})();
