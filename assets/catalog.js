/* Naii Stores — customer catalogue (read-only catalogue + cart + WhatsApp order). */
(function () {
  var N = Naii, esc = N.esc;
  var app = document.getElementById('app');
  var view = document.getElementById('view');
  var S = { data: null, cats: [], prods: {}, list: [], scroll: {}, copied: false, sending: false, fresh: true };

  // ---------------- statistics (batched, sent when she leaves) ----------------
  var A = (function () {
    var q = [], vid = '', isNew = false, t0 = Date.now(), pages = 0, taps = 0, startedCart = false;
    try { vid = localStorage.getItem('naii_vid') || ''; if (!vid) { isNew = true; vid = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('naii_vid', vid); } } catch (e) { vid = 'x' + Math.random().toString(36).slice(2); }
    var ua = navigator.userAgent;
    var dev = /iPhone|iPad|iPod/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : 'Computer';
    var br = /FBAN|FBAV/.test(ua) ? 'Facebook' : /Instagram/.test(ua) ? 'Instagram' : /WhatsApp/.test(ua) ? 'WhatsApp' : /SamsungBrowser/.test(ua) ? 'Samsung' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : 'Other';
    var send = function (mobile) {
      if (!q.length || API_URL.indexOf('http') !== 0) return;
      var body = JSON.stringify({ a: 'stats', ev: q.splice(0, q.length), vid: vid, isNew: isNew, dev: dev, br: br, scr: screen.width + 'x' + screen.height, m: mobile || '' });
      try { if (navigator.sendBeacon && navigator.sendBeacon(API_URL, new Blob([body], { type: 'text/plain' }))) return; } catch (e) { }
      try { fetch(API_URL, { method: 'POST', body: body, keepalive: true }); } catch (e) { }
    };
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { q.push(['leave', Math.round((Date.now() - t0) / 1000), pages, taps, Date.now()]); send(); }
    });
    document.addEventListener('click', function () { taps++; }, true);
    return {
      ev: function (name, a, b, c) { q.push([name, a == null ? '' : a, b == null ? '' : b, c == null ? '' : c, Date.now()]); },
      page: function () { pages++; },
      cartStart: function () { if (!startedCart) { startedCart = true; A.ev('cart_start'); } },
      flush: send,
      inApp: /FBAN|FBAV|Instagram|Line\/|TikTok|Snapchat|musical_ly|; wv\)/.test(ua)
    };
  })();

  // ---------------- cart (kept on the phone until 12 midnight) ----------------
  var localDay = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  var C = { day: localDay(), items: {}, snap: {}, note: '' };
  var Me = { name: '', phone: '' };
  try {
    var saved = JSON.parse(localStorage.getItem('naii_cart') || 'null');
    if (saved && saved.day === C.day) C = Object.assign(C, saved);
    Me = Object.assign(Me, JSON.parse(localStorage.getItem('naii_me') || '{}'));
  } catch (e) { }
  var saveCart = function () { try { localStorage.setItem('naii_cart', JSON.stringify(C)); } catch (e) { } };
  var saveMe = function () { try { localStorage.setItem('naii_me', JSON.stringify(Me)); } catch (e) { } };
  var midnightCheck = function () {
    if (C.day !== localDay()) { C = { day: localDay(), items: {}, snap: {}, note: '' }; saveCart(); render(); }
  };
  setInterval(midnightCheck, 60000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') midnightCheck(); });

  var qty = function (code) { return C.items[code] || 0; };
  var setQty = function (code, n) {
    n = Math.max(0, n);
    if (n > 0 && !qty(code)) { A.ev('add', code, (S.prods[code] || {}).brand); A.cartStart(); }
    if (n === 0 && qty(code)) A.ev('remove', code);
    if (n) { C.items[code] = n; var p = S.prods[code]; if (p) C.snap[code] = [p.bname, p.desc]; } else { delete C.items[code]; delete C.snap[code]; }
    saveCart();
  };
  var plural = function (n, one, few, many) { return n === 1 ? '1 ' + one : (n >= 2 && n <= 10 ? n + ' ' + few : n + ' ' + many); };
  var cartLabel = function () {
    var codes = Object.keys(C.items), pieces = codes.reduce(function (a, c) { return a + C.items[c]; }, 0);
    return 'طلبي (' + plural(codes.length, 'منتج', 'منتجات', 'منتج') + ' · ' + plural(pieces, 'قطعة', 'قطع', 'قطعة') + ')';
  };
  var cartBar = function (small) {
    if (!Object.keys(C.items).length) return '';
    return '<a href="#cart" class="cartbar' + (small ? ' sm' : '') + '"><span>' + cartLabel() + '</span><span>مراجعة الطلب ‹</span></a>';
  };

  // ---------------- data ----------------
  /** 1265 → 1,265: the thousands are shown with a comma, the number itself is unchanged */
  var money = function (v) { return String(v == null ? '' : v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var priceOf = function (p) { return p.flash ? p.flash[0] : (p.price ? +p.price : 0); };
  var useData = function (d) {
    S.data = d;
    S.cats = d.cats || [];
    S.prods = {};
    S.list = (d.p || []).map(function (a) {
      var p = { code: a[0], brand: a[1], bname: (d.names || {})[a[1]] || a[1], desc: a[2], price: a[3], details: a[4], cat: a[5], sub: a[6], thumb: a[7], full: a[8], added: a[9] || '', from: a[10] === 1 };
      var f = d.flashOpen && d.flash && d.flash[p.code];
      if (f && p.price) p.flash = [+f[0], +f[1]];
      S.prods[p.code] = p;
      return p;
    });
  };
  /** Brands take turns (one product from each, then repeat); newest first inside a brand. */
  var interleave = function (items) {
    var groups = {}, order = (S.data.brands || []).slice();
    items.forEach(function (p) { (groups[p.brand] = groups[p.brand] || []).push(p); if (order.indexOf(p.brand) < 0) order.push(p.brand); });
    Object.keys(groups).forEach(function (b) {
      groups[b].sort(function (x, y) { return x.added < y.added ? 1 : x.added > y.added ? -1 : (parseInt(y.code.split('-').pop(), 10) || 0) - (parseInt(x.code.split('-').pop(), 10) || 0); });
    });
    var out = [], more = true;
    for (var i = 0; more; i++) {
      more = false;
      order.forEach(function (b) { if (groups[b] && groups[b][i]) { out.push(groups[b][i]); more = true; } });
    }
    return out;
  };
  var flashList = function () { return interleave(S.list.filter(function (p) { return p.flash; })); };

  // ---------------- routing (the phone back button returns inside the catalogue) ----------------
  var route = function () {
    var h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    var m;
    if (!h) return { name: 'home' };
    if (h === 'cart') return { name: 'cart' };
    if (h === 'flash') return { name: 'flash' };
    if ((m = /^c\/(\d+)(?:\/(\d+))?$/.exec(h))) return { name: 'cat', c: +m[1], s: m[2] == null ? -1 : +m[2] };
    if ((m = /^p\/(.+)$/.exec(h))) return { name: 'product', code: m[1] };
    if ((m = /^ph\/(.+)$/.exec(h))) return { name: 'photo', code: m[1] };
    return { name: 'home' };
  };
  // depth = how many catalogue pages are behind this one in the phone's history
  var depth = 0, replacing = false;
  try { history.replaceState({ d: 0 }, ''); } catch (e) { }
  var back = function () { if (depth > 0) history.back(); else location.hash = ''; };
  var swap = function (hash) { replacing = true; location.replace(hash); };
  var lastKey = '';
  window.addEventListener('hashchange', function () {
    var st = history.state;
    if (replacing) { replacing = false; try { history.replaceState({ d: depth }, ''); } catch (e) { } }
    else if (st && st.d != null) depth = st.d;
    else { depth++; try { history.replaceState({ d: depth }, ''); } catch (e) { } }
    render();
  });

  // ---------------- screens ----------------
  var IC = ['ci0', 'ci1', 'ci2', 'ci3', 'ci4', 'ci5', 'ci6', 'ci7', 'ci8', 'ci9', 'ci10', 'ci11'];
  var catName = function (n) { return n === 'مأكولات مبردة ومجمدة' ? 'مأكولات<br>مبردة ومجمدة' : esc(n); };
  var arDate = function () {
    var o = {};
    try {
      new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }).formatToParts(new Date()).forEach(function (x) { o[x.type] = x.value; });
      return o.weekday + ' ' + N.toEn(o.day) + ' ' + o.month;
    } catch (e) { return ''; }
  };

  var homeHeader = function () {
    return '<header class="hhead"><div class="col" style="gap:2px;min-width:0"><span class="hname">ناي ستورز</span><span class="htoday">كتالوج النهارده</span><span class="hdate">' + esc(arDate()) + '</span></div>' +
      '<img src="assets/img/logo.webp" alt="شعار ناي ستورز" width="100" height="100" class="hlogo"></header>';
  };

  var screenHome = function (state) {
    var body = '';
    if (state === 'loading' || state === 'retry') {
      body = '<div class="loadbox"><div class="spin"></div><p>' + (state === 'retry' ? 'تعذر الاتصال، نحاول مرة ثانية تلقائياً…' : 'جاري تحميل كتالوج النهارده…') + '</p></div>';
    } else if (state === 'fail') {
      body = '<div class="loadbox"><p class="ttl">تعذر تحميل الكتالوج</p><p>اتأكدي من الإنترنت وجربي تاني.</p><button type="button" class="btn p big" data-act="reload">حاولي مرة أخرى</button></div>';
    } else {
      body = '<div class="cats">' + S.cats.map(function (c, i) {
        return '<a class="catcard" href="#c/' + i + '"><span class="ci ' + (IC[i] || '') + '" aria-hidden="true"></span><span>' + catName(c.n) + '</span></a>';
      }).join('') + '</div>';
      if (flashList().length) body += '<a class="nf" href="#flash" aria-label="ناي فلاش: عرض اليوم الواحد"><img src="' + FLASH_IMG + '" alt="ناي فلاش، عرض اليوم الواحد، تسوقي الآن"></a>';
    }
    return '<section class="screen">' + homeHeader() + '<div class="scroll twill" id="sc">' + body + '</div>' +
      (state === 'ok' && Object.keys(C.items).length ? '<div class="cartwrap">' + cartBar() + '</div>' : '') + '</section>';
  };

  var card = function (p) {
    var n = qty(p.code);
    var price = p.flash ? '<span class="pr"><b>' + money(p.flash[0]) + ' جنيه</b> <span class="strike">' + money(p.price) + ' جنيه</span></span>'
      : (p.price ? '<span class="pr"><b>' + (p.from ? '<span class="from">يبدأ من</span> ' : '') + money(p.price) + ' جنيه</b></span>' : '');
    return '<div class="pcard" data-code="' + esc(p.code) + '">' +
      '<a class="phwrap" href="#p/' + encodeURIComponent(p.code) + '" aria-label="فتح صفحة المنتج"><img class="ph" loading="lazy" src="' + N.photo(p.thumb, 400) + '" alt="">' +
      (p.flash ? '<span class="fbadge">ناي فلاش <span dir="ltr">-' + p.flash[1] + '%</span></span>' : '') + '</a>' +
      '<div class="pinfo"><a class="plink" href="#p/' + encodeURIComponent(p.code) + '"><span class="pbrand">' + esc(p.bname) + '</span><span class="pdesc">' + esc(p.desc) + '</span></a>' +
      '<div class="prow"><a class="plink" href="#p/' + encodeURIComponent(p.code) + '">' + price + '</a><span class="pill">' + esc(p.code) + '</span></div></div>' +
      '<div class="pact">' + (n ? stepper(p.code, n) : '<button type="button" class="btn p sm full" data-act="add" data-code="' + esc(p.code) + '">إضافة للطلب</button>') + '</div></div>';
  };
  var stepper = function (code, n, label, cls) {
    return '<div class="stepper' + (cls ? ' ' + cls : '') + '"><button type="button" class="step" data-act="plus" data-code="' + esc(code) + '" aria-label="زيادة">+</button><span>' + (label || '') + n +
      '</span><button type="button" class="step" data-act="minus" data-code="' + esc(code) + '" aria-label="إنقاص">−</button></div>';
  };

  var screenCat = function (r) {
    var cat = S.cats[r.c];
    if (!cat) { location.hash = ''; return ''; }
    var sub = r.s >= 0 ? cat.subs[r.s] : null;
    var items = interleave(S.list.filter(function (p) { return p.cat === cat.n && (sub == null || p.sub === sub); }));
    var head = '<span class="brandname">ناي ستورز</span>' + (sub == null ? N.homeBtn('home')
      : '<button type="button" class="btn w sm end" data-act="allcat">' + (cat.n === 'ملابس' ? 'رجوع لكل الملابس' : 'رجوع لكل القسم') + '</button>');
    var chips = '';
    if (cat.subs.length) {
      var all = [{ i: -1, t: 'الكل' }].concat(cat.subs.map(function (t, i) { return { i: i, t: t }; }));
      var half = all.length > 4 ? Math.ceil(all.length / 2) : all.length;
      var chip = function (x) { return '<button type="button" class="chip' + (x.i === r.s ? ' on' : '') + '" data-act="sub" data-i="' + x.i + '">' + esc(x.t) + '</button>'; };
      chips = '<div class="chipsbox"><div class="strip" id="strip"><div class="rows"><div class="crow">' + all.slice(0, half).map(chip).join('') + '</div>' +
        (half < all.length ? '<div class="crow">' + all.slice(half).map(chip).join('') + '</div>' : '') + '</div></div>' +
        '<button type="button" class="sarrow next" data-act="snext" aria-label="أزرار أكتر" hidden><span>‹</span></button>' +
        '<button type="button" class="sarrow prev" data-act="sprev" aria-label="رجوع لأول الأزرار" hidden><span>›</span></button></div>';
    }
    var body = '<div class="listhead"><h2>' + esc(sub || cat.n) + '</h2><span>' + items.length + ' منتج</span></div>';
    if (!items.length) {
      if (S.fresh) A.ev('empty', cat.n, sub || '');
      body += '<div class="empty"><p>لا توجد منتجات في هذا القسم الآن</p>' + (sub == null ? N.homeBtn('home').replace(' end', '') : '<button type="button" class="btn w" data-act="allcat">عرض كل القسم</button>') + '</div>';
    } else body += '<div class="grid">' + items.map(card).join('') + '</div>';
    return '<section class="screen"><div class="bar col" style="align-items:stretch;gap:8px"><div class="row">' + head + '</div>' + chips + '</div>' +
      '<div class="scroll" id="sc">' + body + '</div>' + (Object.keys(C.items).length ? '<div class="cartwrap">' + cartBar() + '</div>' : '') + '</section>';
  };

  var screenFlash = function () {
    var items = flashList();
    var body = '<div class="listhead"><h2 style="color:var(--flash)">' + N.icons.bolt + ' ناي فلاش</h2><span>' + items.length + ' عرض</span></div>' +
      '<p class="fnote">عروض النهارده لحد الساعة 12 بالليل، أو لحد ما الكمية تخلص.</p>' +
      (items.length ? '<div class="grid">' + items.map(card).join('') + '</div>' : '<div class="empty"><p>مفيش عروض دلوقتي</p></div>');
    return '<section class="screen"><div class="bar"><span class="brandname">ناي ستورز</span>' + N.homeBtn('home') + '</div><div class="scroll" id="sc">' + body + '</div>' +
      (Object.keys(C.items).length ? '<div class="cartwrap">' + cartBar() + '</div>' : '') + '</section>';
  };

  var screenProduct = function (r) {
    var p = S.prods[r.code];
    var head = '<div class="bar"><span class="brandname">ناي ستورز</span><button type="button" class="btn w sm end" data-act="back">رجوع للقائمة ›</button></div>';
    if (!p) return '<section class="screen">' + head + '<div class="scroll"><div class="empty"><p>هذا المنتج لم يعد متاحاً</p><button type="button" class="btn w" data-act="back">رجوع</button></div></div></section>';
    if (S.fresh) A.ev('view', p.code, p.brand);
    var n = qty(p.code);
    var price = p.flash ? '<div class="row" style="align-items:baseline;gap:10px"><span class="bigprice">' + p.flash[0] + ' جنيه</span><span class="strike" style="font-size:16px">' + money(p.price) + ' جنيه</span></div>'
      : (p.price ? '<span class="bigprice">' + (p.from ? '<span class="from">يبدأ من</span> ' : '') + money(p.price) + ' جنيه</span>' + (p.from ? '<span style="font-size:15.5px;line-height:1.7;color:var(--ink)">للشراء حسب اختيارك تواصلي مع ناي ستورز على واتساب <b dir="ltr">' + esc(orderNumber()) + '</b></span>' : '') : '');
    return '<section class="screen">' + head + '<div class="scroll" id="sc">' +
      '<a class="phwrap bigph" href="#ph/' + encodeURIComponent(p.code) + '" aria-label="تكبير الصورة"><img class="ph" src="' + N.photo(p.thumb, 400) + '" data-full="' + N.photo(p.full, 1080) + '" alt="">' +
      (p.flash ? '<span class="fbadge">ناي فلاش <span dir="ltr">-' + p.flash[1] + '%</span></span>' : '') + '<span class="zoomhint">اضغطي لتكبير الصورة</span></a>' +
      '<span class="pbrand" style="font-size:22px">' + esc(p.bname) + '</span><p class="pdesc" style="font-size:18px;margin:0">' + esc(p.desc) + '</p>' + price +
      '<span class="pill" style="font-size:14px;padding:2px 12px">' + esc(p.code) + '</span>' +
      (p.details ? '<div class="card col"' + (p.from ? ' style="border:1px solid var(--red)"' : '') + '><span style="font-size:14px;font-weight:700;color:var(--pd)">تفاصيل إضافية</span><p style="margin:0;font-size:15px;line-height:1.8;color:#3A3935;white-space:pre-line">' + esc(p.details) + '</p></div>' : '') +
      '</div><div class="bottom">' + (n ? stepper(p.code, n, 'في طلبك: ', 'big')
        : '<button type="button" class="btn p big full" data-act="add" data-code="' + esc(p.code) + '">إضافة للطلب</button>') + cartBar(true) + '</div></section>';
  };

  var screenPhoto = function (r) {
    var p = S.prods[r.code];
    if (p && S.fresh) A.ev('photo', p.code);
    return '<section class="screen photo" data-act="back">' + (p ? '<img src="' + N.photo(p.full, 1080) + '" alt="">' : '') + '</section>';
  };

  // ---------------- cart ----------------
  var orderNumber = function () { return N.toEn(S.data.orders || '').replace(/[^0-9]/g, ''); };
  var buildCart = function () {
    var lines = Object.keys(C.items).map(function (code) {
      var p = S.prods[code], snap = C.snap[code] || ['', ''];
      return { code: code, qty: C.items[code], p: p, brand: p ? p.bname : snap[0], desc: p ? p.desc : snap[1], gone: !p };
    });
    var name = (Me.name || '').trim(), phone = N.toEn(Me.phone || '').replace(/[^0-9]/g, '');
    var msg = ['طلب جديد من كتالوج ناي', '*الاسم:* ' + name, '*الموبايل:* ' + phone, ''].concat(lines.filter(function (l) { return !l.gone; }).map(function (l) {
      var pr = priceOf(l.p);
      return l.qty + ' × ' + l.brand + ' - ' + l.desc + (pr ? ' - ' + (l.p.from ? pr + ' جنيه (سعر متغير)' : pr + ' جنيه') : '') + ' (' + l.code + ')';
    }).join('\n\n'));
    var note = (C.note || '').trim();
    if (note) msg = msg.concat(['', '*ملاحظة العميل:* ' + note]);
    msg = msg.join('\n');
    var num = orderNumber();
    var url = 'https://wa.me/20' + num.slice(1) + '?text=' + encodeURIComponent(msg);
    var st = {
      lines: lines, msg: msg, url: url, name: name, phone: phone,
      missing: !name || !N.mobileOk(phone), gone: lines.some(function (l) { return l.gone; }),
      noNumber: !N.mobileOk(num), noteWords: N.words(C.note), noteOver: N.words(C.note) > 15
    };
    st.big = url.length > (+S.data.waMax || 8000);
    // prices still from the copy kept on the phone: wait the few seconds until today's arrive
    st.copyOff = st.missing || st.gone || st.noNumber || st.noteOver || !!S.stale;
    st.sendOff = st.copyOff || st.big;
    return st;
  };

  var cartLine = function (l) {
    var p = l.p, pr = '', fl = '';
    if (p && p.flash) { pr = '<span class="col" style="align-items:flex-end;gap:0"><span class="strike" style="font-size:12.5px">' + money(p.price) + ' جنيه</span><b class="cprice">' + p.flash[0] + ' جنيه</b></span>'; fl = '<span class="fpill">' + N.icons.bolt + 'ناي فلاش</span>'; }
    else if (p && p.price) pr = p.from ? '<span class="col" style="align-items:flex-end;gap:0"><span class="from" style="font-size:12.5px;font-weight:700">يبدأ من</span><b class="cprice">' + money(p.price) + ' جنيه</b></span>' : '<b class="cprice">' + money(p.price) + ' جنيه</b>';
    var img = p && p.thumb ? '<span class="cth"><img class="ph" loading="lazy" src="' + N.photo(p.thumb, 200) + '" alt=""></span>' : '<span class="cth"></span>';
    return '<div class="cline' + (l.gone ? ' gone' : '') + '"><button type="button" class="cdel" data-act="rm" data-code="' + esc(l.code) + '" aria-label="حذف المنتج من الطلب">' + N.icons.bin + '</button>' + img +
      '<div class="cinfo"><div class="row" style="gap:6px;min-width:0;flex-wrap:wrap"><span class="pbrand" style="font-size:13.5px">' + esc(l.brand) + '</span><span class="pill" style="font-size:12px">' + esc(l.code) + '</span></div>' +
      '<span class="cdesc">' + esc(l.desc) + '</span>' + fl +
      (l.gone ? '<span class="gonemsg">هذا المنتج لم يعد متاحاً. احذفيه لإكمال الطلب.</span>' : '') + '</div>' +
      (l.gone ? '' : '<div class="cside">' + (pr || '<span></span>') + '<div class="stepper cstep"><button type="button" class="step" data-act="plus" data-code="' + esc(l.code) + '" aria-label="زيادة">+</button><span>' + l.qty +
        '</span><button type="button" class="step" data-act="minus1" data-code="' + esc(l.code) + '" aria-label="إنقاص">−</button></div></div>') + '</div>';
  };

  var flowHead = '<div class="bar"><h1 style="font-size:20px;color:var(--pd)">سلة الطلبات</h1><button type="button" class="btn w sm end" data-act="shop">رجوع للتسوق</button></div>';
  var greenCard = 'background:var(--wa);color:#fff;border-radius:14px;padding:22px 16px;font-weight:700;font-size:17px;text-align:center;cursor:pointer;line-height:1.7';
  var screenFlow = function () {
    var wrap = function (inner, act) { return '<section class="screen"' + (act ? ' data-act="' + act + '"' : '') + '>' + flowHead + '<div class="scroll" id="sc"><div style="display:flex;flex-direction:column;gap:20px;padding:8px 0">' + inner + '</div></div></section>'; };
    var fmtNum = function () { var n = orderNumber(); return n.length === 11 ? n.slice(0,3) + ' ' + n.slice(3,6) + ' ' + n.slice(6,9) + ' ' + n.slice(9) : n; };
    if (S.flow === 'ask') return wrap('<div class="card col" style="gap:20px"><button type="button" class="btn p full" data-act="fdone" style="display:block;height:auto;font-size:17px;line-height:1.7;padding:22px 16px;white-space:normal">'+'<span style="display:block;font-weight:700">خلاص أرسلتي الطلب على واتس اب ناي؟</span>'+'<span style="display:block;font-weight:700">لو أيوة، اضغطي هنا عشان نفضّي السلة</span></button>'+'<button type="button" class="btn w big full" data-act="fno" style="font-size:19px">لأ. واتس اب ناي ما فتحش</button>'+'</div>');
    if (S.flow === 'loading') return wrap('<div class="card col" style="padding:30px;text-align:center"><span class="muted">لحظة...</span></div>');
    if (S.flow === 'copied') return wrap('<div style="' + greenCard + '">عملت نسخة (Copy) من طلبك. افتحي واتس اب ناي واعملي لصق (Paste) هناك و ارسال.<b dir="ltr" style="display:block;font-size:30px;margin-top:16px;letter-spacing:1px">' + fmtNum() + '</b></div>', 'fback');
    if (S.flow === 'thanks') return wrap('<div data-act="fempty" style="' + greenCard + '">السلة فضيت. شكرا جزيلاً<div style="font-size:32px;margin-top:10px">' + S.count + '</div></div>');
    return wrap('<div class="empty"><p class="ttl" style="font-size:20px">سلة الطلبات فاضية</p><p class="sub" style="font-size:15px">اضغطي «إضافة للطلب» على أي منتج يعجبك، وهتلاقيه هنا.</p></div>');
  };
  var flowTimer = null;
  var startCount = function () {
    clearInterval(flowTimer);
    flowTimer = setInterval(function () {
      if (S.flow !== 'thanks') { clearInterval(flowTimer); flowTimer = null; return; }
      S.count -= 1;
      if (S.count > 0) { render(); return; }
      clearInterval(flowTimer); flowTimer = null;
      S.flow = 'empty'; render();
    }, 1000);
  };

  var screenCart = function () {
    if (S.flow) return screenFlow();
    var st = buildCart();
    var head = '<div class="bar"><h1 style="font-size:20px;color:var(--pd)">سلة الطلبات</h1><button type="button" class="btn w sm end" data-act="shop">رجوع للتسوق</button></div>';
    if (!st.lines.length) {
      return '<section class="screen">' + head + '<div class="scroll"><div class="empty"><p class="ttl" style="font-size:20px">سلة الطلبات فاضية</p><p class="muted">اضغطي «إضافة للطلب» على أي منتج يعجبك، وهتلاقيه هنا.</p></div></div></section>';
    }
    head = head.replace('<button type="button" class="btn w sm end" data-act="shop">رجوع للتسوق</button>', '<div class="end" style="display:flex;gap:8px"><button type="button" class="btn w sm" data-act="clearask">فضي السلة</button><button type="button" class="btn w sm" data-act="shop">رجوع للتسوق</button></div>');
    if (S.fresh) { if (st.big) A.ev('big', st.lines.length); if (st.gone) A.ev('gone'); if (st.noNumber) A.ev('nonum'); }
    var preview = st.msg.split('\n').map(function (ln) {
      var m = /^\*([^*]+)\*(.*)$/.exec(ln);
      return '<div class="mline">' + (m ? '<b>' + esc(m[1]) + '</b>' + esc(m[2]) : esc(ln)) + '</div>';
    }).join('');
    var body = '<span class="hint">طلبك محفوظ على الموبايل حتى الساعة 12 ليلاً (منتصف الليل)</span>' +
      (A.inApp ? '<div class="note blue">افتحي الرابط من متصفح الموبايل (Chrome أو Safari) حتى يُحفظ طلبك ويفتح واتساب بسهولة.</div>' : '') +
      (st.big ? '<div class="note yellow">طلبك كبير (' + st.lines.length + ' منتج مختلف). زر الإرسال المباشر مش بيشتغل مع الطلبات الكبيرة. اضغطي «إنسخي الطلب وابعتيه على واتساب»، وبعدين الصقيه في محادثة ناي واضغطي إرسال.</div>' : '') +
      (st.noNumber ? '<div class="note redn">رقم استقبال الطلبات مش مضبوط دلوقتي. جربي تاني بعدين أو كلّمي ناي ستورز.</div>' : '') +
      st.lines.map(cartLine).join('') +
      '<div class="card col" style="gap:6px;padding:10px 12px"><div class="between" style="flex-wrap:wrap;gap:2px 8px"><label for="onote" class="lbl" style="color:var(--pd);font-size:15px">ملاحظة على الطلب (اختياري)</label>' +
      '<span class="hint" id="ncount" style="' + (st.noteOver ? 'color:var(--red);font-weight:700' : '') + '">' + st.noteWords + '/15 كلمة' + (st.noteOver ? ' · الملاحظة 15 كلمة بس' : '') + '</span></div>' +
      '<textarea id="onote" class="inp' + (st.noteOver ? ' bad' : '') + ' one" rows="1" placeholder="مثل: مقاس L للقميص، ومن غير شطة للمخلل" style="font-size:16px;background:var(--bg)">' + esc(C.note) + '</textarea></div>' +
      '<div class="card col" style="gap:8px;padding:10px 12px">' +
      '<label class="frow"><span>الاسم</span><input id="mname" class="inp" type="text" autocomplete="name" placeholder="اكتبي اسمك هنا" value="' + esc(Me.name) + '" style="background:var(--bg)"></label>' +
      '<label class="frow"><span>الموبايل</span><input id="mphone" class="inp" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="مثال: 01012345678" value="' + esc(Me.phone) + '" style="background:var(--bg);text-align:right"></label>' +
      '<span class="err" id="pherr"' + (st.phone.length >= 11 && !N.mobileOk(st.phone) ? '' : ' hidden') + '>رقم الموبايل 11 رقم ويبدأ بـ 01</span></div>' +
      '<div class="wabox"><span style="font-size:14px;font-weight:700;color:#3B6B2A">هكذا ستظهر الرسالة في واتساب</span><div id="preview">' + preview + '</div></div>';
    var copied = S.copied ? '<div class="copied" role="status"><b style="font-size:15px;color:var(--ok)">تم نسخ الطلب</b><span>افتحي واتساب وابعتيه لرقم طلبات ناي</span>' +
      '<b dir="ltr" style="font-size:20px">' + esc(orderNumber()) + '</b><span class="hint">الصقي الرسالة في المحادثة، وبعدين اضغطي إرسال.</span></div>' : '';
    return '<section class="screen">' + head + '<div class="scroll" id="sc">' + body + '</div><div class="bottom">' +
      '<button type="button" class="btn wa big full" id="sendbtn" data-act="send"' + (st.sendOff || S.sending ? ' disabled' : '') + '>' + N.icons.send + '<span>' + (S.sending ? 'جاري فتح واتساب…' : S.stale ? 'جاري تحديث الأسعار…' : 'إرسال الطلب على واتساب') + '</span></button>' +
      '<button type="button" class="btn big full copybtn" id="copybtn" data-act="copy"' + (st.copyOff ? ' disabled' : '') + '>إنسخي الطلب وابعتيه على واتساب</button>' +
      '<span class="err center" id="missing" style="font-size:16px"' + (st.missing ? '' : ' hidden') + '>اكتبي اسمك ورقم موبايلك لإرسال الطلب</span>' + copied + '</div></section>';
  };

  /** Updates the cart's live parts while typing, without rebuilding the screen (keeps the keyboard open). */
  var refreshCartLive = function () {
    var st = buildCart();
    var $ = function (id) { return document.getElementById(id); };
    if (!$('sendbtn')) return;
    $('sendbtn').disabled = st.sendOff || S.sending;
    if (!S.sending) $('sendbtn').lastChild.textContent = S.stale ? 'جاري تحديث الأسعار…' : 'إرسال الطلب على واتساب';
    $('copybtn').disabled = st.copyOff;
    $('missing').hidden = !st.missing;
    $('pherr').hidden = !(st.phone.length >= 11 && !N.mobileOk(st.phone));
    $('mphone').classList.toggle('bad', st.phone.length >= 11 && !N.mobileOk(st.phone));
    $('onote').classList.toggle('bad', st.noteOver);
    var nc = $('ncount');
    nc.textContent = st.noteWords + '/15 كلمة' + (st.noteOver ? ' · الملاحظة 15 كلمة بس' : '');
    nc.style.color = st.noteOver ? 'var(--red)' : ''; nc.style.fontWeight = st.noteOver ? '700' : '';
    $('preview').innerHTML = st.msg.split('\n').map(function (ln) {
      var m = /^\*([^*]+)\*(.*)$/.exec(ln);
      return '<div class="mline">' + (m ? '<b>' + esc(m[1]) + '</b>' + esc(m[2]) : esc(ln)) + '</div>';
    }).join('');
  };

  var screenLocked = function () {
    var num = orderNumber();
    return '<section class="screen"><div class="locked"><img src="assets/img/logo.webp" alt="شعار ناي ستورز" width="120" height="120" class="hlogo" style="width:120px;height:120px">' +
      '<p style="font-size:28px;font-weight:700;margin:0;line-height:1.5">كتالوج ناي ستورز مغلق للتعديلات</p><p style="font-size:21px;margin:0;color:var(--mut)">تواصلي مع ناي ستورز على واتساب</p>' +
      (N.mobileOk(num) ? '<a class="btn wa big" href="https://wa.me/20' + num.slice(1) + '" target="_blank" rel="noopener">' + N.icons.send + 'تواصلي على واتساب</a>' : '') + '</div></section>';
  };

  // ---------------- render ----------------
  var observer = null, farthest = 0, farKey = '';
  var growNote = function () { var t = document.getElementById('onote'); if (!t) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  var render = function () {
    if (!S.data) return;
    if (S.data.locked) { view.innerHTML = screenLocked(); return; }
    var r = route();
    var key = location.hash;
    S.fresh = key !== lastKey;
    var old = document.getElementById('sc');
    if (old && lastKey) S.scroll[lastKey] = old.scrollTop;
    if (farKey && farthest) { A.ev('far', farKey, farthest); farthest = 0; }
    if (r.name !== 'cart') { S.copied = false; S.flow = null; }
    var html = r.name === 'cat' ? screenCat(r) : r.name === 'flash' ? screenFlash() : r.name === 'product' ? screenProduct(r)
      : r.name === 'photo' ? screenPhoto(r) : r.name === 'cart' ? screenCart() : screenHome('ok');
    if (!html) return;
    view.innerHTML = html;
    growNote();
    // home page without the cart bar ends on the rose fabric; everything else ends on the light page colour
    document.body.classList.toggle('rose', r.name === 'home' && !Object.keys(C.items).length);
    document.body.classList.toggle('dark', r.name === 'photo');
    if (key !== lastKey) A.page();
    if (r.name === 'cat' && key !== lastKey) { var c = S.cats[r.c]; if (c) A.ev(r.s >= 0 ? 'sub' : 'cat', r.s >= 0 ? c.n + ' / ' + c.subs[r.s] : c.n); }
    lastKey = key;
    var sc = document.getElementById('sc');
    if (sc) { sc.scrollTop = S.scroll[key] || 0; N.downArrow(sc); }
    setupStrip();
    // product page: the 400 px photo shows until the 1080 px one has loaded
    var big = view.querySelector('.bigph img[data-full]');
    if (big) { var im = new Image(); im.onload = function () { big.src = im.src; }; im.src = big.getAttribute('data-full'); }
    // furthest product reached in a list
    farKey = (r.name === 'cat' || r.name === 'flash') ? (r.name === 'flash' ? 'ناي فلاش' : (S.cats[r.c] || {}).n + (r.s >= 0 ? ' / ' + S.cats[r.c].subs[r.s] : '')) : '';
    if (observer) observer.disconnect();
    if (farKey && window.IntersectionObserver) {
      var cards = view.querySelectorAll('.pcard');
      observer = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) farthest = Math.max(farthest, Array.prototype.indexOf.call(cards, e.target) + 1); });
      });
      cards.forEach(function (c) { observer.observe(c); });
    }
  };

  var setupStrip = function () {
    var strip = document.getElementById('strip');
    if (!strip) return;
    var next = view.querySelector('.sarrow.next'), prev = view.querySelector('.sarrow.prev');
    var check = function () {
      var x = Math.abs(strip.scrollLeft), max = strip.scrollWidth - strip.clientWidth;
      next.hidden = !(max > 2 && x < max - 2);
      prev.hidden = !(max > 2 && x > 2);
    };
    strip.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
  };

  // ---------------- actions ----------------
  var rerenderKeep = function () {
    var sc = document.getElementById('sc'), top = sc ? sc.scrollTop : 0;
    S.scroll[location.hash] = top;
    render();
  };
  N.delegate(app, {
    home: function () { location.hash = ''; },
    back: function () { back(); },
    reload: function () { load(1); },
    allcat: function () { var r = route(); swap('#c/' + r.c); },
    sub: function (el) { var r = route(), i = +el.getAttribute('data-i'); swap('#c/' + r.c + (i >= 0 ? '/' + i : '')); },
    snext: function () { document.getElementById('strip').scrollBy({ left: -200, behavior: 'smooth' }); },
    sprev: function () { document.getElementById('strip').scrollBy({ left: 200, behavior: 'smooth' }); },
    add: function (el) { setQty(el.getAttribute('data-code'), 1); rerenderKeep(); },
    plus: function (el) { var c = el.getAttribute('data-code'); setQty(c, qty(c) + 1); rerenderKeep(); },
    minus: function (el) { var c = el.getAttribute('data-code'); setQty(c, qty(c) - 1); rerenderKeep(); },
    minus1: function (el) { var c = el.getAttribute('data-code'); setQty(c, Math.max(1, qty(c) - 1)); rerenderKeep(); },
    rm: function (el) { setQty(el.getAttribute('data-code'), 0); rerenderKeep(); },
    shop: function () { back(); },
    send: function () {
      var st = buildCart();
      if (st.sendOff || S.sending) return;
      A.ev('send', st.lines.length, st.lines.reduce(function (a, l) { return a + l.qty; }, 0), (C.note || '').trim() ? 'yes' : 'no');
      A.flush(st.phone);
      location.href = st.url;
      S.sending = true; S.copied = false; rerenderKeep();
      setTimeout(function () { S.sending = false; if (route().name === 'cart' && !document.querySelector('.modal')) rerenderKeep(); else { var b = document.getElementById('sendbtn'); if (b) { b.disabled = buildCart().sendOff; b.lastChild.textContent = 'إرسال الطلب على واتساب'; } } }, 2000);
      S.flow = 'ask'; rerenderKeep();
    },
    clearask: function () { N.modal('<p class="ttl">متأكدة من إلغاء كل ما في السلة؟</p>', [
      { t: 'نعم متأكدة', c: 'red', f: function () { C.items = {}; C.snap = {}; C.note = ''; saveCart(); S.flow = null; rerenderKeep(); } },
      { t: 'لا. رجوع', c: 'w' }]); },
    fdone: function () { C.items = {}; C.snap = {}; C.note = ''; saveCart(); S.flow = 'thanks'; S.count = 3; startCount(); rerenderKeep(); },
    fno: function () { S.flow = 'loading'; rerenderKeep(); try { N.copy(buildCart().msg).catch(function () {}); } catch (e) { } setTimeout(function () { if (S.flow === 'loading') { S.flow = 'copied'; rerenderKeep(); } }, 500); },
    fback: function () { S.flow = 'ask'; rerenderKeep(); },
    fempty: function () { clearInterval(flowTimer); flowTimer = null; S.flow = 'empty'; rerenderKeep(); },
    copy: function () {
      var st = buildCart();
      if (st.copyOff) return;
      A.ev('copy');
      N.copy(st.msg).then(function () { S.copied = true; rerenderKeep(); var sc = document.getElementById('sc'); if (sc) sc.scrollTop = sc.scrollHeight; });
    }
  });
  app.addEventListener('input', function (e) {
    var id = e.target.id;
    if (id === 'onote') { C.note = e.target.value; saveCart(); growNote(); refreshCartLive(); }
    if (id === 'mname') { Me.name = e.target.value; saveMe(); refreshCartLive(); }
    if (id === 'mphone') {
      var v = N.toEn(e.target.value);
      if (v !== e.target.value) e.target.value = v;
      Me.phone = v; saveMe(); refreshCartLive();
    }
  });

  // ---------------- loading ----------------
  // The last catalogue is kept on the phone and shows at once; today's copy from the server replaces it
  // when it arrives (the server can take several seconds to wake up). Until then ordering waits.
  var STORE = 'naii_catalog';
  var cairoDay = function () { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date()); } catch (e) { return ''; } };
  var keep = function (d) { try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) { } };
  var kept = function () {
    try {
      var d = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (!d || !d.ok || !d.p) return null;
      if (d.day !== cairoDay()) d.flash = {}; // yesterday's Naii Flash offers are over
      return d;
    } catch (e) { return null; }
  };
  var t0 = Date.now();
  var load = function (attempt) {
    if (!S.data) view.innerHTML = screenHome(attempt > 1 ? 'retry' : 'loading');
    if (API_URL.indexOf('http') !== 0) { if (!S.data) view.innerHTML = screenHome('fail'); return; }
    N.getCatalog(15000).then(function (d) {
      if (!d || !d.ok) throw new Error('bad');
      if (attempt > 1) A.ev('retry_ok');
      A.ev('visit', Math.round((Date.now() - t0) / 100) / 10);
      keep(d);
      var shown = S.stale;
      S.stale = false;
      useData(d);
      if (!shown) return render();
      // already on screen from the phone: refresh in place, and never while she is typing
      var a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) refreshCartLive(); else rerenderKeep();
    }).catch(function () {
      if (attempt === 1) return load(2);
      if (S.stale) { setTimeout(function () { load(2); }, 10000); return; } // keep showing the saved copy and try again
      A.ev('fail');
      view.innerHTML = screenHome('fail');
    });
  };
  var saved = kept();
  if (saved) {
    try { useData(saved); S.stale = true; render(); } catch (e) { S.data = null; S.stale = false; try { localStorage.removeItem(STORE); } catch (e2) { } }
  }
  load(1);
  window.NAII_STARTED = true;
})();
