/* Naii Stores — tenant pages (opened with her private link: /t/#code). */
(function () {
  var N = Naii, esc = N.esc;
  var app = document.getElementById('app');
  var view = document.getElementById('view');
  var KEY = location.hash.replace(/^#/, '').split('/')[0];
  var S = { me: null, cats: [], products: [], offer: null, flashClosed: false, screen: 'splash', form: null, flashPick: {}, flashErr: {} };
  var DISCOUNTS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70];
  var GENERIC = 'حصل خطأ، حاولي مرة أخرى';

  var call = function (a, data, ms) { return N.api(a, Object.assign({ k: KEY }, data || {}), ms); };
  var stopped = function () {
    window.NAII_STARTED = true;
    view.innerHTML = '<section class="screen"><div class="empty" style="padding:32px"><div style="width:96px;height:96px;border-radius:50%;background:var(--pl);display:flex;align-items:center;justify-content:center">' + N.icons.lock +
      '</div><h1 style="margin:0;font-size:28px;line-height:1.6">هذا الرابط لا يعمل حالياً</h1><p style="margin:0;font-size:21px;font-weight:600;color:#3A3935;line-height:1.8">تواصلي مع ناي ستورز على واتساب للحصول على الرابط الجديد</p></div></section>';
  };
  /** Runs a server call; on «link» shows the stopped page, on failure the general message. */
  var run = function (a, data, ok, fail, ms) {
    var done = N.busy();
    return call(a, data, ms).then(function (r) {
      done();
      if (r && r.ok) return ok(r);
      if (r && r.err === 'link') return stopped();
      if (fail) return fail(r);
      N.toastErr(GENERIC);
    }).catch(function () { done(); if (fail) fail(null); else N.toastErr(GENERIC); });
  };
  N.toastErr = function (t) {
    N.modal('<p class="ttl center">' + esc(t) + '</p>', [{ t: 'حسناً', c: 'w' }]);
  };

  // ------------- helpers -------------
  var avail = function () { return S.products.filter(function (p) { return p.avail; }); };
  var sorted = function () {
    // products still without a photo first (from a pasted list), then the available ones
    return S.products.slice().sort(function (a, b) { return (!a.thumb === !b.thumb ? 0 : !a.thumb ? -1 : 1) || (a.avail === b.avail ? 0 : a.avail ? -1 : 1) || a.n - b.n; });
  };
  var flashCode = function () { return S.offer ? S.offer.code : ''; };
  var bar = function (title, sub, color, act) {
    return '<div class="bar soft" style="padding:28px 20px 12px"><div class="col" style="gap:0"><h1' + (color ? ' style="color:' + color + ';display:flex;align-items:center;gap:6px"' : '') + '>' + title + '</h1>' +
      (sub ? '<span class="hint">' + sub + '</span>' : '') + '</div>' + N.homeBtn(act || 'home') + '</div>';
  };
  var LOCK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A8FA6" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  var thumb = function (p, size) {
    return '<div class="phwrap" style="width:' + size + 'px;height:' + size + 'px;flex-shrink:0;border:1px solid #EFE8F7;border-radius:10px">' +
      (p.thumb ? '<button type="button" data-act="zoom" data-src="' + esc(p.full || p.thumb) + '" aria-label="تكبير صورة المنتج" style="all:unset;display:block;width:100%;height:100%;cursor:zoom-in"><img class="ph" loading="lazy" src="' + esc(p.thumb) + '" alt=""></button>'
        : '<button type="button" data-act="edit" data-code="' + esc(p.code) + '" aria-label="أضيفي صورة للمنتج" style="width:100%;height:100%;border:2px dashed var(--red);border-radius:10px;background:#FFF5F3;color:var(--red);font:inherit;font-size:13.5px;font-weight:700;line-height:1.35;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:2px">' + N.icons.camera + 'أضيفي<br>صورة</button>') + '</div>';
  };

  // ------------- screens -------------
  var screenHome = function () {
    var a = avail().length, h = S.products.length - a;
    var line = S.offer ? 'عندك حالياً منتج في ناي فلاش لحد الساعة 12 بالليل' : 'حالياً ليس لديك منتج في ناي فلاش';
    return '<section class="screen"><div class="scroll" id="sc" style="padding:40px 24px 24px;gap:20px">' +
      '<div class="col"><span style="font-size:14px;color:var(--mut2);font-weight:600">ناي ستورز</span><h1 style="margin:0;font-size:28px;line-height:1.4">أهلاً يا ' + esc(S.me.name) + '</h1>' +
      '<p style="margin:0;font-size:16px;color:var(--mut);line-height:1.7">' + esc(S.me.brand) + ' · كود البراند <span dir="ltr">' + esc(S.me.code) + '</span></p></div>' +
      '<div class="card between" style="border-radius:16px;padding:20px"><div class="col" style="gap:2px"><span style="font-size:14px;color:var(--mut2)">منتجاتك المتوفرة في الكتالوج</span><span style="font-size:32px;font-weight:700;color:var(--p)">' + a + '</span></div>' +
      (h ? '<span style="font-size:18px;color:var(--red);font-weight:700">' + h + ' غير متوفر ومخفي</span>' : '') + '</div>' +
      '<button type="button" class="btn p" data-act="new" style="min-height:120px;border-radius:16px;flex-direction:column;gap:10px"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span style="font-size:22px">إضافة منتج جديد</span></button>' +
      '<button type="button" class="btn w" data-act="bulk" style="min-height:76px;border-radius:16px;color:var(--ink);border:1.5px solid var(--pb)"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--p)" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></svg>' +
      '<span class="col" style="align-items:center;gap:0;line-height:1.35"><span style="font-size:19px">إضافة قائمة منتجات</span><span style="font-size:14.5px;font-weight:600;color:var(--mut)">أكثر من منتج واحد - قص ولصق قائمة منتجات</span></span></button>' +
      '<button type="button" class="btn w" data-act="list" style="min-height:88px;border-radius:16px;color:var(--ink)">' + N.icons.grid + '<span class="col" style="align-items:center;gap:0;line-height:1.35"><span style="font-size:20px">منتجاتي</span><span style="font-size:16px;font-weight:600;color:var(--mut)">(عرض أو تعديل أو حذف)</span></span></button>' +
      '<button type="button" class="btn" data-act="flash" style="min-height:92px;border-radius:16px;background:var(--flash);color:#fff;justify-content:flex-start;padding:10px 18px;gap:10px"><svg width="52" height="52" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>' +
      '<span class="col" style="gap:0;text-align:right;line-height:1.35"><span style="font-size:20px">ناي فلاش</span><span style="font-size:16px;font-weight:600;line-height:1.5">' + line + '</span></span><span style="margin-inline-start:auto;font-size:22px" aria-hidden="true">‹</span></button>' +
      '</div></section>';
  };

  // ----- product details (one screen for new and edit) -----
  var newForm = function (p) {
    return {
      code: p ? p.code : '', photo: p ? p.thumb : '', full: '', thumb: '', cat: p ? p.cat : '', sub: p ? p.sub : '',
      desc: p ? p.desc : '', details: p ? p.details : '', dirty: false, req: p ? '' : 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), noPhoto: false,
      // a product from a pasted list has no photo yet: it is published by this screen, like a new one
      price: p ? String(p.price || '') : '', savedPrice: p ? String(p.price || '') : '', from: !!(p && p.from), publish: !p || !p.thumb, inF: !!(p && flashCode() === p.code)
    };
  };
  var PHONE_MSG = 'ممنوع كتابة رقم الموبايل في الوصف أو التفاصيل. احذفيه الأول';
  var formState = function () {
    var f = S.form, cat = S.cats.filter(function (c) { return c.n === f.cat; })[0];
    var w = N.words(f.desc), dl = f.details.length;
    var missing = [];
    if (!f.photo) missing.push('الصورة');
    if (!cat) missing.push('القسم الرئيسي');
    else if (cat.subs.length && cat.subs.indexOf(f.sub) < 0) missing.push('القسم الفرعي');
    if (!f.desc.trim()) missing.push('وصف المنتج');
    if (!f.price || +f.price <= 0) missing.push('السعر');
    // «يبدأ من»: the details must say the sizes' prices, or «السعر حسب التصميم»
    if (cat && cat.from && f.from && !f.details.trim()) missing.push('التفاصيل الإضافية (إمتى السعر بيتغير أو السعر حسب التصميم)');
    var msg = '';
    if (missing.length) msg = 'لسه ناقص: ' + missing.join('، ');
    else if (N.hasPhone(f.desc) || N.hasPhone(f.details)) msg = PHONE_MSG;
    else if (w > 7) msg = 'الوصف أطول من 7 كلمات. اختصريه الأول';
    else if (dl > 200) msg = 'التفاصيل أطول من 200 حرف. اختصريها الأول';
    return { cat: cat, w: w, dl: dl, ok: !msg, msg: msg, canFrom: !!(cat && cat.from) };
  };
  var screenForm = function () {
    var f = S.form, st = formState(), needDet = st.canFrom && f.from;
    var catOpts = '<option value="">اختاري القسم</option>' + S.cats.map(function (c) { return '<option' + (c.n === f.cat ? ' selected' : '') + '>' + esc(c.n) + '</option>'; }).join('');
    var subs = st.cat ? st.cat.subs : [];
    var subOpts = '<option value="">اختاري القسم الفرعي</option>' + subs.map(function (s) { return '<option' + (s === f.sub ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('');
    return '<section class="screen"><div class="bar soft" style="padding:24px 20px 10px;flex-direction:column;align-items:stretch;gap:6px"><div class="row"><h1 style="font-size:24px">تفاصيل المنتج</h1>' + N.homeBtn('leave') + '</div>' +
      (f.code ? '<div class="row"><span style="font-size:14px;color:var(--mut)">كود المنتج (تلقائي، لا يتغير):</span><span class="pill">' + esc(f.code) + '</span></div>' : '') + '</div>' +
      '<div class="scroll" id="sc" style="padding:14px 20px 20px">' +
      '<div class="card row" style="border-radius:16px;padding:10px;gap:14px"><div class="phwrap" style="width:140px;height:140px;flex-shrink:0;border-radius:10px;border:1px solid #EFE8F7;display:flex;align-items:center;justify-content:center">' +
      (f.photo ? '<button type="button" data-act="zoom" data-src="' + esc(f.full || f.photo) + '" aria-label="تكبير صورة المنتج" style="all:unset;display:block;width:100%;height:100%;cursor:zoom-in"><img class="ph" src="' + esc(f.photo) + '" alt="معاينة صورة المنتج"></button>' : '<span class="center" style="font-size:16px;font-weight:700;color:var(--red);line-height:1.6">أضيفي صورة</span>') + '</div>' +
      '<div class="col" style="flex:1;min-width:0"><span style="font-size:15px;font-weight:700">هكذا ستظهر الصورة للعميلة</span><span class="hint">الصورة تظهر <b>مربعة</b>. خلي المنتج في النص عشان ما يتقصش.</span></div></div>' +
      '<div class="row" style="gap:10px"><button type="button" class="btn w full" data-act="cam">' + N.icons.camera + 'تصوير بالكاميرا</button><button type="button" class="btn w full" data-act="gal">' + N.icons.gallery + 'اختيار من الصور</button></div>' +
      (f.noPhoto ? '<span class="err">ما وصلتناش صورة. جربي تاني، أو اختاري من الصور</span>' : '') +
      '<div class="field"><label for="fcat" style="font-size:17px">القسم الرئيسي</label><select id="fcat" class="inp">' + catOpts + '</select></div>' +
      (subs.length || !st.cat ? '<div class="field"><label for="fsub" style="font-size:17px">القسم الفرعي</label><select id="fsub" class="inp"' + (st.cat ? '' : ' disabled') + '>' + subOpts + '</select></div>' : '') +
      '<div class="field"><label for="fdesc" style="font-size:17px">وصف المنتج <span style="font-size:14px;font-weight:600;color:var(--mut2)">(7 كلمات أو أرقام كحد أقصى)</span></label>' +
      '<textarea id="fdesc" class="inp" rows="2" placeholder="اسم المنتج والحجم...">' + esc(f.desc) + '</textarea><div class="between"><span class="hint" id="dline">يظهر على بطاقة المنتج</span><span class="hint" id="dcount"></span></div></div>' +
      '<div class="field"><label for="fdet" style="font-size:17px">تفاصيل إضافية <span id="fdetreq" style="font-size:14px;font-weight:' + (needDet ? '700;color:var(--red)">(إجباري)' : '600;color:var(--mut2)">(اختياري)') + '</span></label>' +
      '<textarea id="fdet" class="inp" rows="3" placeholder="المكونات، المقاسات، طريقة الحفظ، مدة التجهيز...">' + esc(f.details) + '</textarea><div class="between"><span class="hint" id="tline">تظهر للعميلة في صفحة المنتج</span><span class="hint" id="tcount" dir="ltr"></span></div></div>' +
      // the price, as in «منتجاتي» (saved with the button below); locked while the product is in Naii Flash today
      '<div class="field"><label for="fprice" style="font-size:17px">السعر</label>' +
      '<div class="row inp" style="gap:4px;padding:0 12px;min-height:48px' + (f.inF ? ';background:#F1EEF5' : '') + '"><input id="fprice" type="text" inputmode="numeric" placeholder="مثال: 120" value="' + esc(f.price) + '"' + (f.inF ? ' disabled' : '') + ' style="flex:1;min-width:0;border:none;outline:none;background:transparent;font-size:16px;padding:0"><span style="font-size:14px;color:var(--mut2)">جنيه</span></div>' +
      (f.inF ? '<span class="err" style="font-size:13.5px">لا يمكن تغيير السعر لأن المنتج في ناي فلاش النهارده. إذا ضروري تغيير السعر إلغي المنتج من ناي فلاش أولاً</span>'
        : '<span class="hint">' + (f.savedPrice && !f.publish ? 'السعر في الكتالوج دلوقتي: ' + (f.from ? 'يبدأ من ' : '') + esc(f.savedPrice) + ' جنيه' : 'اكتبي السعر بالأرقام') + '</span>') +
      (st.canFrom ? '<label class="row" style="gap:10px;align-items:flex-start;margin-top:4px;font-size:15.5px;line-height:1.6"><input type="checkbox" id="ffrom"' + (f.from ? ' checked' : '') + (f.inF ? ' disabled' : '') + ' style="width:24px;height:24px;flex-shrink:0;margin-top:2px;accent-color:var(--p)">' +
        '<span><b>اختاري البوكس إذا السعر بيختلف حسب المقاس أو الطلب</b><br><span class="hint" style="font-size:14.5px;line-height:1.7">العميلة هتشوف «يبدأ من <span id="fromp">' + (f.price ? esc(f.price) : '…') + '</span> جنيه»، وتحته رقم واتساب ناي للتواصل. في خانة التفاصيل الإضافية اللي فوق لازم تكتبي إمتى السعر ممكن يتغير، أو اكتبي «السعر حسب التصميم».</span>' +
        '<br><span style="font-size:14.5px;font-weight:700;color:var(--red2)">ملاحظة: هذا المنتج لن يكون في ناي فلاش.</span></span></label>' : '') +
      '</div>' +
      // a new product can be filled from two photos: the catalogue page (its words) and the product itself
      (f.code ? '' : '<button type="button" class="btn w full" data-act="ocrOpen" style="margin-top:10px;min-height:52px;font-size:16px;border:2px solid var(--p)">' + N.icons.gallery + 'منتج من صورة كتالوج</button>') +
      '</div><div class="bottom" style="background:var(--bg);border-top:none"><span class="err center" id="fmiss"></span>' +
      '<button type="button" class="btn p big full" id="fsend" data-act="save">' + (f.publish ? 'إرسال ونشر المنتج' : 'حفظ التعديلات') + '</button></div></section>';
  };
  // ----- «منتج من صورة كتالوج»: two photos → the words go to the description and details, the photo to the product -----
  var screenOcr = function () {
    var o = S.ocr;
    var part = function (n, title, img, cam, gal) {
      var busy = o.busy === (n === 1 ? 'page' : 'prod');
      return '<div class="card col" style="gap:12px;border-radius:16px;padding:14px 10px' + (img ? ';border:2px solid var(--p)' : '') + '">' +
        '<p style="margin:0;font-size:18px;font-weight:700;line-height:1.6">' + n + '- ' + title + '</p>' +
        (busy ? '<div class="row" style="gap:10px"><div class="spin" style="width:26px;height:26px;border-width:3px"></div><span style="font-size:15.5px;font-weight:700;color:var(--pd)">جاري تجهيز الصورة…</span></div>' : '') +
        (img ? '<div class="row" style="gap:12px"><img src="' + esc(img) + '" alt="" style="width:90px;height:90px;object-fit:cover;border-radius:10px;border:1px solid #EFE8F7;flex-shrink:0">' +
          '<span style="font-size:15.5px;font-weight:700;color:var(--pd)">✓ تمام، الصورة اتضافت</span></div>' : '') +
        '<div class="row" style="gap:8px"><button type="button" class="btn w full" data-act="' + gal + '" style="padding:0 6px;white-space:nowrap">' + N.icons.gallery + 'اختيار من الصور</button>' +
        '<button type="button" class="btn w full" data-act="' + cam + '" style="padding:0 6px;white-space:nowrap">' + N.icons.camera + 'تصوير بالكاميرا</button></div></div>';
    };
    return '<section class="screen">' + bar('منتج من صورة كتالوج', 'هنقرا الكلام ونترجمه لك', '', 'leave') +
      '<div class="scroll" id="sc" style="padding:18px 20px 20px;gap:0">' +
      part(1, 'ادخال صورة بيانات المنتج', o.page, 'ocrPageCam', 'ocrPageGal') +
      '<div style="height:28px"></div>' +
      part(2, 'ادخال صورة المنتج بأكبر زووم ممكن', o.prod && o.prod.thumb, 'ocrProdCam', 'ocrProdGal') +
      (o.err ? '<span class="err" style="font-size:15px;margin-top:12px">' + o.err + '</span>' : '') +
      '<div style="height:24px"></div>' +
      '<button type="button" class="btn w full" data-act="ocrBack">› الرجوع لتفاصيل المنتج</button>' +
      '</div></section>';
  };
  /** The catalogue page is only made smaller (no square crop), so all its words stay in the photo. */
  var shrinkPage = function (file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 1600 / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var d = c.toDataURL('image/jpeg', 0.85);
        resolve(d.length > 2600000 ? c.toDataURL('image/jpeg', 0.7) : d);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  };
  // the chooser stays in the page until she picks (on iPhone a chooser that is not in the page can be forgotten,
  // and then the chosen photo never arrives)
  var ocrInput = null;
  var pickOcr = function (which, camera) {
    if (ocrInput) ocrInput.remove();
    var inp = ocrInput = document.createElement('input'), used = false;
    inp.type = 'file'; inp.accept = 'image/*';
    if (camera) inp.setAttribute('capture', 'environment');
    inp.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(inp);
    var got = function () {
      var file = inp.files && inp.files[0];
      if (used || !file || !S.ocr) return;
      used = true;
      S.ocr.busy = which; S.ocr.err = ''; keepRender();
      (which === 'page' ? shrinkPage(file) : processPhoto(file)).then(function (r) {
        if (!S.ocr) return;
        S.ocr[which] = r; S.ocr.busy = '';
        keepRender();
        if (S.ocr.page && S.ocr.prod) readOcr();
      }).catch(function () { if (S.ocr) { S.ocr.busy = ''; S.ocr.err = 'ما قدرناش نفتح الصورة دي. جربي صورة تانية'; keepRender(); } });
    };
    inp.addEventListener('change', got);
    inp.addEventListener('input', got);
    inp.click();
  };
  var readOcr = function () {
    var o = S.ocr;
    var busy = N.modal('<div class="col center" style="align-items:center;gap:14px"><div class="spin"></div><p class="ttl">جاري قراءة الكلام وترجمته…</p><p class="sub">ما تقفليش الصفحة لحد ما يخلص</p></div>', []);
    call('t.ocr', { img: o.page }, 90000).then(function (r) {
      busy();
      if (r && r.err === 'link') return stopped();
      if (r && r.ok && !r.lines.length) r = { ok: false, err: 'empty' };
      if (!r || !r.ok) {
        var why = r && r.err === 'empty' ? ['ما لقيناش كلام في صورة البيانات', 'صوّري الكلام نفسه من قريب، والصورة واضحة ومش مايلة.']
          : r && r.err === 'quota' ? ['خدمة القراءة مشغولة دلوقتي', 'جربي تاني بعد شوية، أو اكتبي البيانات بإيدك.']
          : ['ما قدرناش نقرا الصورة', 'غالباً الإنترنت ضعيف. الصورتين لسه موجودين.'];
        N.modal('<p class="ttl center">' + why[0] + '</p><p class="sub center">' + why[1] + '</p>', [
          r && r.err === 'empty' ? { t: 'تغيير صورة البيانات', c: 'p', f: function () { S.ocr.page = null; keepRender(); } } : { t: 'إعادة المحاولة', c: 'p', f: readOcr },
          { t: 'إلغاء', c: 'w' }
        ]);
        return;
      }
      var f = S.form;
      f.desc = r.lines[0];
      f.details = r.lines.slice(1).join('\n');
      f.full = o.prod.full; f.thumb = o.prod.thumb; f.photo = o.prod.thumb; f.noPhoto = false; f.dirty = true;
      S.ocr = null; S.screen = 'form'; render();
      N.toast('راجعي الوصف والتفاصيل وامسحي الكلام اللي مش محتاجاه');
    }).catch(function () {
      busy();
      N.modal('<p class="ttl center">ما قدرناش نقرا الصورة</p><p class="sub center">غالباً الإنترنت ضعيف. الصورتين لسه موجودين.</p>', [
        { t: 'إعادة المحاولة', c: 'p', f: readOcr }, { t: 'إلغاء', c: 'w' }]);
    });
  };

  var refreshForm = function () {
    var st = formState(), $ = function (id) { return document.getElementById(id); };
    if (!$('fsend')) return;
    var red = function (el, on) { el.style.color = on ? 'var(--red)' : ''; el.style.fontWeight = on ? '700' : ''; };
    $('dcount').textContent = st.w + '/7 كلمات';
    red($('dcount'), st.w >= 7);
    $('dline').textContent = st.w > 7 ? 'الوصف ' + st.w + ' كلمات. اختصريه لـ 7 أو انقلي الباقي للتفاصيل الإضافية' : st.w === 7 ? 'وصلتِ للحد الأقصى (7 كلمات). انقلي الباقي للتفاصيل الإضافية' : 'يظهر على بطاقة المنتج';
    red($('dline'), st.w >= 7);
    $('fdesc').classList.toggle('bad', st.w > 7);
    $('tcount').textContent = st.dl + '/200';
    red($('tcount'), st.dl >= 200);
    $('tline').textContent = st.dl > 200 ? 'التفاصيل ' + st.dl + ' حرف. اختصريها لـ 200' : st.dl === 200 ? 'وصلتِ للحد الأقصى (200 حرف)' : 'تظهر للعميلة في صفحة المنتج';
    red($('tline'), st.dl >= 200);
    $('fdet').classList.toggle('bad', st.dl > 200);
    $('fsend').disabled = !st.ok;
    $('fmiss').textContent = st.msg;
    $('fmiss').hidden = !st.msg;
  };

  /** Crops the photo to a centred square and makes the 1080 px and 400 px JPEG versions on the phone. */
  var processPhoto = function (file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h);
        var make = function (size, q) {
          var c = document.createElement('canvas'); c.width = size; c.height = size;
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, size, size);
          x.imageSmoothingQuality = 'high';
          x.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size);
          return c.toDataURL('image/jpeg', q);
        };
        var full = make(Math.min(1080, Math.max(s, 400)), 0.82);
        if (full.length > 360000) full = make(Math.min(1080, Math.max(s, 400)), 0.72);
        var thumb = make(400, 0.8);
        URL.revokeObjectURL(url);
        resolve({ full: full, thumb: thumb });
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  };
  var pickSeq = 0;
  var pickPhoto = function (camera) {
    var my = ++pickSeq, done = false;
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    if (camera) inp.setAttribute('capture', 'environment');
    // «no photo» line only for the latest try, and only when the form still has no photo
    var noPhoto = function () {
      if (done || my !== pickSeq || S.screen !== 'form' || !S.form) return;
      done = true;
      if (!S.form.photo) { S.form.noPhoto = true; keepRender(); }
    };
    inp.onchange = function () {
      done = true;
      var file = inp.files && inp.files[0];
      if (!file) { done = false; return noPhoto(); }
      processPhoto(file).then(function (r) {
        if (!S.form) return;
        S.form.full = r.full; S.form.thumb = r.thumb; S.form.photo = r.thumb; S.form.noPhoto = false; S.form.dirty = true; keepRender();
      }).catch(function () { done = false; noPhoto(); });
    };
    // closed without choosing: newer phones send «cancel»; older ones only give the page its focus back
    inp.addEventListener('cancel', noPhoto);
    var onFocus = function () { window.removeEventListener('focus', onFocus); setTimeout(noPhoto, 4000); };
    setTimeout(function () { window.addEventListener('focus', onFocus); }, 500);
    inp.click();
  };

  var saveProduct = function () {
    var f = S.form, st = formState();
    if (!st.ok) return;
    // the words follow what is really being sent: a new product, an edit with a new photo, or an edit of the data only
    var busyText = f.publish ? 'جاري رفع الصورة وتجهيز المنتج…' : f.full ? 'جاري رفع الصورة وتعديل بيانات المنتج…' : 'جاري تعديل بيانات المنتج…';
    var sending = N.modal('<div class="col center" style="align-items:center;gap:14px"><div class="spin"></div><p class="ttl">' + busyText + '</p><p class="sub">ما تقفليش الصفحة لحد ما يخلص</p></div>', []);
    var data = { code: f.code, cat: f.cat, sub: st.cat.subs.length ? f.sub : '', desc: N.toEn(f.desc.trim()), details: N.toEn(f.details.trim()), req: f.req,
      price: N.toEn(f.price).replace(/[^0-9]/g, '').replace(/^0+/, ''), from: st.canFrom && f.from };
    if (f.full) { data.full = f.full; data.thumb = f.thumb; }
    call('t.save', data, 90000).then(function (r) {
      if (r && r.err === 'link') { sending(); return stopped(); }
      if (!r || !r.ok) throw new Error(r && r.err);
      var edit = !f.publish, fromList = !!f.code;
      // saved: nothing is left unsaved, and the spinner stays until her list is fresh
      // (otherwise she could tap «الرئيسية» in between and be asked about unsaved changes)
      S.form = null;
      return reload().catch(function () { }).then(function () {
        sending();
        if (edit) { S.screen = 'list'; render(); N.toast('تم حفظ التعديلات'); return; }
        N.modal('<div class="col" style="align-items:center;gap:10px;text-align:center"><div style="width:54px;height:54px;border-radius:50%;background:var(--pl);display:flex;align-items:center;justify-content:center">' + N.icons.check + '</div>' +
          '<p class="ttl">تم نشر المنتج في الكتالوج</p><p class="sub">كود المنتج</p><span class="pill" style="font-size:20px;padding:2px 14px">' + esc(r.code) + '</span></div>', [
          // from a pasted list: back to the products still waiting for a photo (or My products when none is left)
          fromList ? { t: S.products.some(function (x) { return !x.thumb; }) ? 'استكمال باقي المنتجات' : 'منتجاتي', c: 'p', f: function () { S.screen = 'list'; render(); } } : { t: 'إضافة منتج آخر', c: 'p', f: function () { S.form = newForm(); S.screen = 'form'; render(); } },
          { t: N.icons.home + 'الرئيسية', c: 'w', f: function () { S.screen = 'home'; render(); } }
        ]);
      });
    }).catch(function (e) {
      sending();
      if (e && e.message === 'flash') {
        N.modal('<p class="ttl center">المنتج دخل ناي فلاش النهارده</p><p class="sub center">مش هينفع تغيري سعره دلوقتي. إلغي المنتج من ناي فلاش الأول، أو سيبي السعر زي ما هو.</p>', [{ t: 'حاضر', c: 'p' }]);
        return;
      }
      N.modal('<p class="ttl center">ما قدرناش نرفع المنتج</p><p class="sub center">غالباً الإنترنت ضعيف. بياناتك وصورتك لسه موجودين.</p>', [
        { t: 'إعادة المحاولة', c: 'p', f: saveProduct },
        { t: 'إلغاء', c: 'w' }
      ]);
    });
  };

  // ----- my products -----
  var screenList = function () {
    var list = sorted(), hidden = S.products.length - avail().length, fc = flashCode();
    var items = list.map(function (p) {
      // the box shows the price she has now; «مثال: 120» only when there is no price yet
      var drafts = S.drafts[p.code] != null ? S.drafts[p.code] : (p.price || '');
      var inF = p.code === fc;
      var canSet = drafts !== '' && +drafts > 0 && drafts !== String(p.price) && !inF;
      var note = inF ? '' : p.price ? (p.show ? 'السعر في الكتالوج دلوقتي: ' : 'السعر المحفوظ: ') + (p.from ? 'يبدأ من ' : '') + p.price + ' جنيه' : 'لسه مفيش سعر في الكتالوج. اكتبيه بالأرقام';
      return '<div class="card framed col" style="gap:10px" data-code="' + esc(p.code) + '"><div class="row" style="gap:12px;align-items:flex-start;opacity:' + (p.avail || !p.thumb ? 1 : 0.5) + '">' + thumb(p, 76) +
        '<div class="col" style="flex:1;min-width:0;gap:6px"><p style="margin:0;font-size:15px;font-weight:700;line-height:1.6">' + esc(p.desc) + '</p><span class="pill">' + esc(p.code) + '</span>' +
'</div></div>' +
        '<div class="row" style="gap:10px;background:' + (p.avail ? '#F6F0FC' : '#FBECE9') + ';border-radius:10px;padding:4px 10px">' +
        // no photo yet: the switch is locked (grey, a lock beside it); a touch says why
        (p.thumb ? '<button type="button" class="switch" role="switch" aria-checked="' + p.avail + '" aria-label="ظاهر في الكتالوج" data-act="avail" data-code="' + esc(p.code) + '"><span></span></button>'
          : '<span class="row" style="gap:4px;flex-shrink:0"><button type="button" class="switch" role="switch" aria-checked="false" aria-disabled="true" aria-label="ظاهر في الكتالوج (محتاج صورة الأول)" data-act="needphoto" data-code="' + esc(p.code) + '" style="opacity:.45;filter:grayscale(1)"><span></span></button>' + LOCK + '</span>') +
        '<div class="col" style="gap:0;line-height:1.4"><span style="font-size:15px;color:' + (p.avail ? 'var(--pd)' : 'var(--red2)') + '">' + (p.avail ? 'المنتج متوفر وظاهر في الكتالوج' : 'غير متوفر حالياً') + '</span>' +
        '<span class="hint"' + (!p.thumb && S.needPhoto === p.code ? ' style="color:var(--red);font-weight:700"' : '') + '>' + (p.avail ? 'اضغطي لإخفائه لو مش متوفر مثلاً' : !p.thumb && S.needPhoto === p.code ? 'أضيفي صورة الأول عشان تقدري تخلي المنتج متوفر' : 'المنتج مخفي عن العميلات') + '</span></div></div>' +
        (inF ? '<span class="fpill" style="align-self:flex-start;padding:2px 10px">' + N.icons.bolt + 'في ناي فلاش النهارده: ' + S.offer.price + ' جنيه</span>' : '') +
        '<div class="col" style="gap:4px"><div class="row"><label for="pr_' + esc(p.code) + '" style="font-size:15px;font-weight:700;flex-shrink:0">السعر</label>' +
        '<div class="row inp" style="flex:1;min-width:0;gap:4px;padding:0 10px;min-height:44px' + (inF ? ';background:#F1EEF5' : '') + '"><input id="pr_' + esc(p.code) + '" data-price="' + esc(p.code) + '" type="text" inputmode="numeric" placeholder="مثال: 120" value="' + esc(drafts) + '"' + (inF ? ' disabled' : '') + ' style="flex:1;min-width:0;border:none;outline:none;background:transparent;font-size:16px;padding:0"><span style="font-size:14px;color:var(--mut2)">جنيه</span></div>' +
        '<button type="button" class="btn p sm" data-act="price" data-code="' + esc(p.code) + '"' + (canSet ? '' : ' disabled') + ' style="font-size:14px;padding:0 10px">إدخال/تحديث الكتالوج</button></div>' +
        (note ? '<span class="hint" style="' + (p.price ? '' : 'color:var(--red2)') + '">' + note + '</span>' : '') +
        (inF ? '<span class="err" style="font-size:13.5px">لا يمكن تغيير السعر لأن المنتج في ناي فلاش النهارده. إذا ضروري تغيير السعر إلغي المنتج من ناي فلاش أولاً</span>' : '') +
        '</div>' +
        '<div class="row"><button type="button" class="btn w sm full" data-act="edit" data-code="' + esc(p.code) + '">تعديل بيانات المنتج</button>' +
        '<button type="button" class="btn sm full" data-act="del" data-code="' + esc(p.code) + '" style="background:#fff;color:var(--red2);border:1.5px solid #E2B8B0">حذف المنتج نهائياً</button></div></div>';
    }).join('');
    if (!list.length) items = '<div class="empty"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#B9A3D9" stroke-width="1.5" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>' +
      '<p class="ttl">لسه ما أضفتيش أي منتج</p><p class="muted" style="font-size:15px;line-height:1.7">صوّري منتجك واكتبي وصفه، وسيظهر في كتالوج ناي لآلاف العميلات.</p><button type="button" class="btn p big" data-act="new">إضافة أول منتج</button></div>';
    var sub = !list.length ? 'لا توجد منتجات بعد' : hidden ? hidden + ' غير متوفر ومخفي من الكتالوج' : 'كلها ظاهرة في الكتالوج';
    var noPh = list.filter(function (p) { return !p.thumb; }).length;
    var head = noPh ? '<div class="row" style="gap:8px;background:#FFF0EC;border:1.5px solid #F2C4B8;border-radius:12px;padding:10px 12px;color:var(--red2);font-size:15.5px;font-weight:700;line-height:1.6">' + N.icons.camera + '<span>' + noPh + ' منتج لسه من غير صورة. اضغطي «أضيفي صورة» على كل منتج.</span></div>' : '';
    return '<section class="screen">' + bar('منتجاتي (' + list.length + ')', sub) + '<div class="scroll" id="sc" style="padding:14px 20px 24px;gap:14px">' + head + items + '</div></section>';
  };

  // ----- pasted list (from WhatsApp) -----
  // turns the pasted text into products: each line with a price at its end (or a «-» in front) is a product;
  // a bold line (*…*) is a heading: a size heading («2/1 ك», «250 جم») goes with each product under it,
  // a name heading goes before lines that are only a size («1ك 250»)
  var SIZE_ONLY = /^(\d+(\.\d+)?\s*\/\s*\d+|\d+(\.\d+)?)\s*(ك|كيلو|كجم|كيلو جرام|جم|جرام|لتر|ل|مل|kg|g|ml)\.?$/i;
  var sizeText = function (s) {
    var m = s.replace(/\s+/g, ' ').match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+)\s*(.*)$/), unit;
    if (m) {
      unit = /^(ك|كيلو|كجم|كيلو جرام|kg)$/i.test(m[3]) ? 'كيلو' : m[3];
      var a = Math.min(+m[1], +m[2]), b = Math.max(+m[1], +m[2]);
      if (unit === 'كيلو' && a === 1 && b === 2) return 'نص كيلو';
      if (unit === 'كيلو' && a === 1 && b === 4) return 'ربع كيلو';
      return a + '/' + b + ' ' + unit;
    }
    m = s.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
    if (!m) return s;
    unit = /^(ك|كيلو|كجم|كيلو جرام|kg)$/i.test(m[2]) ? 'كيلو' : /^(جم|جرام|g)$/i.test(m[2]) ? 'جم' : m[2];
    return m[1] + ' ' + unit;
  };
  // main description = the product + its size, 7 words at most; the words over that go to the details
  var splitDesc = function (name, size, price) {
    name = name.replace(/(\d+\s*\/\s*\d+)\s*(ك|كيلو|كجم)(?=\s|$)/g, function (x) { return sizeText(x); }).replace(/\s+/g, ' ').trim();
    var w = name ? name.split(' ') : [], sw = size ? size.split(' ').length : 0, keep = Math.max(1, 7 - sw);
    return { desc: w.slice(0, keep).concat(size ? [size] : []).join(' '), details: w.slice(keep).join(' '), price: price.replace(/^0+/, ''), cat: '', sub: '' };
  };
  var parseList = function (text) {
    var groups = [], g = null;
    var start = function (size, name) { g = { size: size, name: name, items: [], plain: [] }; groups.push(g); };
    N.toEn(text).split(/\r?\n/).forEach(function (raw) {
      var bold = /\*[^*]+\*/.test(raw);
      var s = raw.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu, ' ')
        .replace(/[*_~]/g, ' ').replace(/[\u200E\u200F\u202A-\u202E]/g, '').replace(/\s+/g, ' ').trim();
      var bullet = /^([-–—•▪◦·●○]|\d{1,2}\s*[-.)])\s+/.test(s) || /^[-–—•▪◦·●○]\S/.test(s);
      s = s.replace(/^([-–—•▪◦·●○]+|\d{1,2}\s*[-.)](?=\s))\s*/, '').trim();
      if (!s) return;
      // a price at the end: 2 to 6 digits, maybe with ج / جنيه / ج.م (but «جم» is grams, and «%» is not a price)
      var m = s.match(/^(.*?)[\s:=\-–.]*(\d{2,6})\s*(ج\.\s?م\.?|ج\.?|جنيه|LE|EGP)?$/i), price = '', name = s;
      if (m && m[1].trim() && !/[\/]$/.test(m[1].trim())) { price = m[2]; name = m[1].trim(); }
      if (!price && (bold || /:$/.test(s))) {
        var t = s.replace(/:$/, '').trim();
        if (SIZE_ONLY.test(t)) start(sizeText(t), '');
        else start('', t.replace(/\d+(\.\d+)?\s*%/g, '').replace(/\s+/g, ' ').trim());
        return;
      }
      if (!g) start('', '');
      if (price || bullet) {
        if (SIZE_ONLY.test(name)) g.items.push(splitDesc(g.name, sizeText(name), price));
        else g.items.push(splitDesc(name, g.size, price));
      } else if (!/%|:$/.test(s)) g.plain.push(s);
    });
    // a part of the list with no prices and no «-» lines: its plain lines are the products (a list with no prices)
    var out = [];
    groups.forEach(function (x) {
      (x.items.length ? x.items : x.plain.map(function (p) { return splitDesc(p, x.size, ''); })).forEach(function (it) { if (it.desc) out.push(it); });
    });
    return out;
  };
  var catOf = function (n) { return S.cats.filter(function (c) { return c.n === n; })[0]; };
  // what one box still misses ('' when it is complete)
  var boxProblem = function (it) {
    var w = N.words(it.desc), cat = catOf(it.cat);
    if (!w) return 'اكتبي وصف المنتج';
    if (w > 7) return 'الوصف أطول من 7 كلمات. انقلي الباقي للوصف الإضافي';
    if (it.details.length > 200) return 'الوصف الإضافي أطول من 200 حرف';
    if (!cat) return 'اختاري الفئة الرئيسية';
    if (cat.subs.length && cat.subs.indexOf(it.sub) < 0) return 'اختاري الفئة الفرعية';
    if (N.hasPhone(it.desc) || N.hasPhone(it.details)) return PHONE_MSG;
    return '';
  };
  // the first thing still missing, as {i: product number, msg}
  var bulkState = function () {
    var items = S.bulk.items;
    for (var i = 0; i < items.length; i++) { var m = boxProblem(items[i]); if (m) return { i: i, msg: m }; }
    return null;
  };
  // after a change in the box that shows the red line: the line changes, or goes when the box is complete
  var recheckBox = function (i) {
    var b = S.bulk; if (!b.bad || b.bad.i !== i) return;
    var m = boxProblem(b.items[i]), el = document.getElementById('bbad');
    if (m) { b.bad.msg = m; if (el) el.textContent = m; } else { b.bad = null; if (el) el.remove(); }
  };
  var catOptions = function (sel, first) {
    return '<option value="">' + first + '</option>' + S.cats.map(function (c) { return '<option' + (c.n === sel ? ' selected' : '') + '>' + esc(c.n) + '</option>'; }).join('');
  };
  var bulkBox = function (it, i) {
    var cat = catOf(it.cat), subs = cat ? cat.subs : [], w = N.words(it.desc), bad = S.bulk.bad && S.bulk.bad.i === i;
    return '<div class="col" id="bx_' + i + '" style="position:relative;gap:8px;padding:12px 12px 12px;border:2.5px solid var(--p);border-radius:16px;background:#fff">' +
      '<button type="button" data-act="bdel" data-i="' + i + '" aria-label="مسح المنتج من القائمة" style="position:absolute;top:-12px;left:-10px;width:30px;height:30px;border-radius:50%;border:2px solid var(--p);background:#fff;color:var(--p);font-size:17px;font-weight:700;line-height:1;display:flex;align-items:center;justify-content:center;padding:0">✕</button>' +
      '<div class="row" style="gap:8px;align-items:stretch">' +
      '<input type="text" class="inp' + (w > 7 ? ' bad' : '') + '" data-bd="' + i + '" value="' + esc(it.desc) + '" placeholder="وصف المنتج" aria-label="وصف المنتج" style="flex:1;min-width:0;min-height:44px;padding:0 10px;font-weight:700">' +
      '<div class="row inp" style="width:92px;flex-shrink:0;min-height:44px;gap:2px;padding:0 8px"><input type="text" inputmode="numeric" data-bp="' + i + '" value="' + esc(it.price) + '" placeholder="السعر" aria-label="السعر" style="flex:1;min-width:0;border:none;outline:none;background:transparent;font-size:16px;padding:0"><span style="font-size:13.5px;color:var(--mut2)">ج</span></div></div>' +
      '<span class="hint" id="bw_' + i + '" style="margin-top:-4px;' + (w > 7 ? 'color:var(--red);font-weight:700' : '') + '">' + w + '/7 كلمات</span>' +
      '<textarea class="inp" data-bx="' + i + '" rows="1" placeholder="وصف إضافي (عدد أو وزن أو مقاس أو حسب الطلب)" aria-label="وصف إضافي" style="min-height:40px;padding:8px 10px;font-size:15px;resize:none;overflow:hidden">' + esc(it.details) + '</textarea>' +
      '<select class="inp" data-bcat="' + i + '" aria-label="الفئة الرئيسية" style="min-height:42px' + (cat ? '' : ';color:var(--red);font-weight:700') + '">' + catOptions(it.cat, 'اختيار الفئة الرئيسية') + '</select>' +
      (cat && !subs.length ? '' : '<select class="inp" data-bsub="' + i + '" aria-label="الفئة الفرعية" style="min-height:42px' + (cat && !it.sub ? ';color:var(--red);font-weight:700' : '') + '"' + (cat ? '' : ' disabled') + '><option value="">اختيار الفئة الفرعية</option>' +
        subs.map(function (x) { return '<option' + (x === it.sub ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>') +
      (bad ? '<span class="err" id="bbad">' + esc(S.bulk.bad.msg) + '</span>' : '') + '</div>';
  };
  var screenBulk = function () {
    var b = S.bulk;
    if (b.step === 'paste') {
      return '<section class="screen">' + bar('إضافة قائمة منتجات', 'كل منتج في سطر، والسعر في آخر السطر', '', 'leave') +
        '<div class="scroll" id="sc" style="padding:14px 20px 20px">' +
        '<div style="background:#F3ECFB;border-radius:12px;padding:10px 12px;font-size:15px;line-height:1.8;color:#3A2F45">انسخي قائمة منتجاتك والصقيها هنا، وبعدين اضغطي «إدخال البيانات».<br>المنتجات هتتحفظ <b>غير متوفرة</b> لحد ما تضيفي صورة لكل منتج من «منتجاتي».</div>' +
        '<textarea id="btext" class="inp" rows="14" placeholder="مثال:&#10;لانشون لحم ساده 120&#10;لانشون بيف 120&#10;برجر لحم نص كيلو 250">' + esc(b.text) + '</textarea>' +
        (b.err ? '<span class="err">' + b.err + '</span>' : '') +
        '<button type="button" class="btn p big full" id="bparse" data-act="bparse"' + (b.text.trim() ? '' : ' disabled') + '>إدخال البيانات</button></div></section>';
    }
    // one question screen: the question, the line that helps her answer, نعم / لا, then the list to choose from
    var ask = function (q, label, id, opts, yesAct, err) {
      return '<section class="screen">' + bar('إضافة قائمة منتجات', 'لقينا ' + b.items.length + ' منتج', '', 'leave') +
        '<div class="scroll" id="sc" style="padding:24px 20px 20px;gap:16px">' +
        '<p class="ttl" style="font-size:21px;line-height:1.6;text-align:center;margin:8px 0 0">' + q + '</p>' +
        '<p style="margin:0;font-size:17px;font-weight:700;line-height:1.7;text-align:center;color:var(--red)">افتحي القائمة وشوفي الفئات عشان تتأكدي من إجابتك</p>' +
        '<div class="row" style="gap:12px"><button type="button" class="btn w big full" data-act="' + yesAct + '" data-v="1">نعم</button>' +
        '<button type="button" class="btn w big full" data-act="' + yesAct + '" data-v="0">لا</button></div>' +
        '<label for="' + id + '" style="font-size:16px;font-weight:700;margin-top:6px">' + label + '</label>' +
        '<select id="' + id + '" class="inp">' + opts + '</select>' +
        (err ? '<span class="err" style="font-size:15px">' + err + '</span>' : '') +
        '<button type="button" class="btn w full" data-act="' + (yesAct === 'bsame' ? 'bback' : 'baskback') + '">› الرجوع للشاشة السابقة</button>' +
        '</div></section>';
    };
    if (b.step === 'wait') {
      return '<section class="screen">' + bar('إضافة قائمة منتجات', 'لقينا ' + b.items.length + ' منتج', '', 'leave') +
        '<div class="scroll" style="align-items:center;justify-content:center"><div class="spin" role="status" aria-label="جاري التجهيز"></div></div></section>';
    }
    if (b.step === 'ask') {
      return ask('هل كل المنتجات في فئة رئيسية واحدة؟', 'الفئة الرئيسية', 'bcatall', catOptions(b.cat, 'اختيار الفئة الرئيسية'), 'bsame',
        b.same === true && !b.cat ? 'اختاري الفئة الرئيسية من القائمة الأول' : '');
    }
    if (b.step === 'asksub') {
      return ask('هل كل المنتجات في فئة فرعية واحدة؟', 'الفئة الفرعية', 'bsuball',
        '<option value="">اختيار الفئة الفرعية</option>' + catOf(b.cat).subs.map(function (x) { return '<option' + (x === b.sub ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''),
        'bsamesub', b.sameSub === true && !b.sub ? 'اختاري الفئة الفرعية من القائمة الأول' : '');
    }
    return '<section class="screen">' + bar('إكملي البيانات (' + b.items.length + ')', '<span style="font-size:15.5px;line-height:1.6">اختاري الفئة الفرعية وأكملي البيانات</span>', '', 'leave') +
      '<div class="scroll" id="sc" style="padding:18px 20px 24px;gap:18px">' +
      '<div class="row" style="gap:10px"><button type="button" class="btn w full" data-act="bbacklist" style="font-size:15px;line-height:1.4;padding:6px 8px">› الرجوع لإدخال قائمة المنتجات</button>' +
      '<button type="button" class="btn w" data-act="bstep" style="flex:0 0 auto;padding:0 16px">› الرجوع</button></div>' +
      b.items.map(bulkBox).join('') +
      '<button type="button" class="btn p big full" data-act="bsend">إدخال المنتجات (' + b.items.length + ')</button></div></section>';
  };
  var sendBulk = function () {
    var b = S.bulk;
    var items = b.items.map(function (it) {
      var cat = catOf(it.cat);
      return { desc: N.toEn(it.desc.trim()).replace(/\s+/g, ' '), details: it.details.trim(), price: N.toEn(it.price).replace(/[^0-9]/g, '').replace(/^0+/, ''), cat: it.cat, sub: cat.subs.length ? it.sub : '' };
    });
    var sending = N.modal('<div class="col center" style="align-items:center;gap:14px"><div class="spin"></div><p class="ttl">جاري إدخال ' + items.length + ' منتج…</p><p class="sub">ما تقفليش الصفحة لحد ما يخلص</p></div>', []);
    // sent in parts of 50; each part has its own number, so sending it again never adds it twice
    var parts = [];
    for (var i = 0; i < items.length; i += 50) parts.push(items.slice(i, i + 50));
    var added = 0;
    var next = function (k) {
      if (k >= parts.length) return Promise.resolve();
      return call('t.bulk', { items: parts[k], req: b.req + '-' + k }, 90000).then(function (r) {
        if (r && r.err === 'link') throw new Error('link');
        if (!r || !r.ok) throw new Error(r && r.err);
        added += r.count;
        return next(k + 1);
      });
    };
    next(0).then(function () {
      S.bulk = null;
      return reload().catch(function () { }).then(function () {
        sending();
        S.screen = 'home'; render();
        // green message; a touch anywhere closes it and leaves her on the home page
        var g = document.createElement('div');
        g.id = 'bdone';
        g.setAttribute('role', 'alert');
        g.style.cssText = 'position:fixed;inset:0;z-index:60;background:#1F8A4C;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:32px;text-align:center';
        g.innerHTML = '<div style="width:72px;height:72px;border-radius:50%;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
          '<p style="margin:0;font-size:26px;font-weight:700">اتضاف ' + added + ' منتج</p>' +
          '<p style="margin:0;font-size:19px;font-weight:600;line-height:1.8">باقي تضيفي صور المنتجات</p>' +
          '<p style="margin:18px 0 0;font-size:20px;font-weight:700;line-height:1.7">المسي الشاشة عشان تروحي لـ «منتجاتي» وتضيفي الصور</p>' +
          // a finger touching, gently tapping
          '<svg class="tapme" width="64" height="74" viewBox="0 -4 24 28" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M10 9.5V4a2 2 0 0 0-4 0v10"/><path d="M10 9.5V9a2 2 0 0 1 4 0v1"/><path d="M14 10a2 2 0 0 1 4 0v1"/>' +
          '<path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>' +
          '<path d="M5 .2a4.2 4.2 0 0 1 6 0" opacity=".75"/><path d="M3 -2.2a7 7 0 0 1 10 0" opacity=".45"/></svg>';
        g.addEventListener('click', function () { g.remove(); S.screen = 'list'; render(); });
        document.body.appendChild(g);
      });
    }).catch(function (e) {
      sending();
      if (e && e.message === 'link') return stopped();
      N.modal('<p class="ttl center">ما قدرناش ندخل المنتجات</p><p class="sub center">غالباً الإنترنت ضعيف. القائمة لسه موجودة، ومفيش منتج هيتضاف مرتين.</p>', [
        { t: 'إعادة المحاولة', c: 'p', f: sendBulk },
        { t: 'إلغاء', c: 'w' }
      ]);
    });
  };

  // a half-second wait (a spinner) between the list questions, so she sees her answer was taken
  var bWait = function (next) {
    S.bulk.step = 'wait'; render();
    setTimeout(function () { if (S.bulk && S.bulk.step === 'wait') { S.bulk.step = next; render(); } }, 500);
  };
  var bMain = function () {
    var b = S.bulk;
    b.items.forEach(function (it) { it.cat = b.cat; it.sub = ''; });
    b.prev = 'ask'; b.sameSub = null; b.sub = ''; b.mainYes = true; b.subYes = false;
    bWait(catOf(b.cat).subs.length ? 'asksub' : 'rows');
  };
  var bSub = function () {
    var b = S.bulk;
    b.items.forEach(function (it) { it.sub = b.sub; });
    b.prev = 'asksub'; b.subYes = true;
    bWait('rows');
  };

  // ----- Naii Flash -----
  var screenFlash = function () {
    var fc = flashCode();
    var eligible = sorted().filter(function (p) { return p.avail && p.show && p.price && !p.from; });
    var top = '';
    if (S.flashClosed) top += '<div class="note" style="background:#FDECEA;border:1px solid #E8A39E;color:#8A1F17;border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.7">ناي فلاش مقفول من الإدارة دلوقتي. تقدري تضيفي عرضك عادي، وهيظهر للعميلات لما الإدارة تفتح ناي فلاش.</div>';
    if (S.offer) {
      var op = S.products.filter(function (p) { return p.code === fc; })[0] || { desc: '' };
      top += '<div class="card col" style="border:2px solid var(--flash);background:#FDF2F8;gap:6px"><div style="font-size:15px;font-weight:700;color:var(--flash);display:flex;align-items:center;gap:4px">' + N.icons.bolt + 'ناي فلاش النهارده</div>' +
        '<p style="margin:0;font-size:15px;font-weight:700">' + esc(op.desc) + ' <span class="pill">' + esc(fc) + '</span></p>' +
        '<div class="row" style="align-items:baseline"><span class="strike">' + S.offer.old + ' جنيه</span><span style="font-size:13.5px;color:var(--red);font-weight:700" dir="ltr">-' + S.offer.disc + '%</span><span style="font-size:18px;font-weight:700;color:var(--pd)">' + S.offer.price + ' جنيه</span></div>' +
        '<span class="hint">ظاهر في الكتالوج لحد الساعة 12 بالليل</span><button type="button" class="btn wred sm" data-act="fcancel" style="align-self:flex-start">إلغاء من ناي فلاش</button></div>';
    } else top += '<div class="note" style="background:#F3ECFB;border-radius:12px;padding:8px 12px;font-size:13.5px;line-height:1.6;color:#3A2F45">اختاري منتج واحد بس للنهارده، واختاري نسبة الخصم. العرض بينتهي لوحده الساعة 12 بالليل.</div>';
    var items = eligible.filter(function (p) { return p.code !== fc; }).map(function (p) {
      var locked = !!S.offer, cool = p.raisedToday && !locked;
      var d = S.flashPick[p.code] || '', after = d ? Math.floor(+p.price * (100 - d) / 100) + ' جنيه' : '';
      return '<div class="card framed col" style="gap:8px' + (cool ? ';border-color:#C9C4CF' : '') + '"><div class="row" style="gap:10px;align-items:flex-start' + (cool ? ';opacity:.55' : '') + '">' + thumb(p, 64) +
        '<div class="col" style="flex:1;min-width:0;gap:2px"><p style="margin:0;font-size:15px;font-weight:700;line-height:1.5">' + esc(p.desc) + '</p><div class="row" style="flex-wrap:wrap"><span style="font-size:14px">السعر الحالي: <b>' + esc(p.price) + ' جنيه</b></span><span class="pill">' + esc(p.code) + '</span></div></div></div>' +
        (cool ? '<div style="font-size:15px;color:#3A3935;background:#F1EFF3;border-radius:10px;padding:8px 10px;line-height:1.7">لقد رفعتي سعر المنتج النهاردة. تقدري تضيفيه لناي فلاش بعد الساعة 12 بالليل وهيظهر للعميلات طول اليوم في ناي فلاش بسعر الخصم بكره.</div>' :
          '<div class="row" style="gap:6px' + (locked ? ';opacity:.6' : '') + '"><span style="font-size:14px;font-weight:700">الخصم</span><select class="inp" data-disc="' + esc(p.code) + '" aria-label="نسبة الخصم" style="width:96px;min-height:44px;padding:0 6px"' + (locked ? ' disabled' : '') + '>' +
          (locked ? '<option></option>' : '<option value="">اختاري</option>' + DISCOUNTS.map(function (x) { return '<option value="' + x + '"' + (+d === x ? ' selected' : '') + '>' + x + '%</option>'; }).join('')) + '</select>' +
          '<div style="flex:1;min-height:44px;border-radius:10px;background:#F3ECFB;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;color:var(--pd);border:1.5px dashed #B9A3D9">' + (locked ? '' : after) + '</div>' +
          '<button type="button" class="btn sm" data-act="fgo" data-code="' + esc(p.code) + '"' + (locked ? ' disabled' : '') + ' style="background:var(--flash);color:#fff;font-size:14px;padding:0 10px;gap:4px">' + N.icons.bolt + 'ناي فلاش</button></div>' +
          (S.flashErr[p.code] ? '<div class="err" style="font-size:15px">اختاري نسبة الخصم الأول</div>' : '')) + '</div>';
    }).join('');
    if (!eligible.length) items = '<div class="empty"><p class="muted" style="font-size:15px;line-height:1.7">مفيش منتجات تنفع لناي فلاش دلوقتي. لازم المنتج يكون متوفر وليه سعر ظاهر.</p></div>';
    return '<section class="screen">' + bar(N.icons.bolt.replace('16', '22').replace('16', '22') + 'ناي فلاش', 'منتجاتك اللي ليها سعر ومتوفرة', 'var(--flash)') + '<div class="scroll" id="sc" style="padding:14px 20px 24px">' + top + items + '</div></section>';
  };

  // ------------- render -------------
  var render = function () {
    var html = S.screen === 'form' ? screenForm() : S.screen === 'list' ? screenList() : S.screen === 'flash' ? screenFlash() : S.screen === 'bulk' ? screenBulk() : S.screen === 'ocr' ? screenOcr() : screenHome();
    view.innerHTML = html;
    var sc = document.getElementById('sc');
    if (sc) N.downArrow(sc);
    if (S.screen === 'form') {
      refreshForm();
      ['fdesc', 'fdet'].forEach(function (id) { var t = document.getElementById(id); if (t && t.scrollHeight > t.clientHeight) t.style.height = t.scrollHeight + 2 + 'px'; });
    }
    // the extra description boxes grow to show all their words (and the whole hint when empty)
    if (S.screen === 'bulk') Array.prototype.forEach.call(view.querySelectorAll('[data-bx]'), function (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; });
  };
  var keepRender = function () {
    var sc = document.getElementById('sc'), top = sc ? sc.scrollTop : 0;
    render();
    sc = document.getElementById('sc'); if (sc) sc.scrollTop = top;
  };
  var reload = function () {
    return call('t.me').then(function (r) {
      if (r && r.err === 'link') { stopped(); throw new Error('link'); }
      if (!r || !r.ok) throw new Error('bad');
      useMe(r);
      try { localStorage.setItem('naii_t', JSON.stringify({ k: KEY.slice(0, 8), r: r })); } catch (e) { }
    });
  };
  var useMe = function (r) { S.me = r.t; S.cats = r.cats; S.products = r.products; S.offer = r.offer; S.flashClosed = r.flashClosed; };
  var updateLocal = function (code, f) { S.products.forEach(function (p) { if (p.code === code) f(p); }); };

  S.drafts = {};
  N.delegate(app, {
    home: function () { S.screen = 'home'; S.flashErr = {}; render(); },
    leave: function () {
      var listLeft = S.bulk && S.bulk.text.trim();
      if ((S.form && S.form.dirty) || listLeft) {
        N.modal('<p class="ttl">' + (listLeft ? 'القائمة لسه ما اتضافتش. تخرجي من غير إضافة؟' : 'عندك تغييرات ما اتحفظتش. تخرجي من غير حفظ؟') + '</p>', [
          { t: listLeft ? 'نعم، أخرج بدون إضافة' : 'نعم، أخرج بدون حفظ', c: 'red', f: function () { S.form = null; S.bulk = null; S.ocr = null; S.screen = 'home'; render(); } },
          { t: 'إلغاء الخروج', c: 'w' }
        ]);
      } else { S.form = null; S.bulk = null; S.ocr = null; S.screen = 'home'; render(); }
    },
    'new': function () { S.form = newForm(); S.screen = 'form'; render(); },
    bulk: function () { S.bulk = { step: 'paste', text: '', items: [], err: '', req: '', same: null, cat: '', sameSub: null, sub: '', prev: '', bad: null }; S.screen = 'bulk'; render(); },
    bparse: function () {
      var b = S.bulk, items = parseList(b.text);
      if (!items.length) { b.err = 'ما لقيناش منتجات في النص. اتأكدي إن كل منتج في سطر لوحده.'; return keepRender(); }
      if (items.length > 100) { b.err = 'القائمة فيها ' + items.length + ' منتج. الحد 100 منتج في المرة. قسّميها على مرتين.'; return keepRender(); }
      // each new reading of the list is a new send
      b.err = ''; b.items = items; b.step = 'ask'; b.same = null; b.cat = ''; b.sameSub = null; b.sub = ''; b.prev = ''; b.bad = null;
      b.req = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      render();
    },
    // نعم with a main category chosen → a short wait, then the sub category question (or the boxes when it has none)
    bsame: function (el) {
      var b = S.bulk;
      // لا: the boxes get empty categories, unless she already chose them box by box after an earlier لا
      if (el.getAttribute('data-v') === '0') { b.same = false; b.prev = 'ask'; if (b.mainYes) b.items.forEach(function (it) { it.cat = ''; it.sub = ''; }); b.mainYes = false; return bWait('rows'); }
      b.same = true;
      if (!b.cat) return keepRender();
      bMain();
    },
    bsamesub: function (el) {
      var b = S.bulk;
      if (el.getAttribute('data-v') === '0') { b.sameSub = false; b.prev = 'asksub'; if (b.subYes) b.items.forEach(function (it) { it.sub = ''; }); b.subYes = false; return bWait('rows'); }
      b.sameSub = true;
      if (!b.sub) return keepRender();
      bSub();
    },
    baskback: function () { var b = S.bulk; b.step = 'ask'; b.same = null; b.sameSub = null; render(); },
    bback: function () { S.bulk.step = 'paste'; S.bulk.bad = null; render(); },
    // back to the paste screen from the boxes: what she changed in the boxes is lost, so ask first
    bbacklist: function () {
      N.modal('<p class="ttl">هل أنتِ متأكدة؟</p><p class="sub">البيانات اللي هنا سيتم إلغاءها</p>', [
        { t: 'تأكيد', c: 'red', f: function () { var b = S.bulk; b.step = 'paste'; b.bad = null; b.same = null; b.sameSub = null; render(); } },
        { t: 'لا', c: 'w' }
      ]);
    },
    // one step back: to the question she answered last; what she wrote in the boxes stays
    bstep: function () { var b = S.bulk; b.step = b.prev || 'ask'; b.bad = null; if (b.step === 'ask') { b.same = null; } else { b.sameSub = null; } render(); },
    bdel: function (el) {
      var b = S.bulk, i = +el.getAttribute('data-i'), it = b.items[i];
      N.modal('<p class="ttl">طلبتي مسح «' + esc(it.desc) + '» من القائمة</p>', [
        { t: 'نعم، تأكيد الإلغاء', c: 'red', f: function () {
          b.items.splice(i, 1); b.bad = null;
          if (!b.items.length) { b.step = 'paste'; b.err = 'مسحتي كل المنتجات. الصقي القائمة تاني.'; }
          keepRender();
        } },
        { t: 'لا', c: 'w' }
      ]);
    },
    bsend: function () {
      var b = S.bulk, bad = bulkState();
      b.bad = bad;
      if (bad) {
        keepRender();
        var box = document.getElementById('bx_' + bad.i);
        if (box) box.scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
      sendBulk();
    },
    needphoto: function (el) { S.needPhoto = el.getAttribute('data-code'); keepRender(); },
    list: function () { S.screen = 'list'; render(); },
    flash: function () { S.screen = 'flash'; render(); },
    edit: function (el) { var p = S.products.filter(function (x) { return x.code === el.getAttribute('data-code'); })[0]; if (!p) return; S.form = newForm(p); S.screen = 'form'; render(); },
    // the photo fills the screen; a tap anywhere on it closes it
    zoom: function (el) {
      var src = el.getAttribute('data-src');
      if (!src) return;
      var lay = document.createElement('div');
      lay.setAttribute('style', 'position:fixed;inset:0;z-index:999;background:rgba(20,14,28,.94);display:flex;align-items:center;justify-content:center;padding:12px;cursor:zoom-out');
      lay.innerHTML = '<img src="' + esc(src) + '" alt="صورة المنتج" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:8px">';
      lay.addEventListener('click', function () { lay.remove(); });
      document.body.appendChild(lay);
    },
    ocrOpen: function () { S.ocr = { page: null, prod: null, err: '' }; S.screen = 'ocr'; render(); },
    ocrBack: function () { S.ocr = null; S.screen = 'form'; render(); },
    ocrPageGal: function () { pickOcr('page', false); },
    ocrPageCam: function () { pickOcr('page', true); },
    ocrProdGal: function () { pickOcr('prod', false); },
    ocrProdCam: function () { pickOcr('prod', true); },
    cam: function () { pickPhoto(true); },
    gal: function () { pickPhoto(false); },
    save: saveProduct,
    avail: function (el) {
      var code = el.getAttribute('data-code'), p = S.products.filter(function (x) { return x.code === code; })[0], on = !p.avail;
      el.disabled = true;
      run('t.avail', { code: code, on: on }, function () {
        updateLocal(code, function (x) { x.avail = on; });
        if (!on && flashCode() === code) S.offer = null;
        keepRender();
        N.toast(on ? 'المنتج رجع ظاهر في الكتالوج' : 'تم إخفاء المنتج. سيكون موجود في أسفل هذه القائمة');
      }).then(function () { el.disabled = false; });
    },
    show: function (el) {
      var code = el.getAttribute('data-code'), p = S.products.filter(function (x) { return x.code === code; })[0], on = !p.show;
      el.disabled = true;
      run('t.show', { code: code, on: on }, function () {
        updateLocal(code, function (x) { x.show = on; });
        keepRender();
        N.toast(on ? 'السعر هيظهر في الكتالوج (' + code + ')' : 'السعر اختفى من الكتالوج (' + code + ')');
      }, function (r) { el.disabled = false; N.toastErr(r && r.err === 'flash' ? 'المنتج في ناي فلاش النهارده' : GENERIC); });
    },
    price: function (el) {
      var code = el.getAttribute('data-code'), p = S.products.filter(function (x) { return x.code === code; })[0];
      var v = N.toEn(S.drafts[code] || '').replace(/[^0-9]/g, '').replace(/^0+/, '');
      if (!v) return;
      var first = !p.price;
      N.modal('<p class="ttl">' + (first ? 'لقد طلبتي إدخال السعر «' + v + ' جنيه» لأول مرة. هل أنتِ متأكدة؟' : 'لقد طلبتي تحديث السعر إلى «' + v + ' جنيه». هل أنتِ متأكدة؟') + '</p>' +
        '<p class="sub">المنتج <span dir="ltr" style="color:var(--p)">' + esc(code) + '</span>. ' + (first ? 'المنتج لسه من غير سعر، والسعر هيظهر للعميلات في الكتالوج.' : 'السعر الحالي ' + esc(p.price) + ' جنيه، والجديد هيظهر للعميلات في الكتالوج.') + '</p>', [
        { t: 'متأكدة، حدث السعر', c: 'p', f: function () {
          run('t.price', { code: code, price: v }, function (r) {
            updateLocal(code, function (x) { x.price = r.price; x.raisedToday = r.raisedToday; });
            delete S.drafts[code]; keepRender();
            N.toast('تم تحديث سعر ' + code + ' في الكتالوج: ' + r.price + ' جنيه');
          });
        } },
        { t: 'إلغاء', c: 'w' }
      ]);
    },
    del: function (el) {
      var code = el.getAttribute('data-code');
      N.modal('<p class="ttl">متأكدة إنك عايزة تحذفي المنتج <span dir="ltr" style="color:var(--p)">' + esc(code) + '</span>؟</p><p class="sub">الحذف نهائي ومش هيرجع، وكوده مش هيتستخدم تاني. لو عايزة تخفيه بس، خليه «غير متوفر».</p>', [
        { t: 'نعم، حذف نهائي', c: 'red', f: function () {
          run('t.del', { code: code }, function () {
            S.products = S.products.filter(function (x) { return x.code !== code; });
            if (flashCode() === code) S.offer = null;
            keepRender(); N.toast('تم حذف المنتج ' + code);
          });
        } },
        { t: 'اخفيه بس (غير متوفر)', c: 'w', f: function () {
          run('t.avail', { code: code, on: false }, function () {
            updateLocal(code, function (x) { x.avail = false; });
            if (flashCode() === code) S.offer = null;
            keepRender(); N.toast('تم إخفاء المنتج. سيكون موجود في أسفل هذه القائمة');
          });
        } },
        { t: 'إلغاء', c: 'w' }
      ]);
    },
    fgo: function (el) {
      var code = el.getAttribute('data-code'), d = +(S.flashPick[code] || 0);
      if (!d) { S.flashErr = {}; S.flashErr[code] = true; keepRender(); return; }
      S.flashErr = {};
      var p = S.products.filter(function (x) { return x.code === code; })[0], np = Math.floor(+p.price * (100 - d) / 100);
      N.modal('<p class="ttl" style="color:var(--flash)">تأكيد ناي فلاش</p><p style="font-size:15px;font-weight:700">' + esc(p.desc) + ' <span class="pill">' + esc(code) + '</span></p>' +
        '<div class="row" style="align-items:baseline"><span class="strike">' + esc(p.price) + ' جنيه</span><span style="color:var(--red);font-weight:700" dir="ltr">-' + d + '%</span></div>' +
        '<p style="font-size:18px">السعر الجديد: <b style="color:var(--pd)">' + np + ' جنيه</b></p><p class="sub">العرض هيظهر للعميلات دلوقتي، وهينتهي الساعة 12 بالليل.</p>', [
        { t: 'نعم، متأكدة', c: 'p', f: function () {
          run('t.flash', { code: code, disc: d }, function (r) { S.offer = r.offer; S.flashPick = {}; keepRender(); N.toast('المنتج دخل ناي فلاش لحد الساعة 12 بالليل'); },
            function (r) { N.toastErr(r && r.err === 'raised' ? 'لقد رفعتي سعر المنتج النهاردة. تقدري تضيفيه لناي فلاش بعد الساعة 12 بالليل.' : r && r.err === 'has' ? 'عندك منتج في ناي فلاش النهارده بالفعل' : GENERIC); reload().then(keepRender); });
        } },
        { t: 'إلغاء', c: 'w' }
      ]);
    },
    fcancel: function () {
      var o = S.offer, p = S.products.filter(function (x) { return x.code === o.code; })[0] || { desc: '' };
      N.modal('<p class="ttl">إلغاء من ناي فلاش</p><p style="font-size:15px;font-weight:700">' + esc(p.desc) + ' <span class="pill">' + esc(o.code) + '</span></p>' +
        '<div class="row" style="align-items:baseline"><span class="strike">' + o.old + ' جنيه</span><span style="color:var(--red);font-weight:700" dir="ltr">-' + o.disc + '%</span><b style="color:var(--pd)">' + o.price + ' جنيه</b></div>' +
        '<p class="sub">المنتج هيخرج من ناي فلاش دلوقتي، ويفضل في قسمه بسعره العادي ' + o.old + ' جنيه.</p>', [
        { t: 'نعم، متأكدة', c: 'red', f: function () { run('t.flashCancel', {}, function () { S.offer = null; keepRender(); N.toast('المنتج خرج من ناي فلاش'); }); } },
        { t: 'رجوع', c: 'w' }
      ]);
    }
  });
  app.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'fdesc' || t.id === 'fdet') {
      var v = N.toEn(t.value); if (v !== t.value) { var pos = t.selectionStart; t.value = v; t.setSelectionRange(pos, pos); }
      if (t.id === 'fdesc') S.form.desc = v; else S.form.details = v;
      S.form.dirty = true; refreshForm();
    }
    if (t.id === 'fprice') {
      var fv = N.toEn(t.value).replace(/[^0-9]/g, '').slice(0, 6);
      if (fv !== t.value) t.value = fv;
      S.form.price = fv; S.form.dirty = true; refreshForm();
      var fp = document.getElementById('fromp'); if (fp) fp.textContent = fv || '…';
    }
    // pasted or typed list: Arabic digits become English at once, on screen too
    if (t.id === 'btext') { var bv = N.toEn(t.value); if (bv !== t.value) { var bp = t.selectionStart; t.value = bv; t.setSelectionRange(bp, bp); } S.bulk.text = bv; document.getElementById('bparse').disabled = !t.value.trim(); }
    if (t.hasAttribute('data-bd') || t.hasAttribute('data-bp') || t.hasAttribute('data-bx')) {
      var bi = +(t.getAttribute('data-bd') || t.getAttribute('data-bp') || t.getAttribute('data-bx')), it = S.bulk.items[bi];
      if (t.hasAttribute('data-bp')) { var pv = N.toEn(t.value).replace(/[^0-9]/g, '').slice(0, 6); if (pv !== t.value) t.value = pv; it.price = pv; }
      else {
        var dv = N.toEn(t.value); if (dv !== t.value) { var dp = t.selectionStart; t.value = dv; t.setSelectionRange(dp, dp); }
        if (t.hasAttribute('data-bx')) { it.details = dv; t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }
        else {
          it.desc = dv;
          var bw = N.words(dv), wl = document.getElementById('bw_' + bi);
          wl.textContent = bw + '/7 كلمات'; wl.style.color = bw > 7 ? 'var(--red)' : ''; wl.style.fontWeight = bw > 7 ? '700' : '';
          t.classList.toggle('bad', bw > 7);
        }
      }
      recheckBox(bi);
    }
    if (t.hasAttribute('data-price')) {
      var code = t.getAttribute('data-price'), val = N.toEn(t.value).replace(/[^0-9]/g, '');
      if (val !== t.value) t.value = val;
      S.drafts[code] = val;
      var p = S.products.filter(function (x) { return x.code === code; })[0];
      var btn = t.closest('.card').querySelector('[data-act="price"]');
      btn.disabled = !(val && +val > 0 && val.replace(/^0+/, '') !== String(p.price));
    }
  });
  app.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'fcat') { S.form.cat = t.value; S.form.sub = ''; S.form.dirty = true; var fc = catOf(t.value); if (!fc || !fc.from) S.form.from = false; keepRender(); }
    if (t.id === 'ffrom') { S.form.from = t.checked; S.form.dirty = true; keepRender(); }
    if (t.id === 'fsub') { S.form.sub = t.value; S.form.dirty = true; refreshForm(); }
    if (t.id === 'bcatall') { S.bulk.cat = t.value; if (S.bulk.same === true && t.value) bMain(); else keepRender(); }
    if (t.id === 'bsuball') { S.bulk.sub = t.value; if (S.bulk.sameSub === true && t.value) bSub(); else keepRender(); }
    if (t.hasAttribute('data-bcat')) { var cn = +t.getAttribute('data-bcat'), ci = S.bulk.items[cn]; ci.cat = t.value; ci.sub = ''; recheckBox(cn); keepRender(); }
    // «اختيار الفئة الفرعية» shows in red until she picks one
    if (t.hasAttribute('data-bsub')) { var sn = +t.getAttribute('data-bsub'); S.bulk.items[sn].sub = t.value; t.style.color = t.value ? '' : 'var(--red)'; t.style.fontWeight = t.value ? '' : '700'; recheckBox(sn); }
    if (t.hasAttribute('data-disc')) { S.flashPick[t.getAttribute('data-disc')] = t.value; S.flashErr = {}; keepRender(); }
  });
  window.addEventListener('beforeunload', function (e) { if (((S.screen === 'form' || S.screen === 'ocr') && S.form && S.form.dirty) || (S.screen === 'bulk' && S.bulk && S.bulk.text.trim())) { e.preventDefault(); e.returnValue = ''; } });

  // ------------- start: logo screen until her data arrives, at least 1 second -------------
  // a different link pasted into the same tab: start again with it
  window.addEventListener('hashchange', function () { if (location.hash.replace(/^#/, '') !== KEY) location.reload(); });
  if (!KEY || KEY.length < 10) { stopped(); return; }
  var t0 = Date.now(), shown = false;
  // her last data, kept on her phone, shows after the logo second while the fresh data is on its way
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem('naii_t') || 'null'); } catch (e) { }
  if (saved && saved.k === KEY.slice(0, 8) && saved.r) {
    setTimeout(function () { if (!shown && S.screen === 'splash' && !S.me) { useMe(saved.r); shown = true; S.screen = 'home'; render(); } }, 1000);
  }
  var bg = function () {
    try { navigator.sendBeacon(API_URL, new Blob([JSON.stringify({ a: 'stats', ev: [['tenant_open', S.me.code, '', '', Date.now()]], vid: 'tenant' })], { type: 'text/plain' })); } catch (e) { }
  };
  reload().then(function () {
    bg();
    if (shown) { if (S.screen === 'home' || S.screen === 'list' || S.screen === 'flash') keepRender(); return; }
    setTimeout(function () { shown = true; S.screen = 'home'; render(); }, Math.max(0, 1000 - (Date.now() - t0)));
  }).catch(function (e) {
    if (e && e.message === 'link') { try { localStorage.removeItem('naii_t'); } catch (x) { } return; }
    if (shown) return N.toastErr('تعذر التحديث. اللي ظاهر هو آخر بيانات اتحفظت. جربي تاني بعد شوية.');
    setTimeout(function () {
      view.innerHTML = '<section class="screen"><div class="empty"><p class="ttl">تعذر التحميل</p><p class="muted">اتأكدي من الإنترنت وجربي تاني.</p><button type="button" class="btn p big" onclick="location.reload()">حاولي مرة أخرى</button></div></section>';
    }, Math.max(0, 1000 - (Date.now() - t0)));
  });
  window.NAII_STARTED = true;
})();
