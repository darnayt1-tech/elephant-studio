(function () {
  'use strict';
  var root = document.documentElement;
  clearTimeout(window.__elephantFallback);

  /* ---------- language ---------- */
  var dict = window.ELEPHANT_I18N || {};
  var nodes = Array.prototype.slice.call(document.querySelectorAll('[data-i18n]'));
  var ariaNodes = Array.prototype.slice.call(document.querySelectorAll('[data-i18n-aria]'));
  var altNodes = Array.prototype.slice.call(document.querySelectorAll('[data-i18n-alt]'));
  var descMeta = document.querySelector('meta[name="description"]');
  var ru = { title: document.title, desc: descMeta ? descMeta.getAttribute('content') : '' };
  nodes.forEach(function (n) { n.setAttribute('data-ru', n.textContent); });
  ariaNodes.forEach(function (n) { n.setAttribute('data-ru', n.getAttribute('aria-label') || ''); });
  altNodes.forEach(function (n) { n.setAttribute('data-ru', n.getAttribute('alt') || ''); });

  function setLang(lang, save) {
    if (lang !== 'uk' && lang !== 'en') lang = 'ru';
    var d = lang === 'ru' ? null : dict[lang];
    nodes.forEach(function (n) {
      var k = n.getAttribute('data-i18n');
      n.textContent = d && d[k] != null ? d[k] : n.getAttribute('data-ru');
    });
    ariaNodes.forEach(function (n) {
      var k = n.getAttribute('data-i18n-aria');
      n.setAttribute('aria-label', d && d[k] != null ? d[k] : n.getAttribute('data-ru'));
    });
    altNodes.forEach(function (n) {
      var k = n.getAttribute('data-i18n-alt');
      n.setAttribute('alt', d && d[k] != null ? d[k] : n.getAttribute('data-ru'));
    });
    document.title = d ? d._title : ru.title;
    if (descMeta) descMeta.setAttribute('content', d ? d._desc : ru.desc);
    root.setAttribute('lang', lang);
    if (lang === 'ru') root.removeAttribute('data-lang'); else root.setAttribute('data-lang', lang);
    Array.prototype.forEach.call(document.querySelectorAll('.lang button'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
    if (save) { try { localStorage.setItem('elephant-lang', lang); } catch (e) {} }
    applyContacts();
  }

  Array.prototype.forEach.call(document.querySelectorAll('.lang button'), function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang'), true); });
  });

  /* ---------- contacts (values live in assets/contacts.js) ---------- */
  var TBD = { ru: 'добавим', uk: 'додамо', en: 'to be added' };
  function contactUrl(kind) {
    var c = window.ELEPHANT_CONTACTS || {};
    var v = (c[kind] || '').trim();
    if (!v) return '';
    if (kind === 'email' && v.indexOf('mailto:') !== 0) return 'mailto:' + v;
    return v;
  }
  function applyContacts() {
    var lang = root.getAttribute('lang') || 'ru';
    Array.prototype.forEach.call(document.querySelectorAll('[data-contact]'), function (a) {
      var url = contactUrl(a.getAttribute('data-contact'));
      if (url) {
        a.setAttribute('href', url);
        if (url.indexOf('http') === 0) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
      } else {
        a.setAttribute('href', '#contact');
        a.removeAttribute('target');
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-contact-value]'), function (el) {
      var kind = el.getAttribute('data-contact-value');
      var url = contactUrl(kind);
      var raw = ((window.ELEPHANT_CONTACTS || {})[kind] || '').trim();
      if (url) {
        var link = document.createElement('a');
        link.href = url;
        link.className = 'contact-value is-link';
        link.textContent = raw.replace(/^mailto:/, '');
        if (url.indexOf('http') === 0) { link.target = '_blank'; link.rel = 'noopener'; }
        el.replaceWith(link);
        link.setAttribute('data-contact-value', kind);
      } else {
        el.textContent = TBD[lang] || TBD.ru;
      }
    });
  }

  var initial = 'ru';
  try { initial = localStorage.getItem('elephant-lang') || root.getAttribute('data-lang') || 'ru'; } catch (e) {}
  setLang(initial, false);
  root.classList.add('i18n-ready');

  /* close mobile menu after choosing a link */
  var menu = document.querySelector('.menu');
  if (menu) menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.removeAttribute('open'); });

  /* ---------- reveals ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduce) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
    /* safety: anything already in view becomes visible */
    setTimeout(function () {
      reveals.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('in');
      });
    }, 1200);
  }
})();
