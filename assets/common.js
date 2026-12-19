/* Naii Stores — shared helpers for every page. */

// The Apps Script web-app address (…/exec). Written once after the first deployment.
// Never make a "New deployment" in Apps Script: it changes this address (use Manage deployments > Edit > New version).
var API_URL = 'https://script.google.com/macros/s/AKfycbwUQUAUYskEa4GSWj3EOik-WX3kHaeJJvEYMi8eECDM4pSHbtezQGPuToE-N8L0llin/exec';

var Naii = (function () {
  var D = {};

  D.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  /** Arabic or Persian digits become English digits. */
  D.toEn = function (v) {
    return String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
  };
  /** A word is anything between spaces. */
  D.words = function (t) { t = String(t || '').trim(); return t ? t.split(/\s+/).length : 0; };
  D.mobileOk = function (m) { return /^01[0-9]{9}$/.test(m); };

  /** POST to the server. Text body = no CORS pre-check. Resolves with the JSON answer. */
  D.api = function (action, data, timeoutMs) {
    var body = Object.assign({ a: action }, data || {});
    var ctl = window.AbortController ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, timeoutMs || 45000) : 0;
    return fetch(API_URL, { method: 'POST', body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined, redirect: 'follow' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .finally(function () { clearTimeout(t); });
  };
  D.getCatalog = function (timeoutMs) {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, timeoutMs || 15000) : 0;
    return fetch(API_URL + '?a=catalog', { signal: ctl ? ctl.signal : undefined, redirect: 'follow' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .finally(function () { clearTimeout(t); });
  };

  /** Photo link from a Drive file id (one fixed format; change it here only). */
  D.photo = function (id, size) { return id ? 'https://lh3.googleusercontent.com/d/' + id + '=s' + size : ''; };
  /** Card for a product that has no photo yet: the category drawing (if any) and the brand name. */
  D.noph = function (brand, icon) {
    return '<span class="noph">' + (icon ? '<span class="ci ' + icon + '" aria-hidden="true"></span>' : '') + '<b>' + D.esc(brand) + '</b></span>';
  };

  /** Green message that disappears by itself after 3 seconds. */
  var toastTimer = 0;
  D.toast = function (text, host) {
    host = host || document.querySelector('.app');
    var old = host.querySelector('.toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = text;
    host.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.remove(); }, 3000);
  };

  /** Pop-up. buttons: [{t:'text', c:'p|w|red|wred|green', f:function}] — returns a close function. */
  D.modal = function (html, buttons, host) {
    host = host || document.querySelector('.app');
    var wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.innerHTML = '<div class="box" role="dialog" aria-modal="true">' + html + '</div>';
    var box = wrap.firstChild;
    var close = function () { wrap.remove(); };
    (buttons || []).forEach(function (b) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'btn full ' + (b.c || 'p') + (b.big ? ' big' : '');
      el.innerHTML = b.t;
      el.onclick = function () { if (b.keep !== true) close(); if (b.f) b.f(el); };
      box.appendChild(el);
    });
    host.appendChild(wrap);
    return close;
  };

  /** While the server works: blocks taps at once and shows a spinner if it takes longer than a moment. Returns a close function. */
  D.busy = function (text, host) {
    host = host || document.querySelector('.app');
    var el = document.createElement('div');
    el.className = 'busy';
    el.setAttribute('role', 'status');
    el.innerHTML = '<div class="busybox"><div class="spin"></div><span>' + D.esc(text || 'لحظة واحدة…') + '</span></div>';
    host.appendChild(el);
    var t = setTimeout(function () { el.classList.add('show'); }, 250);
    return function () { clearTimeout(t); el.remove(); };
  };

  /** Copy text. Resolves true only when copying really worked. */
  D.copy = function (text) {
    var fallback = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
        var ok = document.execCommand('copy'); ta.remove(); return ok;
      } catch (e) { return false; }
    };
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
    }
    return Promise.resolve(fallback());
  };

  /** Adds the round purple down-arrow to a scrolling area; it hides at the end. */
  D.downArrow = function (scroller) {
    if (!scroller) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'down'; btn.setAttribute('aria-label', 'فيه حاجات تانية تحت');
    btn.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>';
    btn.onclick = function () { scroller.scrollBy({ top: Math.max(200, scroller.clientHeight * 0.7), behavior: 'smooth' }); };
    scroller.appendChild(btn);
    var check = function () {
      var more = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop > 6;
      btn.hidden = !more;
    };
    scroller.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    setTimeout(check, 0); setTimeout(check, 600);
    if (window.ResizeObserver) new ResizeObserver(check).observe(scroller);
    return check;
  };

  D.icons = {
    home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/></svg>',
    gear: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    bolt: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>',
    bin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    send: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:scaleX(-1)"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>',
    camera: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    gallery: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="M20 15l-5-5-9 10"/></svg>',
    grid: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#7B4FB0" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
    check: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#7B4FB0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
    lock: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#5E3A92" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
  };
  /** The purple «الرئيسية» button used on every screen to go home. */
  D.homeBtn = function (act) {
    return '<button type="button" class="btn p sm home-btn end" data-act="' + (act || 'home') + '">' + D.icons.home + 'الرئيسية</button>';
  };

  /** Today in Egypt as yyyy-mm-dd. */
  D.cairoDay = function () {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  };

  /** Click handling: elements with data-act="name" call handlers[name](element, event). */
  D.delegate = function (root, handlers) {
    root.addEventListener('click', function (e) {
      var el = e.target.closest('[data-act]');
      if (!el || !root.contains(el)) return;
      var fn = handlers[el.getAttribute('data-act')];
      if (fn) fn(el, e);
    });
  };

  /** Hide photos that fail to load (light empty box stays). */
  document.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG' && e.target.classList.contains('ph')) e.target.classList.add('broken');
  }, true);

  return D;
})();
