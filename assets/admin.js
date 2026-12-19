/* Naii Stores — admin pages (opened with the secret admin link: /admin/#code). */
(function () {
  var N = Naii, esc = N.esc;
  var app = document.getElementById('app');
  var view = document.getElementById('view');
  var KEY = location.hash.replace(/^#/, '');
  var S = { screen: 'list', data: null, q: '', form: null, code: '', settings: null, flash: null, codeMsg: '', codeInput: '' };
  var GENERIC = 'حصل خطأ، حاولي مرة أخرى';

  var call = function (a, data) { return N.api(a, Object.assign({ k: KEY }, data || {})); };
  var denied = function () {
    window.NAII_STARTED = true;
    try { localStorage.removeItem('naii_admin'); } catch (e) { }
    view.innerHTML = '<section class="screen"><div class="empty" style="padding:32px"><h1 style="margin:0;font-size:26px;line-height:1.6">هذا الرابط لا يعمل حالياً</h1>' +
      '<p style="margin:0;font-size:18px;color:var(--mut);line-height:1.8">رابط الإدارة الصحيح محفوظ في جدول جوجل، تبويب Settings، سطر admin_url.</p></div></section>';
  };
  var errBox = function (t) { N.modal('<p class="ttl center">' + esc(t || GENERIC) + '</p>', [{ t: 'حسناً', c: 'w' }]); };
  var run = function (a, data, ok, fail) {
    var done = N.busy();
    return call(a, data).then(function (r) {
      done();
      if (r && r.ok) return ok(r);
      if (r && r.err === 'admin') return denied();
      if (fail) return fail(r);
      errBox();
    }).catch(function () { done(); if (fail) fail(null); else errBox(); });
  };
  var green = function (title, sub, extra) {
    N.modal('<div class="col" style="align-items:center;gap:10px;text-align:center"><div style="width:54px;height:54px;border-radius:50%;background:#E8F5EC;display:flex;align-items:center;justify-content:center">' +
      N.icons.check.replace('#7B4FB0', '#2E7D4F') + '</div><p class="ttl" style="color:var(--ok)">' + title + '</p>' + (sub ? '<p style="font-size:13.5px;color:var(--mut)">' + sub + '</p>' : '') + (extra || '') + '</div>', [{ t: 'حسناً', c: 'green' }]);
  };
  /** Copies brand + link. Success message only when copying really worked; otherwise the text for long-press. */
  var copyTenant = function (brand, link, okTitle, okSub) {
    var text = brand + '\n' + link;
    N.copy(text).then(function (ok) {
      if (ok) green(okTitle, okSub);
      else N.modal('<p class="ttl">النسخ ما اشتغلش على الموبايل ده</p><p class="sub">اضغطي على النص مطولاً وإنسخيه:</p><div class="copybox">' + esc(text) + '</div>', [{ t: 'حسناً', c: 'w' }]);
    });
  };

  /** No «·» next to a number here: «· 0» reads like «٥٠». Zero is written «صفر».
      Open: «صفر عروض النهارده», «عرض واحد النهارده», «عرضين النهارده», «3 عروض النهارده», «12 عرض النهارده».
      Closed: «صفر عروض مستخبية», «عرض واحد مستخبي», «عرضين مستخبيين», «3 عروض مستخبية», «12 عرض مستخبي». */
  var offers = function (n, open) {
    n = +n || 0;
    if (open) return (n === 0 ? 'صفر عروض' : n === 1 ? 'عرض واحد' : n === 2 ? 'عرضين' : n <= 10 ? n + ' عروض' : n + ' عرض') + ' النهارده';
    return n === 0 ? 'صفر عروض مستخبية' : n === 1 ? 'عرض واحد مستخبي' : n === 2 ? 'عرضين مستخبيين' : n <= 10 ? n + ' عروض مستخبية' : n + ' عرض مستخبي';
  };
  var bar = function (title, right) {
    return '<div class="bar soft" style="padding:28px 20px 12px"><h1 style="font-size:24px">' + title + '</h1>' + (right || N.homeBtn('list')) + '</div>';
  };

  // ---------------- tenants list ----------------
  var screenList = function () {
    var d = S.data;
    if (!d) return '<section class="screen"><div class="bar soft" style="padding:28px 20px 12px"><h1 style="font-size:24px">إدارة ناي ستورز</h1></div><div class="empty"><div class="spin"></div><p class="muted">جاري التحميل…</p></div></section>';
    var q = S.q.trim().toLowerCase();
    var list = d.tenants.slice().sort(function (a, b) {
      return (a.status === b.status ? 0 : a.status === 'active' ? -1 : 1) || String(a.brand).localeCompare(String(b.brand), 'ar');
    }).filter(function (t) { return !q || String(t.name + ' ' + t.brand + ' ' + t.code).toLowerCase().indexOf(q) >= 0; });
    var fl = d.flash;
    var cards = list.map(function (t) {
      var on = t.status === 'active';
      return '<div class="card framed col" style="gap:10px;opacity:' + (on ? 1 : 0.7) + '"><div class="row" style="gap:12px">' +
        '<button type="button" data-act="open" data-code="' + esc(t.code) + '" class="col" style="flex:1;min-width:0;gap:0;background:none;border:none;padding:0;text-align:right;cursor:pointer">' +
        '<span style="font-size:17px;font-weight:700">' + esc(t.name) + '</span><span style="font-size:13.5px;color:var(--mut)">' + esc(t.brand) + ' · كود <span dir="ltr">' + esc(t.code) + '</span>، ' + (+t.count ? t.count : 'صفر') + ' منتج</span>' +
        '<span style="font-size:13.5px;color:var(--mut2)">الأقسام: ' + (t.cats.length ? esc(t.cats.join('، ')) : 'لسه مفيش منتجات') + '</span></button>' +
        '<span style="font-size:13.5px;font-weight:700;border-radius:999px;padding:2px 10px;background:' + (on ? '#EFE6FA' : '#F8E3DF') + ';color:' + (on ? 'var(--pd)' : 'var(--red2)') + '">' + (on ? 'نشطة' : 'موقوفة') + '</span>' +
        '<button type="button" class="switch" role="switch" aria-checked="' + on + '" aria-label="تفعيل أو إيقاف التاجرة" data-act="toggle" data-code="' + esc(t.code) + '"><span></span></button></div>' +
        '<button type="button" class="btn w sm full" data-act="copy" data-code="' + esc(t.code) + '"' + (on ? '' : ' disabled') + '>' + (on ? 'نسخ بيانات التاجرة' : 'موقوفة: فعّليها أولاً لنسخ بياناتها') + '</button></div>';
    }).join('');
    if (!list.length) cards = '<div class="card center" style="border:1px dashed var(--pb);padding:22px 16px;font-size:16px;color:var(--mut);line-height:1.8">' +
      (d.tenants.length ? 'لا توجد تاجرة بهذا الاسم أو الكود.<br>جربي كتابة جزء آخر من الاسم.' : 'لسه مفيش تاجرات. اضغطي «+ تاجرة جديدة».') + '</div>';
    return '<section class="screen twill-bg">' +
      '<div class="bar soft" style="padding:28px 20px 12px"><h1 style="font-size:24px">إدارة ناي ستورز</h1><button type="button" class="btn p sm end" data-act="settings" aria-label="الإعدادات">' + N.icons.gear + 'الإعدادات</button></div>' +
      '<div class="scroll" id="sc" style="padding:16px 20px 20px;gap:14px">' +
      '<button type="button" class="btn full" data-act="copyCat" style="background:var(--pl);color:var(--pd);border:1.5px solid var(--p)">نسخ رابط الكتالوج للعميلات</button>' +
      '<button type="button" class="btn full" data-act="flash" style="background:' + (fl.open ? 'var(--ok)' : 'var(--red)') + ';color:#fff;min-height:60px;justify-content:flex-start;padding:8px 18px;gap:10px;border-radius:14px">' +
      '<svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg><span class="col" style="gap:2px;text-align:right"><span style="font-size:20px;line-height:1.5">ناي فلاش</span><span style="font-size:14px;font-weight:600;line-height:1.6">' +
      (fl.open ? 'مفتوح، ' + offers(fl.count, true) : 'مقفول، ' + offers(fl.count, false)) + '</span></span><span style="margin-inline-start:auto;font-size:22px" aria-hidden="true">‹</span></button>' +
      '<div class="between" style="margin-top:4px"><h2 style="margin:0;font-size:24px">التاجرات</h2><button type="button" class="btn p sm" data-act="add">+ تاجرة جديدة</button></div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' +
      [[d.counters.active, 'نشطة', 'var(--p)'], [d.counters.stopped, 'موقوفة', 'var(--red2)'], [d.counters.inCatalog, 'منتج في الكتالوج', 'var(--ink)']].map(function (c) {
        return '<div class="card col" style="align-items:center;padding:10px;gap:0"><span style="font-size:22px;font-weight:700;color:' + c[2] + '">' + c[0] + '</span><span style="font-size:13.5px;color:var(--mut);text-align:center">' + c[1] + '</span></div>';
      }).join('') + '</div>' +
      '<div class="col"><label for="q" style="font-size:13.5px;color:var(--mut);font-weight:600">بحث بالاسم أو كود البراند</label><input id="q" class="inp" type="search" placeholder="مثلاً: سارة أو Riri" value="' + esc(S.q) + '"></div>' +
      '<div id="tlist" class="col" style="gap:14px">' + cards + '</div></div></section>';
  };

  // ---------------- tenant form (new and existing) ----------------
  var formState = function () {
    var f = S.form, missing = [];
    if (!f.brand.trim()) missing.push('اسم البراند');
    if (!f.name.trim()) missing.push('اسم التاجرة');
    if (!f.phone.trim()) missing.push('رقم الواتساب');
    if (!f.newCode.trim()) missing.push('كود البراند');
    var codeErr = '';
    var c = f.newCode.trim();
    if (c && !/^[A-Za-z]+$/.test(c)) codeErr = 'حروف إنجليزية فقط، بدون أرقام أو مسافات';
    else if (c && S.data && S.data.tenants.some(function (t) { return t.code.toLowerCase() === c.toLowerCase() && t.code !== f.code; })) codeErr = 'هذا الكود مستخدم عند تاجرة أخرى، اختاري كوداً آخر';
    if (f.serverCodeErr) codeErr = f.serverCodeErr;
    var msg = missing.length ? 'لسه ناقص: ' + missing.join('، ') : codeErr ? 'صححي كود البراند' : '';
    var changed = !f.t || f.brand !== f.t.brand || f.name !== f.t.name || f.phone !== f.t.phone || f.newCode !== f.t.code;
    return { ok: !msg, msg: msg, codeErr: codeErr, changed: changed };
  };
  var screenForm = function () {
    var f = S.form, t = f.t, st = formState();
    var cats = t && t.cats.length ? esc(t.cats.join('، ')) : 'لسه مفيش منتجات';
    var html = bar(t ? 'بيانات التاجرة' : 'بيانات التاجرة — جديدة') + '<div class="scroll" id="sc" style="padding:14px 20px 24px;gap:12px">' +
      '<div class="field"><label for="tbrand">اسم البراند (كما سيظهر في الكتالوج)</label><input id="tbrand" class="inp" type="text" placeholder="مثلاً: حلويات ريري" value="' + esc(f.brand) + '"></div>' +
      '<div class="field"><label for="tname">اسم التاجرة</label><input id="tname" class="inp" type="text" placeholder="اسم صاحبة البراند" value="' + esc(f.name) + '"></div>' +
      '<div class="row" style="gap:12px;align-items:flex-start"><div class="field" style="flex:3;min-width:0"><label for="tphone">رقم الواتساب</label><input id="tphone" class="inp" type="tel" dir="ltr" style="text-align:right" placeholder="الصقي الرقم من جهات الاتصال" value="' + esc(f.phone) + '"></div>' +
      '<div class="field" style="flex:2;min-width:0"><label for="tcode">كود البراند</label><input id="tcode" class="inp' + (st.codeErr ? ' bad' : '') + '" type="text" dir="ltr" style="text-align:right" placeholder="مثلاً: Riri" autocapitalize="off" autocomplete="off" value="' + esc(f.newCode) + '"' + (t && t.locked ? ' disabled' : '') + '></div></div>' +
      '<span id="codemsg" class="hint" style="margin-top:-6px' + (st.codeErr ? ';color:var(--red);font-weight:700' : '') + '">' + (st.codeErr || (t && t.locked ? 'كود البراند مقفول لأن التاجرة عندها منتجات (أكواد منتجاتها مبنية عليه).' : 'رقم الواتساب للسجل فقط. كود البراند تكتبينه مرة واحدة ولا يتغير.')) + '</span>' +
      '<div class="field"><span class="lbl">أقسامها (من منتجاتها)</span><div style="background:#fff;border:2px dashed #B9A3D9;border-radius:12px;padding:10px 14px;font-size:16px;color:' + (t && t.cats.length ? 'var(--ink)' : '#8A857A') + ';text-align:center">' + cats + '</div>' +
      '<span class="hint">بيتكتب لوحده من المنتجات المتوفرة في «منتجاتي» عند التاجرة، وبيتحدث مع كل إضافة أو حذف أو إخفاء.</span></div>';
    if (t) {
      html += '<div class="card col" style="background:var(--pl);border:none;gap:6px"><span style="font-size:14px;color:var(--pd);font-weight:700">رابطها الحالي</span><div class="copybox" style="background:#fff;font-size:13.5px" dir="ltr">' + esc(t.link) + '</div>' +
        '<button type="button" class="btn w sm full" data-act="copyCur"' + (t.status === 'active' ? '' : ' disabled') + '>' + (t.status === 'active' ? 'نسخ الرابط الحالي ونسخ البيانات' : 'موقوفة: فعّليها أولاً لنسخ بياناتها') + '</button></div>' +
        '<span class="err center" id="fmiss"></span>' +
        '<button type="button" class="btn p big full" id="fsave" data-act="save">حفظ التعديلات</button>' +
        '<button type="button" class="btn w full" data-act="newLink">رابط جديد ونسخ البيانات</button>' +
        '<div style="height:520px" aria-hidden="true"></div>' +
        '<button type="button" class="btn wred full" data-act="delete" style="box-shadow:none">حذف التاجرة نهائياً</button><span class="hint center">لو مش عايزة تحذفيها للأبد، إيقافها من القائمة كفاية.</span>';
    } else {
      html += '<div class="card col" style="background:var(--pl);border:none;gap:6px"><span style="font-size:14px;color:var(--pd);font-weight:700">يتعمل تلقائياً عند الحفظ</span><div class="between"><span style="font-size:15px">رابطها الخاص</span><span class="hint" dir="ltr">naiistores.github.io/t/#…</span></div></div>' +
        '<span class="err center" id="fmiss"></span>' +
        '<button type="button" class="btn p big full" id="fsave" data-act="saveCopy">حفظ ونسخ بيانات التاجرة</button>' +
        '<button type="button" class="btn w full" id="fsave2" data-act="saveOnly">حفظ فقط</button>';
    }
    return '<section class="screen">' + html + '</div></section>';
  };
  var refreshForm = function () {
    var st = formState(), $ = function (id) { return document.getElementById(id); };
    if (!$('fsave')) return;
    $('fsave').disabled = !st.ok || !st.changed;
    if ($('fsave2')) $('fsave2').disabled = !st.ok;
    $('fmiss').textContent = st.msg; $('fmiss').hidden = !st.msg;
    var cm = $('codemsg'), t = S.form.t;
    cm.textContent = st.codeErr || (t && t.locked ? 'كود البراند مقفول لأن التاجرة عندها منتجات (أكواد منتجاتها مبنية عليه).' : 'رقم الواتساب للسجل فقط. كود البراند تكتبينه مرة واحدة ولا يتغير.');
    cm.style.color = st.codeErr ? 'var(--red)' : ''; cm.style.fontWeight = st.codeErr ? '700' : '';
    $('tcode').classList.toggle('bad', !!st.codeErr);
  };
  var saveTenant = function (copy) {
    var f = S.form, st = formState();
    if (!st.ok) return;
    var busy = N.modal('<div class="col" style="align-items:center"><div class="spin"></div></div>', []);
    call('a.save', { code: f.code, brand: f.brand.trim(), name: f.name.trim(), phone: N.toEn(f.phone), newCode: f.newCode.trim() }).then(function (r) {
      busy();
      if (r && r.err === 'admin') return denied();
      if (r && (r.err === 'codeTaken' || r.err === 'codeLetters' || r.err === 'codeLocked')) {
        f.serverCodeErr = r.err === 'codeTaken' ? 'هذا الكود مستخدم عند تاجرة أخرى، اختاري كوداً آخر' : r.err === 'codeLocked' ? 'الكود مقفول لأن التاجرة عندها منتجات' : 'حروف إنجليزية فقط، بدون أرقام أو مسافات';
        return refreshForm();
      }
      if (!r || !r.ok) return errBox();
      loadList();
      if (f.code) { S.form = formFrom(r.t); render(); N.toast('تم حفظ التعديلات'); return; }
      S.screen = 'list'; S.form = null; render();
      if (!copy) return green('تم حفظ التاجرة');
      var text = r.t.brand + '\n' + r.t.link;
      N.copy(text).then(function (ok) {
        N.modal('<div class="col" style="align-items:center;gap:10px;text-align:center"><p class="ttl">' + (ok ? 'تم حفظ التاجرة ونسخ بياناتها' : 'تم حفظ التاجرة') + '</p>' +
          '<span class="sub">' + (ok ? 'تم نسخ هذا النص. افتحي واتساب والصقيه للتاجرة:' : 'النسخ ما اشتغلش. اضغطي على النص مطولاً وإنسخيه:') + '</span><div class="copybox" style="width:100%">' + esc(text) + '</div>' +
          '<span class="hint">لو لم ينسخ هاتفك تلقائياً، اضغطي على النص مطولاً وإنسخيه.</span></div>', [{ t: N.icons.home + 'الرئيسية', c: 'p' }]);
      });
    }).catch(function () { busy(); errBox(); });
  };
  var formFrom = function (t) {
    return { t: t, code: t ? t.code : '', brand: t ? t.brand : '', name: t ? t.name : '', phone: t ? t.phone : '', newCode: t ? t.code : '', serverCodeErr: '' };
  };

  // ---------------- settings (behind the daily access code) ----------------
  var screenCode = function () {
    var locked = /مقفولة/.test(S.codeMsg);
    return '<section class="screen">' + bar('الإعدادات') + '<div class="scroll" id="sc" style="padding:40px 24px 24px">' +
      '<div class="card framed col" style="align-items:center;gap:12px;text-align:center;padding:22px 18px;border-radius:16px"><span style="width:56px;height:56px;border-radius:50%;background:var(--pl);display:flex;align-items:center;justify-content:center">' + N.icons.lock + '</span>' +
      '<span style="font-size:20px;font-weight:700">رمز الدخول</span><span style="font-size:14.5px;color:var(--mut);line-height:1.7">اكتبي رمز الدخول (4 أرقام) عشان تفتحي الإعدادات.</span>' +
      '<input id="scode" type="tel" inputmode="numeric" dir="ltr" maxlength="4" aria-label="رمز الدخول" placeholder="••••" autocomplete="off" value="' + esc(S.codeInput) + '"' + (locked ? ' disabled' : '') +
      ' style="font-size:28px;font-weight:700;letter-spacing:14px;text-align:center;width:200px;min-height:60px;border:2px solid ' + (S.codeMsg ? 'var(--red)' : 'var(--pb)') + ';border-radius:14px;padding:0 0 0 14px;background:' + (locked ? '#F1EEF5' : '#fff') + '">' +
      '<span role="alert" class="err" style="font-size:14.5px"' + (S.codeMsg ? '' : ' hidden') + '>' + esc(S.codeMsg) + '</span>' +
      '<button type="button" class="btn p full" id="scodebtn" data-act="enter"' + (/^[0-9]{4}$/.test(S.codeInput) && !locked ? '' : ' disabled') + ' style="min-height:52px;font-size:18px">دخول</button></div></div></section>';
  };
  var screenSettings = function () {
    var st = S.settings, numOk = N.mobileOk(S.num), numChanged = S.num !== st.orders;
    return '<section class="screen">' + bar('الإعدادات') + '<div class="scroll" id="sc" style="padding:18px 24px 24px;gap:14px">' +
      '<div class="card col" style="border:2px solid ' + (st.flashClosed ? 'var(--red)' : 'var(--ok)') + ';gap:8px"><div class="row" style="font-size:17px;font-weight:700;gap:6px;color:' + (st.flashClosed ? 'var(--red)' : 'var(--ok)') + '">' + N.icons.bolt + (st.flashClosed ? 'ناي فلاش مقفول دلوقتي' : 'ناي فلاش مفتوح') + '</div>' +
      '<span style="font-size:13.5px;color:var(--mut);line-height:1.7">' + (st.flashClosed ? 'العميلات مش شايفين ناي فلاش، والمنتجات ظاهرة في أقسامها بسعرها العادي. التاجرات يقدروا يضيفوا عروض، وهتظهر لما تفتحيه.' : 'اقفليه للطوارئ، أو لما المحل يكون مقفول، أو في الإجازة.') + '</span>' +
      '<button type="button" class="btn full ' + (st.flashClosed ? 'green' : 'red') + '" data-act="flashToggle">' + (st.flashClosed ? 'فتح ناي فلاش' : 'قفل ناي فلاش') + '</button></div>' +
      '<div class="card col" style="border:2px solid ' + (st.locked ? 'var(--red)' : 'var(--line)') + ';gap:8px"><span style="font-size:17px;font-weight:700;color:' + (st.locked ? 'var(--red)' : 'var(--ink)') + '">' + (st.locked ? 'كتالوج العميلات مقفول دلوقتي' : 'كتالوج العميلات شغال') + '</span>' +
      '<span style="font-size:13.5px;color:var(--mut);line-height:1.7">' + (st.locked ? 'أي عميلة تفتح الرابط بتشوف «كتالوج ناي ستورز مغلق للتعديلات» وزر واتساب. التاجرات يقدروا يعدّلوا ويضيفوا منتجات وعروض ناي فلاش عادي.' : 'لو قفلتيه، العميلات اللي يفتحوا الرابط هيشوفوا رسالة «مغلق للتعديلات» لحد ما تعيدي تفعيله بنفس الرابط.') + '</span>' +
      '<button type="button" class="btn full" data-act="lockToggle" style="background:var(--red);color:#fff">' + (st.locked ? 'إعادة تفعيل الكتالوج' : 'قفل كتالوج العميلات') + '</button></div>' +
      '<div class="col" style="gap:6px;padding-top:14px;border-top:1px solid var(--line)"><label for="onum" class="lbl">رقم واتساب الطلبات</label>' +
      '<input id="onum" class="inp' + (S.num && !numOk ? ' bad' : '') + '" type="tel" inputmode="numeric" dir="ltr" placeholder="01123833310" value="' + esc(S.num) + '" style="font-size:18px;min-height:52px;text-align:right">' +
      '<span id="numhint" class="hint" style="' + (S.num && !numOk ? 'color:var(--red);font-weight:700' : '') + '">' + (S.num && !numOk ? 'الرقم لازم يكون 11 رقم ويبدأ بـ 01' : '11 رقم ويبدأ بـ 01') + '</span>' +
      '<div style="background:var(--pl);border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.7;color:#3F2A66">كل طلبات العميلات هتوصل للرقم ده. غيّريه هنا في أي وقت، والتغيير بيسري على الكتالوج فوراً.</div>' +
      '<button type="button" class="btn full green" id="numbtn" data-act="saveNum"' + (numOk && numChanged ? '' : ' disabled') + ' style="min-height:52px;font-size:17px">حفظ الرقم</button></div>' +
      '<div class="col" style="gap:6px;padding-top:14px;border-top:1px solid var(--line)"><span class="lbl">رابط الإدارة</span><span class="hint" style="line-height:1.7">لو الرابط اتسرّب أو حد من الفريق ساب الشغل، اعملي رابط جديد. الرابط القديم هيقف فوراً، والرابط الجديد محفوظ كمان في تبويب Settings في الجدول (سطر admin_url).</span>' +
      '<button type="button" class="btn w full" data-act="newAdmin">رابط إدارة جديد</button></div></div></section>';
  };
  var setSetting = function (what, extra, okText) {
    run('a.set', Object.assign({ code: S.code, what: what }, extra), function (r) {
      S.settings = r; S.num = r.orders; render(); N.toast(okText); loadList();
    }, function (r) {
      if (r && (r.err === 'code' || r.err === 'locked')) { S.code = ''; S.screen = 'code'; render(); return; }
      errBox(r && r.err === 'number' ? 'الرقم لازم يكون 11 رقم ويبدأ بـ 01' : GENERIC);
    });
  };

  // ---------------- Naii Flash (admin) ----------------
  var screenFlash = function () {
    var f = S.flash;
    var body = !f ? '<div class="empty"><div class="spin"></div></div>' :
      (f.open ? '' : '<div class="card" style="background:#FDECEA;border-color:#E8A39E;color:#8A1F17;font-size:15px;font-weight:700;text-align:center">ناي فلاش مقفول من الإعدادات</div>') +
      '<div class="between" style="border-bottom:2px solid var(--flash);padding-bottom:4px"><h2 style="margin:0;font-size:22px;color:var(--flash);display:flex;align-items:center;gap:6px">' + N.icons.bolt + 'ناي فلاش</h2><span class="hint">' + f.offers.length + ' عرض النهارده</span></div>' +
      '<p class="hint" style="margin:0">لما منتج يخلص في المحل، الغيه من ناي فلاش. هيفضل في قسمه بسعره العادي.</p>' +
      (f.offers.length ? '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">' + f.offers.map(function (o) {
        return '<div class="col" style="background:#fff;border:2px solid var(--pd);border-radius:12px;overflow:hidden;gap:0"><div class="phwrap">' + (o.thumb ? '<img class="ph" loading="lazy" src="' + esc(o.thumb) + '" alt="">' : N.noph(o.brand)) + '<span class="fbadge">ناي فلاش <span dir="ltr">-' + o.disc + '%</span></span></div>' +
          '<div class="col" style="flex:1;padding:8px 10px;gap:4px"><span style="font-size:16px;font-weight:700;color:var(--flash)">' + esc(o.brand) + '</span><span style="font-size:13.5px;line-height:1.6">' + esc(o.desc) + '</span>' +
          '<span style="font-size:15px"><b style="color:var(--pd)">' + o.price + ' جنيه</b> <span class="strike" style="font-size:13.5px">' + o.old + ' جنيه</span></span><span class="pill" style="margin-bottom:auto">' + esc(o.code) + '</span>' +
          '<button type="button" class="btn wred sm full" data-act="fcancel" data-code="' + esc(o.code) + '" style="margin-top:4px;font-size:14px">إلغاء من ناي فلاش</button></div></div>';
      }).join('') + '</div>' : '<div class="empty"><p class="muted">مفيش عروض النهارده لسه</p></div>');
    return '<section class="screen">' + bar('ناي فلاش') + '<div class="scroll" id="sc" style="padding:14px 20px 24px">' + body + '</div></section>';
  };

  // ---------------- render + loading ----------------
  var render = function () {
    view.innerHTML = S.screen === 'form' ? screenForm() : S.screen === 'code' ? screenCode() : S.screen === 'settings' ? screenSettings() : S.screen === 'flash' ? screenFlash() : screenList();
    var sc = document.getElementById('sc');
    if (sc) N.downArrow(sc);
    if (S.screen === 'form') refreshForm();
  };
  var keepRender = function () { var sc = document.getElementById('sc'), top = sc ? sc.scrollTop : 0; render(); sc = document.getElementById('sc'); if (sc) sc.scrollTop = top; };
  var loadList = function () {
    return call('a.list').then(function (r) {
      if (r && r.err === 'admin') return denied();
      if (!r || !r.ok) throw new Error();
      S.data = r;
      try { localStorage.setItem('naii_admin', JSON.stringify(r)); } catch (e) { }
      if (S.screen === 'list') keepRender();
    }).catch(function () {
      if (!S.data) view.innerHTML = '<section class="screen"><div class="empty"><p class="ttl">تعذر التحميل</p><button type="button" class="btn p big" onclick="location.reload()">حاولي مرة أخرى</button></div></section>';
    });
  };
  var findT = function (code) { return S.data.tenants.filter(function (t) { return t.code === code; })[0]; };
  var leaveSettings = function () { S.code = ''; S.codeInput = ''; S.codeMsg = ''; };

  N.delegate(app, {
    list: function () { leaveSettings(); S.screen = 'list'; S.form = null; render(); loadList(); },
    add: function () { S.form = formFrom(null); S.screen = 'form'; render(); },
    open: function (el) {
      var t = findT(el.getAttribute('data-code'));
      S.form = formFrom(t); S.screen = 'form'; render();
      run('a.tenant', { code: t.code }, function (r) { if (S.screen === 'form' && S.form.code === t.code) { var cur = S.form; S.form = formFrom(r.t); S.form.brand = cur.brand; S.form.name = cur.name; S.form.phone = cur.phone; S.form.newCode = cur.newCode; keepRender(); } }, function () { });
    },
    copyCat: function () {
      N.copy(S.data.catalogUrl).then(function (ok) {
        if (ok) N.toast('تم نسخ رابط الكتالوج. افتحيه أولاً لتتأكدي أنه يعمل، ثم انشريه في الجروبات.');
        else N.modal('<p class="ttl">اضغطي على الرابط مطولاً وإنسخيه:</p><div class="copybox" dir="ltr">' + esc(S.data.catalogUrl) + '</div>', [{ t: 'حسناً', c: 'w' }]);
      });
    },
    copy: function (el) { var t = findT(el.getAttribute('data-code')); if (t.status !== 'active') return; N.copy(t.brand + '\n' + t.link).then(function (ok) { if (ok) N.toast('تم نسخ بيانات ' + t.brand); else copyTenant(t.brand, t.link); }); },
    toggle: function (el) {
      var t = findT(el.getAttribute('data-code')), on = t.status !== 'active';
      var doIt = function () {
        el.disabled = true;
        run('a.status', { code: t.code, on: on }, function () { t.status = on ? 'active' : 'stopped'; keepRender(); N.toast(on ? 'تم تفعيل ' + t.brand : 'تم إيقاف ' + t.brand); loadList(); }).then(function () { el.disabled = false; });
      };
      if (on) return doIt();
      N.modal('<p class="ttl">عايزة توقفي ' + esc(t.brand) + '؟</p><p class="sub">كل منتجاتها هتختفي من الكتالوج ورابطها هيقف. تقدري تشغليها تاني في أي وقت.</p>', [
        { t: 'نعم، أوقفيها', c: 'red', f: doIt }, { t: 'إلغاء', c: 'w' }]);
    },
    saveCopy: function () { saveTenant(true); },
    saveOnly: function () { saveTenant(false); },
    save: function () { saveTenant(false); },
    copyCur: function () { var t = S.form.t; copyTenant(t.brand, t.link, 'تم نسخ الرابط الحالي وبيانات التاجرة', 'الصقي البيانات في واتساب'); },
    newLink: function () {
      var t = S.form.t;
      N.modal('<p class="ttl">هيتعمل رابط جديد، والرابط القديم هيقف. لازم تبعتي الرابط الجديد للتاجرة. متأكدة؟</p>', [
        { t: 'نعم', c: 'p', f: function () {
          run('a.newLink', { code: t.code }, function (r) { t.link = r.link; S.form.t = t; keepRender(); loadList(); copyTenant(r.brand, r.link, 'اتنسخ الرابط الجديد وبيانات التاجرة', 'الصقي البيانات في واتساب وابعتيها للتاجرة'); });
        } }, { t: 'لا', c: 'w' }]);
    },
    'delete': function () {
      var t = S.form.t;
      N.modal('<p class="ttl" style="color:var(--red)">متأكدة إنك عايزة تحذفي «' + esc(t.brand) + '» نهائياً؟</p><p class="sub">الحذف نهائي ومش هيرجع: التاجرة وكل منتجاتها (' + t.count + ' منتج) هيتحذفوا، ورابطها هيقف، وكود البراند <span dir="ltr">' + esc(t.code) + '</span> مش هيتستخدم تاني. أما الإيقاف فبيخفي المنتجات بس وتقدري ترجعيه.</p>', [
        { t: 'أيوه، احذفيها نهائياً', c: 'red', f: function () {
          run('a.delete', { code: t.code }, function () {
            S.screen = 'list'; S.form = null; loadList();
            N.modal('<p class="ttl center">تم حذف التاجرة</p>', [{ t: N.icons.home + 'الرئيسية', c: 'p', f: function () { render(); } }]);
            render();
          });
        } },
        { t: 'إيقافها فقط بدل الحذف', c: 'w', f: function () { run('a.status', { code: t.code, on: false }, function () { S.screen = 'list'; S.form = null; render(); loadList(); N.toast('تم إيقاف ' + t.brand); }); } },
        { t: 'إلغاء', c: 'w' }]);
    },
    settings: function () { leaveSettings(); S.screen = 'code'; render(); var i = document.getElementById('scode'); if (i) i.focus(); },
    enter: function () {
      var code = S.codeInput;
      run('a.settings', { code: code }, function (r) { S.code = code; S.settings = r; S.num = r.orders; S.screen = 'settings'; render(); }, function (r) {
        S.codeInput = '';
        if (r && r.err === 'code') S.codeMsg = r.left === 2 ? 'الرمز غلط. فاضل محاولتين.' : 'الرمز غلط. فاضل محاولة واحدة.';
        else if (r && r.err === 'locked') S.codeMsg = 'الإعدادات مقفولة 15 دقيقة بسبب 3 محاولات غلط. جربي تاني الساعة ' + r.until + '.';
        else { errBox(); }
        render();
      });
    },
    flashToggle: function () {
      var closing = !S.settings.flashClosed;
      if (!closing) return setSetting('flash', { on: false }, 'تم فتح ناي فلاش');
      N.modal('<p class="ttl">قفل ناي فلاش</p><p class="sub">العميلات مش هيشوفوا ناي فلاش، وكل المنتجات هتظهر بسعرها العادي. عروض النهارده هتستخبى ومش هتتلغي.</p>', [
        { t: 'نعم، متأكدة', c: 'red', f: function () { setSetting('flash', { on: true }, 'تم قفل ناي فلاش'); } }, { t: 'إلغاء', c: 'w' }]);
    },
    lockToggle: function () {
      var locking = !S.settings.locked;
      N.modal('<p class="ttl">' + (locking ? 'كتالوج ناي هيتقفل والعميلات مش هيقدروا يعملوا طلبات. متأكدة؟' : 'كتالوج ناي هيرجع يشتغل عند العميلات بنفس الرابط. متأكدة؟') + '</p>', [
        { t: 'نعم، متأكدة', c: locking ? 'red' : 'p', f: function () { setSetting('lock', { on: locking }, locking ? 'تم قفل كتالوج العميلات' : 'تم إعادة تفعيل الكتالوج للعميلات'); } }, { t: 'إلغاء', c: 'w' }]);
    },
    saveNum: function () { if (N.mobileOk(S.num)) setSetting('orders', { value: S.num }, 'تم حفظ الرقم'); },
    newAdmin: function () {
      N.modal('<p class="ttl">رابط إدارة جديد؟</p><p class="sub">الرابط القديم هيقف فوراً عند كل الفريق، ولازم تبعتي الجديد للي محتاجه.</p>', [
        { t: 'نعم، اعملي رابط جديد', c: 'p', f: function () {
          run('a.newAdmin', { code: S.code }, function (r) {
            KEY = r.url.split('#')[1];
            try { history.replaceState(null, '', '#' + KEY); } catch (e) { location.hash = KEY; }
            N.copy(r.url).then(function (ok) {
              N.modal('<div class="col" style="align-items:center;gap:12px;text-align:center"><p class="ttl">' + (ok ? 'تم عمل رابط إدارة جديد ونسخه' : 'تم عمل رابط إدارة جديد') + '</p>' +
                '<span class="sub">احفظيه في المفضلة وابعتيه للفريق. لو النسخ ما اشتغلش، اضغطي مطولاً على الرابط وإنسخيه:</span><div class="copybox" dir="ltr" style="width:100%">' + esc(r.url) + '</div></div>', [{ t: 'تمام', c: 'p' }]);
            });
          });
        } }, { t: 'إلغاء', c: 'w' }]);
    },
    flash: function () {
      S.screen = 'flash'; S.flash = null; render();
      run('a.flash', {}, function (r) { S.flash = r; if (S.screen === 'flash') keepRender(); });
    },
    fcancel: function (el) {
      var o = S.flash.offers.filter(function (x) { return x.code === el.getAttribute('data-code'); })[0];
      N.modal('<p class="ttl">إلغاء من ناي فلاش</p><p style="font-size:15px"><b style="color:var(--flash)">' + esc(o.brand) + '</b> · ' + esc(o.desc) + ' <span class="pill">' + esc(o.code) + '</span></p>' +
        '<div class="row" style="align-items:baseline"><span class="strike">' + o.old + ' جنيه</span><span style="color:var(--red);font-weight:700" dir="ltr">-' + o.disc + '%</span><b style="color:var(--pd)">' + o.price + ' جنيه</b></div>' +
        '<p class="sub">المنتج هيخرج من ناي فلاش دلوقتي، ويفضل في قسمه بسعره العادي ' + o.old + ' جنيه.</p>', [
        { t: 'نعم، متأكدة', c: 'red', f: function () {
          run('a.flashCancel', { code: o.code }, function () { S.flash.offers = S.flash.offers.filter(function (x) { return x.code !== o.code; }); keepRender(); N.toast('المنتج خرج من ناي فلاش'); loadList(); });
        } }, { t: 'رجوع', c: 'w' }]);
    }
  });

  app.addEventListener('input', function (e) {
    var t = e.target, id = t.id;
    if (id === 'q') { S.q = t.value; var pos = t.selectionStart; keepRender(); var q = document.getElementById('q'); q.focus(); q.setSelectionRange(pos, pos); }
    if (S.form && (id === 'tbrand' || id === 'tname' || id === 'tphone' || id === 'tcode')) {
      if (id === 'tphone') { var v = N.toEn(t.value); if (v !== t.value) t.value = v; S.form.phone = v; }
      if (id === 'tbrand') S.form.brand = t.value;
      if (id === 'tname') S.form.name = t.value;
      if (id === 'tcode') { var c = t.value.replace(/\s/g, ''); if (c !== t.value) t.value = c; S.form.newCode = c; S.form.serverCodeErr = ''; }
      refreshForm();
    }
    if (id === 'scode') {
      var d = N.toEn(t.value).replace(/[^0-9]/g, '').slice(0, 4);
      if (d !== t.value) t.value = d;
      S.codeInput = d;
      document.getElementById('scodebtn').disabled = !/^[0-9]{4}$/.test(d);
    }
    if (id === 'onum') {
      var n = N.toEn(t.value).replace(/[^0-9]/g, '');
      if (n !== t.value) t.value = n;
      S.num = n;
      var ok = N.mobileOk(n), hint = document.getElementById('numhint');
      document.getElementById('numbtn').disabled = !(ok && n !== S.settings.orders);
      t.classList.toggle('bad', !!n && !ok);
      hint.textContent = n && !ok ? 'الرقم لازم يكون 11 رقم ويبدأ بـ 01' : '11 رقم ويبدأ بـ 01';
      hint.style.color = n && !ok ? 'var(--red)' : ''; hint.style.fontWeight = n && !ok ? '700' : '';
    }
  });
  app.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'scode' && /^[0-9]{4}$/.test(S.codeInput)) document.getElementById('scodebtn').click(); });

  // a different link pasted into the same tab: start again with it
  window.addEventListener('hashchange', function () { if (location.hash.replace(/^#/, '') !== KEY) location.reload(); });
  if (!KEY || KEY.length < 16) { denied(); return; }
  // the last list kept on this phone shows at once; the fresh one replaces it when it arrives
  try { S.data = JSON.parse(localStorage.getItem('naii_admin') || 'null'); } catch (e) { }
  // a kept list this page can't draw (left by an older version) is dropped, never a stuck spinner
  try { render(); } catch (e) {
    S.data = null;
    try { localStorage.removeItem('naii_admin'); } catch (x) { }
    render();
  }
  window.NAII_STARTED = true;
  loadList();
})();
