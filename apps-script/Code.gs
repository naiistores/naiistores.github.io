/**
 * Naii Stores catalogue — server (Google Apps Script).
 * The pages live on GitHub Pages; this script only reads and writes the Sheet and Drive.
 * Deploy: Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone (ONCE).
 * Updates afterwards: Manage deployments > Edit > Version: New version. NEVER a new deployment.
 */

// ===== Fixed settings (the only lines that ever need editing) =====
var ROOT_FOLDER_ID = '1eJmG9LCLJHCfdppsP2eo4TqMAyzXVo0d'; // «Naii catalogue»
var APP_URL = 'https://naiistores.github.io/';
var TZ = 'Africa/Cairo';
var DISCOUNTS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70];
// main categories where a price may be «يبدأ من» (sizes at different prices, or made to order)
var FROM_CATS = ['ملابس', 'شنط وأحذية وإكسسوارات', 'مفروشات وديكور'];

var HEAD = {
  Tenants: ['brand_code', 'brand_name', 'tenant_name', 'whatsapp', 'link_code', 'status', 'product_counter', 'date_added', 'date_deleted', 'device'],
  Products: ['code', 'brand_code', 'full_id', 'thumb_id', 'desc', 'price', 'show_price', 'details', 'cat', 'sub', 'available', 'status', 'date_added', 'price_raised', 'req_id', 'price_from'],
  Categories: ['category', 'subcategories'],
  Settings: ['key', 'value', 'شرح'],
  Flash: ['date', 'brand_code', 'code', 'discount', 'new_price', 'old_price', 'cancelled', 'time']
};

var CATEGORIES = [
  ['أدوات مدرسية وهدايا أطفال', ''],
  ['عطور وعناية بالبشرة والشعر', 'عطور | البشرة | الشعر | مكملات غذائية | أخرى'],
  ['شنط وأحذية وإكسسوارات', 'شنط | أحذية | إكسسوارات | فضة | مشغولات يدوية | أخرى'],
  ['ملابس', 'للمنزل-سيدات | للخروج-سيدات | الحجاب | للمنزل-أطفال | للخروج-أطفال | أخرى'],
  ['أدوات نظافة', 'أدوات النظافة | منظفات | مبيدات | أجهزة نظافة | معطرات | أخرى'],
  ['أدوات المطبخ والسفرة', 'علب حفظ وأواني | أواني الطبخ | أدوات الطبخ | السفرة | أخرى'],
  ['مفروشات وديكور', 'سجاد | مفروشات | زرع | شموع وبخور | ديكورات | أخرى'],
  ['مأكولات مبردة ومجمدة', 'لحوم | دواجن | أسماك | أجبان | جاهز للطبخ | مكونات وجبات | أخرى'],
  ['وجبات مطبوخة جاهزة', ''],
  ['للمائدة ولوازم الطبخ', 'مخللات | بهارات | صوصات | مربى وسبريد | عسل | زيوت | سمن | تتبيلة جاهزة | أخرى'],
  ['مخبوزات وحلويات', 'مخبوزات حلو ومالح | حلويات وشيكولاتة | أخرى'],
  ['شاي وقهوة ومشروبات', 'شاي | قهوة | أعشاب | أخرى']
];

var SETTINGS_ROWS = [
  ['orders_number', '01123833310', 'رقم واتساب الطلبات. بيتغير من شاشة الإعدادات.'],
  ['wa_link_max', '8000', 'أقصى طول آمن لرابط واتساب. السطر الوحيد اللي يتعدل باليد هنا.'],
  ['catalog_locked', 'no', 'قفل كتالوج العميلات (yes / no). بيتغير من شاشة الإعدادات.'],
  ['flash_closed', 'no', 'قفل ناي فلاش (yes / no). بيتغير من شاشة الإعدادات.'],
  ['app_url', APP_URL, 'عنوان الكتالوج. ممنوع التعديل.'],
  ['admin_url', '', 'رابط الإدارة كامل. انسخيه من هنا لو ضاع. ممنوع التعديل.'],
  ['admin_key', '', 'رمز الإدارة. بيتغير بس من «رابط إدارة جديد». ممنوع التعديل.'],
  ['analytics_file_id', '', 'ملف الإحصاءات للشهر الحالي. بيتغير لوحده. ممنوع التعديل.']
];

// ===================================================================
// ONE-TIME SETUP — run setup() once from the editor (Run > setup).
// ===================================================================
function setup() {
  var root = DriveApp.getFolderById(ROOT_FOLDER_ID);
  var db = subFolder_(root, '01 قاعدة البيانات - Database');
  var photos = subFolder_(root, '02 الصور - Photos');
  var full = subFolder_(photos, 'كاملة 1080 - Full');
  var thumbs = subFolder_(photos, 'مصغرة 400 - Thumbs');
  var deleted = subFolder_(photos, 'محذوفات - Deleted');
  var analytics = subFolder_(root, '03 الإحصاءات - Analytics');
  var backups = subFolder_(root, '04 نسخ احتياطية - Backups');
  var p = PropertiesService.getScriptProperties();
  p.setProperties({ FULL: full.getId(), THUMBS: thumbs.getId(), DELETED: deleted.getId(), ANALYTICS: analytics.getId(), BACKUPS: backups.getId() });

  var ss;
  var id = p.getProperty('SHEET');
  if (id) ss = SpreadsheetApp.openById(id);
  else {
    var it = db.getFilesByName('Naii Database');
    ss = it.hasNext() ? SpreadsheetApp.open(it.next()) : SpreadsheetApp.create('Naii Database');
    DriveApp.getFileById(ss.getId()).moveTo(db);
    p.setProperty('SHEET', ss.getId());
  }
  ss.setSpreadsheetTimeZone(TZ);
  Object.keys(HEAD).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, 1, HEAD[name].length).setValues([HEAD[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  var first = ss.getSheets()[0];
  if (first.getName().indexOf('Sheet') === 0 || first.getName().indexOf('ورقة') === 0) ss.deleteSheet(first);
  // text columns keep leading zeros
  ss.getSheetByName('Tenants').getRange('A:I').setNumberFormat('@');
  ss.getSheetByName('Products').getRange('A:O').setNumberFormat('@');
  ss.getSheetByName('Settings').getRange('A:C').setNumberFormat('@');
  ss.getSheetByName('Flash').getRange('A:H').setNumberFormat('@');

  var cats = ss.getSheetByName('Categories');
  if (cats.getLastRow() < 2) cats.getRange(2, 1, CATEGORIES.length, 2).setValues(CATEGORIES);

  var st = ss.getSheetByName('Settings');
  var have = st.getLastRow() > 1 ? st.getRange(2, 1, st.getLastRow() - 1, 1).getValues().map(function (r) { return r[0]; }) : [];
  SETTINGS_ROWS.forEach(function (r) {
    if (have.indexOf(r[0]) >= 0) return;
    // written as text so the orders number keeps its leading 0
    st.getRange(st.getLastRow() + 1, 1, 1, 3).setNumberFormat('@').setValues([r]);
  });
  if (!getSetting_('admin_key')) {
    var key = randomCode_(32);
    setSetting_('admin_key', key);
    setSetting_('admin_url', APP_URL + 'admin/#' + key);
  }
  protectSettings_(st);

  // move this script next to the Sheet (keeps everything in one place)
  try { DriveApp.getFileById(ScriptApp.getScriptId()).moveTo(db); } catch (e) { }

  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('nightly').timeBased().atHour(0).nearMinute(15).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('weeklyBackup').timeBased().onWeekDay(ScriptApp.WeekDay.FRIDAY).atHour(4).inTimezone(TZ).create();
  ScriptApp.newTrigger('monthlyAnalytics').timeBased().onMonthDay(1).atHour(0).nearMinute(5).inTimezone(TZ).create();
  analyticsFile_();
  clearCatalogCache_();
  Logger.log('Admin link: ' + getSetting_('admin_url'));
}

function subFolder_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function protectSettings_(st) {
  st.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (pr) { pr.remove(); });
  var vals = st.getRange(2, 1, st.getLastRow() - 1, 1).getValues();
  ['app_url', 'admin_url', 'admin_key', 'analytics_file_id'].forEach(function (k) {
    for (var i = 0; i < vals.length; i++) if (vals[i][0] === k) {
      var pr = st.getRange(i + 2, 1, 1, 3).protect().setDescription('ممنوع التعديل باليد: ' + k);
      pr.removeEditors(pr.getEditors());
      if (pr.canDomainEdit()) pr.setDomainEdit(false);
    }
  });
}

// ===================================================================
// HTTP entry points
// ===================================================================
function doGet(e) {
  try {
    var a = (e && e.parameter && e.parameter.a) || 'catalog';
    if (a === 'catalog') return out_(catalogText_());
    return outObj_({ ok: false, err: 'unknown' });
  } catch (err) {
    logError_('get', err);
    return outObj_({ ok: false, err: 'server' });
  }
}

function doPost(e) {
  var req = {};
  try {
    req = JSON.parse(e.postData.contents);
    var fn = ACTIONS[req.a];
    if (!fn) return outObj_({ ok: false, err: 'unknown' });
    return outObj_(fn(req));
  } catch (err) {
    logError_(req.a || 'post', err);
    return outObj_({ ok: false, err: 'server' });
  }
}

function out_(text) { return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON); }
function outObj_(o) { return out_(JSON.stringify(o)); }

var ACTIONS = {
  stats: function (r) { saveStats_(r); return { ok: true }; },
  // tenant
  't.me': function (r) { return withTenant_(r, tenantMe_); },
  't.save': function (r) { return withTenant_(r, tenantSave_, true); },
  't.bulk': function (r) { return withTenant_(r, tenantBulk_, true); },
  't.avail': function (r) { return withTenant_(r, tenantAvail_, true); },
  't.price': function (r) { return withTenant_(r, tenantPrice_, true); },
  't.show': function (r) { return withTenant_(r, tenantShow_, true); },
  't.del': function (r) { return withTenant_(r, tenantDelete_, true); },
  't.flash': function (r) { return withTenant_(r, tenantFlash_, true); },
  't.flashCancel': function (r) { return withTenant_(r, tenantFlashCancel_, true); },
  't.ocr': function (r) { return withTenant_(r, tenantOcr_); },
  // admin
  'a.list': function (r) { return withAdmin_(r, adminList_); },
  'a.tenant': function (r) { return withAdmin_(r, adminTenant_); },
  'a.save': function (r) { return withAdmin_(r, adminSave_, true); },
  'a.status': function (r) { return withAdmin_(r, adminStatus_, true); },
  'a.newLink': function (r) { return withAdmin_(r, adminNewLink_, true); },
  'a.delete': function (r) { return withAdmin_(r, adminDelete_, true); },
  'a.flash': function (r) { return withAdmin_(r, adminFlashList_); },
  'a.flashCancel': function (r) { return withAdmin_(r, adminFlashCancel_, true); },
  'a.code': function (r) { return withAdmin_(r, adminCode_); },
  'a.settings': function (r) { return withSettings_(r, adminSettings_); },
  'a.set': function (r) { return withSettings_(r, adminSet_, true); },
  'a.newAdmin': function (r) { return withSettings_(r, adminNewKey_, true); }
};

// ===================================================================
// Helpers: sheet access, settings, dates
// ===================================================================
var SS_ = null;
function ss_() {
  if (!SS_) SS_ = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET'));
  return SS_;
}
var SH_ = {};
function sheet_(name) { return SH_[name] || (SH_[name] = ss_().getSheetByName(name)); }

/** Reads a tab into objects (once per request; kept in step with our own writes). Each object keeps its row number in _row. */
var ROWS_ = {};
function rows_(name) {
  if (ROWS_[name]) return ROWS_[name].slice();
  var sh = sheet_(name);
  var last = sh.getLastRow();
  if (last < 2) { ROWS_[name] = []; return []; }
  var head = HEAD[name];
  var vals = sh.getRange(2, 1, last - 1, head.length).getDisplayValues();
  ROWS_[name] = vals.map(function (v, i) {
    var o = { _row: i + 2 };
    head.forEach(function (h, j) { o[h] = String(v[j]); });
    return o;
  });
  return ROWS_[name].slice();
}
function writeRow_(name, obj) {
  var head = HEAD[name];
  sheet_(name).getRange(obj._row, 1, 1, head.length).setValues([head.map(function (h) { return obj[h] == null ? '' : String(obj[h]); })]);
}
function appendRow_(name, obj) {
  var head = HEAD[name];
  var sh = sheet_(name);
  var row = sh.getLastRow() + 1;
  sh.getRange(row, 1, 1, head.length).setNumberFormat('@').setValues([head.map(function (h) { return obj[h] == null ? '' : String(obj[h]); })]);
  obj._row = row;
  if (ROWS_[name]) ROWS_[name].push(obj);
  return obj;
}

/** Writes a column name in the first row of a tab when it is still empty (a column added after setup). */
function headOnce_(name) {
  var head = HEAD[name], sh = sheet_(name), c = sh.getRange(1, head.length);
  if (!c.getValue()) c.setValue(head[head.length - 1]);
}

/** Adds several rows in one write (used by the pasted list). */
function appendRows_(name, objs) {
  if (!objs.length) return;
  var head = HEAD[name];
  var sh = sheet_(name);
  var row = sh.getLastRow() + 1;
  sh.getRange(row, 1, objs.length, head.length).setNumberFormat('@').setValues(objs.map(function (o) {
    return head.map(function (h) { return o[h] == null ? '' : String(o[h]); });
  }));
  objs.forEach(function (o, i) { o._row = row + i; if (ROWS_[name]) ROWS_[name].push(o); });
}

var SET_ = null;
function settings_() {
  if (SET_) return SET_;
  SET_ = {};
  var sh = sheet_('Settings');
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues().forEach(function (r) { SET_[r[0]] = String(r[1]); });
  return SET_;
}
function getSetting_(k) { return settings_()[k] || ''; }
function setSetting_(k, v) {
  var sh = sheet_('Settings');
  var keys = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues();
  for (var i = 0; i < keys.length; i++) if (keys[i][0] === k) {
    sh.getRange(i + 2, 2).setNumberFormat('@').setValue(String(v));
    SET_ = null;
    return;
  }
  sh.getRange(sh.getLastRow() + 1, 1, 1, 3).setNumberFormat('@').setValues([[k, String(v), '']]);
  SET_ = null;
}

/** The orders number as 11 digits; puts back a leading 0 the Sheet may have dropped. */
function ordersNumber_() {
  var n = toEn_(getSetting_('orders_number')).replace(/[^0-9]/g, '');
  return /^1[0-9]{9}$/.test(n) ? '0' + n : n;
}

function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function nowText_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function dayIndex_() { var p = today_().split('-'); return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }

/** Long random code (letters and digits) from fresh UUIDs. */
function randomCode_(n) {
  var s = '';
  while (s.length < n) s += Utilities.getUuid().replace(/-/g, '');
  return s.slice(0, n);
}

function toEn_(v) {
  return String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
    .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
}
function words_(t) { t = String(t || '').trim(); return t ? t.split(/\s+/).length : 0; }

var LOCKED_ = false;
function withLock_(fn) {
  if (LOCKED_) return fn();
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  LOCKED_ = true;
  try { return fn(); } finally { LOCKED_ = false; lock.releaseLock(); }
}

function categories_() {
  return rows_('Categories').filter(function (c) { return c.category.trim(); }).map(function (c) {
    return { n: c.category.trim(), subs: c.subcategories ? c.subcategories.split('|').map(function (s) { return s.trim(); }).filter(String) : [], from: FROM_CATS.indexOf(c.category.trim()) >= 0 };
  });
}

function photoUrl_(id, size) { return id ? 'https://lh3.googleusercontent.com/d/' + id + '=s' + size : ''; }

// ===================================================================
// Catalogue (public, cached)
// ===================================================================
function catalogText_() {
  var cache = CacheService.getScriptCache();
  var today = today_();
  var meta = cache.get('cat_meta');
  if (meta) {
    meta = JSON.parse(meta);
    if (meta.day === today) {
      var keys = [];
      for (var i = 0; i < meta.n; i++) keys.push('cat_' + meta.v + '_' + i);
      var got = cache.getAll(keys);
      if (Object.keys(got).length === meta.n) return keys.map(function (k) { return got[k]; }).join('');
    }
  }
  var text = JSON.stringify(buildCatalog_());
  var size = 90000, parts = {}, n = 0, v = String(Date.now());
  for (var p = 0; p < text.length; p += size) parts['cat_' + v + '_' + (n++)] = text.substring(p, p + size);
  try {
    cache.putAll(parts, 21600);
    cache.put('cat_meta', JSON.stringify({ day: today, n: n, v: v }), 21600);
  } catch (e) { }
  return text;
}

function clearCatalogCache_() { CacheService.getScriptCache().remove('cat_meta'); }

function buildCatalog_() {
  var s = settings_();
  var res = { ok: true, day: today_(), orders: ordersNumber_(), waMax: +s.wa_link_max || 8000 };
  if (s.catalog_locked === 'yes') { res.locked = true; return res; }
  var tenants = rows_('Tenants').filter(function (t) { return t.status === 'active'; });
  var brandName = {};
  tenants.forEach(function (t) { brandName[t.brand_code] = t.brand_name; });
  var products = rows_('Products').filter(function (p) { return p.status === 'normal' && p.available === 'yes' && p.thumb_id && brandName[p.brand_code]; });
  // brands that have products, in sheet order, rotated one place every day
  var brands = tenants.map(function (t) { return t.brand_code; }).filter(function (b) {
    return products.some(function (p) { return p.brand_code === b; });
  });
  if (brands.length) { var off = dayIndex_() % brands.length; brands = brands.slice(off).concat(brands.slice(0, off)); }
  res.cats = categories_();
  res.brands = brands;
  res.names = {};
  brands.forEach(function (b) { res.names[b] = brandName[b]; });
  // [code, brand, desc, price, details, cat, sub, thumbId, fullId, added, from (1 = «يبدأ من»)]
  res.p = products.map(function (p) {
    return [p.code, p.brand_code, p.desc, p.show_price === 'yes' ? p.price : '', p.details, p.cat, p.sub, p.thumb_id, p.full_id, p.date_added, p.price_from === 'yes' ? 1 : 0];
  });
  res.flash = {};
  res.flashOpen = s.flash_closed !== 'yes';
  if (res.flashOpen) {
    var shown = {};
    products.forEach(function (p) { if (p.show_price === 'yes' && p.price && p.price_from !== 'yes') shown[p.code] = true; });
    todayOffers_().forEach(function (f) { if (shown[f.code]) res.flash[f.code] = [f.new_price, f.discount]; });
  }
  return res;
}

function todayOffers_() {
  var d = today_();
  return rows_('Flash').filter(function (f) { return f.date === d && f.cancelled !== 'yes'; });
}

// ===================================================================
// Tenant actions
// ===================================================================
function withTenant_(r, fn, write) {
  var key = String(r.k || ''), dev = String(r.d || '');
  if (key.length < 10) return { ok: false, err: 'link' };
  var run = function () {
    var t = rows_('Tenants').filter(function (x) { return x.link_code === key; })[0];
    if (!t || t.status !== 'active') return { ok: false, err: 'link' };
    // the link works on the first phone/browser that opens it; any other device is refused until a new link is made
    if (!t.device) {
      if (!dev) return { ok: false, err: 'link' };
      t.device = dev;
      writeRow_('Tenants', t);
    } else if (t.device !== dev) return { ok: false, err: 'link' };
    var res = fn(t, r);
    if (write && res && res.ok) clearCatalogCache_();
    return res;
  };
  return write ? withLock_(run) : run();
}

function tenantProducts_(t) {
  var raisedToday = today_();
  return rows_('Products').filter(function (p) { return p.brand_code === t.brand_code && p.status === 'normal'; }).map(function (p) {
    return {
      code: p.code, desc: p.desc, details: p.details, cat: p.cat, sub: p.sub, price: p.price,
      show: p.show_price === 'yes', avail: p.available === 'yes', thumb: photoUrl_(p.thumb_id, 400), full: photoUrl_(p.full_id, 1080),
      raisedToday: p.price_raised === raisedToday, from: p.price_from === 'yes', n: +(p.code.split('-').pop()) || 0
    };
  });
}

function tenantMe_(t, r) {
  var offer = todayOffers_().filter(function (f) { return f.brand_code === t.brand_code; })[0] || null;
  return {
    ok: true,
    t: { name: t.tenant_name, brand: t.brand_name, code: t.brand_code },
    cats: categories_(),
    products: tenantProducts_(t),
    offer: offer ? { code: offer.code, disc: +offer.discount, price: +offer.new_price, old: +offer.old_price } : null,
    flashClosed: getSetting_('flash_closed') === 'yes'
  };
}

function findProduct_(t, code) {
  return rows_('Products').filter(function (p) { return p.code === code && p.brand_code === t.brand_code && p.status === 'normal'; })[0];
}

function savePhoto_(folderKey, name, b64) {
  var bytes = Utilities.base64Decode(String(b64).replace(/^data:image\/\w+;base64,/, ''));
  if (bytes.length > 4000000) throw new Error('photo too big');
  var folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty(folderKey));
  var file = folder.createFile(Utilities.newBlob(bytes, 'image/jpeg', name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getId();
}
function trash_(id) { if (id) try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { } }

/** A mobile number (11 digits starting 01) written in the product text is refused: contacts are not put on products. */
function hasPhone_(s) {
  var t = toEn_(s).replace(/(\d)[\s\-.]+(?=\d)/g, '$1');
  return (t.match(/\d+/g) || []).some(function (d) { return /^01\d{9}$/.test(d); });
}
function checkProduct_(r) {
  var cats = categories_();
  var cat = cats.filter(function (c) { return c.n === r.cat; })[0];
  if (!cat) return 'cat';
  if (cat.subs.length && cat.subs.indexOf(r.sub) < 0) return 'sub';
  var desc = String(r.desc || '').trim();
  if (!desc || words_(desc) > 7) return 'desc';
  if (String(r.details || '').length > 200) return 'details';
  if (hasPhone_(desc) || hasPhone_(r.details)) return 'phone';
  return '';
}

function tenantSave_(t, r) {
  var bad = checkProduct_(r);
  if (bad) return { ok: false, err: bad };
  headOnce_('Products');
  var desc = toEn_(String(r.desc).trim()), details = toEn_(String(r.details || '').trim());
  var catObj = categories_().filter(function (c) { return c.n === r.cat; })[0];
  var cat = r.cat, sub = catObj.subs.length ? r.sub : '';
  // the price is needed to publish; «يبدأ من» only in FROM_CATS
  var price = toEn_(r.price).replace(/[^0-9]/g, '').replace(/^0+/, '');
  if (!price || price.length > 6) return { ok: false, err: 'price' };
  var from = r.from && catObj.from ? 'yes' : 'no';
  if (from === 'yes' && !details) return { ok: false, err: 'details' };
  if (r.code) {
    var p = findProduct_(t, r.code);
    if (!p) return { ok: false, err: 'gone' };
    // in Naii Flash today: the price stays as it is
    if (inFlash_(p.code) && (price !== p.price || from === 'yes')) return { ok: false, err: 'flash' };
    // a product from a pasted list is published together with its first photo
    var first = !p.thumb_id;
    if (first && !(r.full && r.thumb)) return { ok: false, err: 'photo' };
    if (r.full && r.thumb) {
      var oldF = p.full_id, oldT = p.thumb_id;
      p.full_id = savePhoto_('FULL', p.code + '.jpg', r.full);
      p.thumb_id = savePhoto_('THUMBS', p.code + '.jpg', r.thumb);
      trash_(oldF); trash_(oldT);
    }
    if (!p.price || +price > +p.price) p.price_raised = today_();
    p.desc = desc; p.details = details; p.cat = cat; p.sub = sub; p.price = price; p.price_from = from;
    if (first) { p.available = 'yes'; p.show_price = 'yes'; }
    writeRow_('Products', p);
    return { ok: true, code: p.code, published: first };
  }
  if (!r.full || !r.thumb) return { ok: false, err: 'photo' };
  var req = String(r.req || '');
  if (req) {
    var dup = rows_('Products').filter(function (p) { return p.req_id === req && p.brand_code === t.brand_code; })[0];
    if (dup) return { ok: true, code: dup.code };
  }
  var n = (+t.product_counter || 0) + 1;
  var code = t.brand_code + '-' + (n < 10 ? '0' + n : String(n));
  t.product_counter = String(n);
  writeRow_('Tenants', t);
  var row = {
    code: code, brand_code: t.brand_code, desc: desc, price: price, show_price: 'yes', details: details,
    cat: cat, sub: sub, available: 'yes', status: 'normal', date_added: nowText_(), price_raised: today_(), req_id: req, price_from: from
  };
  row.full_id = savePhoto_('FULL', code + '.jpg', r.full);
  row.thumb_id = savePhoto_('THUMBS', code + '.jpg', r.thumb);
  appendRow_('Products', row);
  return { ok: true, code: code };
}

/**
 * Adds a pasted list of products in one go, without photos. They are saved «not available»; the tenant adds
 * a photo to each from «منتجاتي», then turns it on herself (t.avail refuses a product with no photo).
 * r.items: [{desc, details, price, cat, sub}], at most 60. r.req makes a repeated send safe: nothing is added twice.
 */
function tenantBulk_(t, r) {
  var items = r.items;
  if (!Array.isArray(items) || !items.length || items.length > 60) return { ok: false, err: 'items' };
  var cats = categories_();
  var clean = [];
  for (var i = 0; i < items.length; i++) {
    var it = items[i] || {};
    var details = toEn_(String(it.details || '').trim());
    var bad = checkProduct_({ cat: it.cat, sub: it.sub, desc: toEn_(String(it.desc || '').trim()), details: details });
    if (bad) return { ok: false, err: bad, i: i };
    var price = toEn_(it.price).replace(/[^0-9]/g, '').replace(/^0+/, '');
    if (price.length > 6) return { ok: false, err: 'price', i: i };
    var cat = cats.filter(function (c) { return c.n === it.cat; })[0];
    clean.push({ desc: toEn_(String(it.desc).trim()), details: details, price: price, cat: it.cat, sub: cat.subs.length ? it.sub : '' });
  }
  var req = String(r.req || '');
  if (req) {
    var done = rows_('Products').filter(function (p) { return p.brand_code === t.brand_code && p.req_id.indexOf(req + ':') === 0; });
    if (done.length) return { ok: true, count: done.length, codes: done.map(function (p) { return p.code; }) };
  }
  var n = +t.product_counter || 0, now = nowText_(), day = today_();
  var rows = clean.map(function (c, i) {
    n++;
    return {
      code: t.brand_code + '-' + (n < 10 ? '0' + n : String(n)), brand_code: t.brand_code, full_id: '', thumb_id: '', desc: c.desc, price: c.price,
      show_price: 'yes', details: c.details, cat: c.cat, sub: c.sub, available: 'no', status: 'normal', date_added: now,
      price_raised: c.price ? day : '', req_id: req ? req + ':' + i : ''
    };
  });
  t.product_counter = String(n);
  writeRow_('Tenants', t);
  headOnce_('Products');
  appendRows_('Products', rows);
  return { ok: true, count: rows.length, codes: rows.map(function (p) { return p.code; }) };
}

/**
 * «منتج من صورة كتالوج»: reads the words in a photo of a catalogue page with Google Drive's own text reading
 * (free, Drive API advanced service), and gives them back in Arabic, line by line.
 * Arabic lines stay as they are; lines mostly in another language go through Google's free translation.
 * The photo stays in Drive only for these few seconds and is then deleted for good.
 */
function tenantOcr_(t, r) {
  var bytes;
  try { bytes = Utilities.base64Decode(String(r.img || '').replace(/^data:image\/\w+;base64,/, '')); } catch (e) { return { ok: false, err: 'img' }; }
  if (!bytes.length || bytes.length > 4000000) return { ok: false, err: 'img' };
  var limit = function (e) { return /too many|quota|limit|rate/i.test(String(e)) ? 'quota' : ''; };
  var id = '', text = '';
  try {
    id = Drive.Files.create({ name: 'ocr-' + t.brand_code + '-' + Date.now(), mimeType: 'application/vnd.google-apps.document' },
      Utilities.newBlob(bytes, 'image/jpeg', 'ocr.jpg')).id;
    text = DocumentApp.openById(id).getBody().getText();
  } catch (e) {
    logError_('ocr', e);
    return { ok: false, err: limit(e) || 'ocr' };
  } finally {
    if (id) try { Drive.Files.remove(id); } catch (e2) { }
  }
  var lines = String(text).split(/\r?\n/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(String);
  var idx = lines.map(function (x, i) {
    var ar = (x.match(/[\u0600-\u06FF]/g) || []).length, lat = (x.match(/[A-Za-z]/g) || []).length;
    return lat > ar ? i : -1;
  }).filter(function (i) { return i >= 0; });
  if (idx.length) {
    try {
      var out = LanguageApp.translate(idx.map(function (i) { return lines[i]; }).join('\n'), '', 'ar').split(/\r?\n/);
      if (out.length === idx.length) idx.forEach(function (i, k) { lines[i] = out[k].trim(); });
      else idx.forEach(function (i) { lines[i] = LanguageApp.translate(lines[i], '', 'ar').trim(); });
    } catch (e) {
      logError_('ocr-translate', e);
      return { ok: false, err: limit(e) || 'translate' };
    }
  }
  return { ok: true, lines: lines.map(function (x) { return toEn_(x); }).filter(String) };
}

function tenantAvail_(t, r) {
  var p = findProduct_(t, r.code);
  if (!p) return { ok: false, err: 'gone' };
  // a product from a pasted list has no photo yet: it cannot be shown to customers before it gets one
  if (r.on && !p.thumb_id) return { ok: false, err: 'photo' };
  p.available = r.on ? 'yes' : 'no';
  writeRow_('Products', p);
  if (!r.on) cancelOffer_(p.code);
  return { ok: true };
}

function inFlash_(code) { return todayOffers_().some(function (f) { return f.code === code; }); }

function tenantPrice_(t, r) {
  var p = findProduct_(t, r.code);
  if (!p) return { ok: false, err: 'gone' };
  if (inFlash_(p.code)) return { ok: false, err: 'flash' };
  var price = toEn_(r.price).replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
  if (!price || +price <= 0) return { ok: false, err: 'price' };
  if (!p.price || +price > +p.price) p.price_raised = today_();
  p.price = price;
  writeRow_('Products', p);
  return { ok: true, price: price, raisedToday: p.price_raised === today_() };
}

function tenantShow_(t, r) {
  var p = findProduct_(t, r.code);
  if (!p) return { ok: false, err: 'gone' };
  if (inFlash_(p.code)) return { ok: false, err: 'flash' };
  p.show_price = r.on ? 'yes' : 'no';
  writeRow_('Products', p);
  return { ok: true };
}

function tenantDelete_(t, r) {
  var p = findProduct_(t, r.code);
  if (!p) return { ok: true };
  p.status = 'deleted';
  writeRow_('Products', p);
  trash_(p.full_id); trash_(p.thumb_id);
  cancelOffer_(p.code);
  return { ok: true };
}

function cancelOffer_(code) {
  todayOffers_().forEach(function (f) { if (f.code === code) { f.cancelled = 'yes'; writeRow_('Flash', f); } });
}

function tenantFlash_(t, r) {
  var disc = +r.disc;
  if (DISCOUNTS.indexOf(disc) < 0) return { ok: false, err: 'disc' };
  if (todayOffers_().some(function (f) { return f.brand_code === t.brand_code; })) return { ok: false, err: 'has' };
  var p = findProduct_(t, r.code);
  if (!p || p.available !== 'yes' || p.show_price !== 'yes' || !p.price) return { ok: false, err: 'gone' };
  if (p.price_from === 'yes') return { ok: false, err: 'from' };
  if (p.price_raised === today_()) return { ok: false, err: 'raised' };
  var newPrice = Math.floor(+p.price * (100 - disc) / 100);
  appendRow_('Flash', { date: today_(), brand_code: t.brand_code, code: p.code, discount: disc, new_price: newPrice, old_price: p.price, cancelled: 'no', time: nowText_() });
  return { ok: true, offer: { code: p.code, disc: disc, price: newPrice, old: +p.price } };
}

function tenantFlashCancel_(t, r) {
  todayOffers_().forEach(function (f) { if (f.brand_code === t.brand_code) { f.cancelled = 'yes'; writeRow_('Flash', f); } });
  return { ok: true };
}

// ===================================================================
// Admin actions
// ===================================================================
function withAdmin_(r, fn, write) {
  var key = getSetting_('admin_key');
  if (!key || String(r.k || '') !== key) return { ok: false, err: 'admin' };
  if (!write) return fn(r);
  return withLock_(function () {
    var res = fn(r);
    if (res && res.ok) clearCatalogCache_();
    return res;
  });
}

function tenantLink_(t) { return APP_URL + 't/#' + t.link_code; }

function tenantSummary_(t, prods) {
  var mine = prods.filter(function (p) { return p.brand_code === t.brand_code; });
  var avail = mine.filter(function (p) { return p.available === 'yes'; });
  var cats = [];
  categories_().forEach(function (c) { if (avail.some(function (p) { return p.cat === c.n; })) cats.push(c.n); });
  return {
    code: t.brand_code, brand: t.brand_name, name: t.tenant_name, phone: t.whatsapp, status: t.status,
    count: mine.length, avail: avail.length, cats: cats, link: tenantLink_(t), locked: +t.product_counter > 0
  };
}

function adminList_(r) {
  var prods = rows_('Products').filter(function (p) { return p.status === 'normal'; });
  var tenants = rows_('Tenants').filter(function (t) { return t.status !== 'deleted'; });
  var list = tenants.map(function (t) { return tenantSummary_(t, prods); });
  var active = list.filter(function (t) { return t.status === 'active'; });
  return {
    ok: true,
    tenants: list,
    counters: { active: active.length, stopped: list.length - active.length, inCatalog: active.reduce(function (a, t) { return a + t.avail; }, 0) },
    flash: { open: getSetting_('flash_closed') !== 'yes', count: todayOffers_().length },
    catalogUrl: APP_URL
  };
}

function adminTenant_(r) {
  var t = rows_('Tenants').filter(function (x) { return x.brand_code === r.code && x.status !== 'deleted'; })[0];
  if (!t) return { ok: false, err: 'gone' };
  var prods = rows_('Products').filter(function (p) { return p.status === 'normal'; });
  return { ok: true, t: tenantSummary_(t, prods) };
}

function adminSave_(r) {
  var brand = String(r.brand || '').trim(), name = String(r.name || '').trim();
  var phone = toEn_(r.phone).replace(/[^0-9+]/g, ''), code = String(r.newCode || '').trim();
  if (!brand || !name || !phone || !code) return { ok: false, err: 'missing' };
  if (!/^[A-Za-z]+$/.test(code)) return { ok: false, err: 'codeLetters' };
  var all = rows_('Tenants');
  var taken = all.some(function (x) { return x.brand_code.toLowerCase() === code.toLowerCase() && x.brand_code !== r.code; });
  if (taken) return { ok: false, err: 'codeTaken' };
  if (r.code) {
    var t = all.filter(function (x) { return x.brand_code === r.code && x.status !== 'deleted'; })[0];
    if (!t) return { ok: false, err: 'gone' };
    if (code !== t.brand_code && +t.product_counter > 0) return { ok: false, err: 'codeLocked' };
    t.brand_name = brand; t.tenant_name = name; t.whatsapp = phone; t.brand_code = code;
    writeRow_('Tenants', t);
    return { ok: true, t: tenantSummary_(t, []) };
  }
  var nt = appendRow_('Tenants', {
    brand_code: code, brand_name: brand, tenant_name: name, whatsapp: phone, link_code: randomCode_(24),
    status: 'active', product_counter: '0', date_added: nowText_(), date_deleted: ''
  });
  return { ok: true, t: tenantSummary_(nt, []) };
}

function findTenantRow_(code) { return rows_('Tenants').filter(function (x) { return x.brand_code === code && x.status !== 'deleted'; })[0]; }

function adminStatus_(r) {
  var t = findTenantRow_(r.code);
  if (!t) return { ok: false, err: 'gone' };
  t.status = r.on ? 'active' : 'stopped';
  writeRow_('Tenants', t);
  return { ok: true };
}

function adminNewLink_(r) {
  var t = findTenantRow_(r.code);
  if (!t) return { ok: false, err: 'gone' };
  t.link_code = randomCode_(24);
  t.device = '';
  writeRow_('Tenants', t);
  return { ok: true, link: tenantLink_(t), brand: t.brand_name };
}

function adminDelete_(r) {
  var t = findTenantRow_(r.code);
  if (!t) return { ok: false, err: 'gone' };
  t.status = 'deleted';
  t.date_deleted = today_();
  t.link_code = 'deleted-' + randomCode_(12);
  writeRow_('Tenants', t);
  var del = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('DELETED'));
  rows_('Products').forEach(function (p) {
    if (p.brand_code !== t.brand_code || p.status === 'deleted') return;
    p.status = 'deleted';
    writeRow_('Products', p);
    [p.full_id, p.thumb_id].forEach(function (id) {
      if (!id) return;
      try { var f = DriveApp.getFileById(id); f.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); f.moveTo(del); } catch (e) { }
    });
  });
  todayOffers_().forEach(function (f) { if (f.brand_code === t.brand_code) { f.cancelled = 'yes'; writeRow_('Flash', f); } });
  return { ok: true };
}

function adminFlashList_(r) {
  var prods = {};
  rows_('Products').forEach(function (p) { if (p.status === 'normal') prods[p.code] = p; });
  var names = {};
  rows_('Tenants').forEach(function (t) { if (t.status === 'active') names[t.brand_code] = t.brand_name; });
  var offers = todayOffers_().filter(function (f) { return prods[f.code] && names[f.brand_code]; }).map(function (f) {
    var p = prods[f.code];
    return { code: f.code, brand: names[f.brand_code] || f.brand_code, desc: p.desc, price: +f.new_price, old: +f.old_price, disc: +f.discount, thumb: photoUrl_(p.thumb_id, 400) };
  });
  return { ok: true, open: getSetting_('flash_closed') !== 'yes', offers: offers };
}

function adminFlashCancel_(r) { cancelOffer_(r.code); return { ok: true }; }

// --- Settings behind the daily access code (day then month, Egypt time) ---
function adminCode_(r) { return checkCode_(r.code); }

function checkCode_(code) {
  var p = PropertiesService.getScriptProperties();
  var st = JSON.parse(p.getProperty('SET_TRIES') || '{"n":0,"until":0}');
  if (st.until > Date.now()) return { ok: false, err: 'locked', until: Utilities.formatDate(new Date(st.until), TZ, 'h:mm') };
  var today = Utilities.formatDate(new Date(), TZ, 'ddMM');
  if (toEn_(code) === today) {
    if (st.n) p.setProperty('SET_TRIES', '{"n":0,"until":0}');
    return { ok: true };
  }
  st.n = (st.n || 0) + 1;
  if (st.n >= 3) {
    st = { n: 0, until: Date.now() + 15 * 60000 };
    p.setProperty('SET_TRIES', JSON.stringify(st));
    return { ok: false, err: 'locked', until: Utilities.formatDate(new Date(st.until), TZ, 'h:mm') };
  }
  p.setProperty('SET_TRIES', JSON.stringify(st));
  return { ok: false, err: 'code', left: 3 - st.n };
}

function withSettings_(r, fn, write) {
  return withAdmin_(r, function () {
    var c = checkCode_(r.code);
    if (!c.ok) return c;
    var res = fn(r);
    if (write && res && res.ok) clearCatalogCache_();
    return res;
  });
}

function adminSettings_(r) {
  var s = settings_();
  return { ok: true, locked: s.catalog_locked === 'yes', flashClosed: s.flash_closed === 'yes', orders: ordersNumber_(), flashCount: todayOffers_().length };
}

function adminSet_(r) {
  return withLock_(function () {
    if (r.what === 'lock') setSetting_('catalog_locked', r.on ? 'yes' : 'no');
    else if (r.what === 'flash') setSetting_('flash_closed', r.on ? 'yes' : 'no');
    else if (r.what === 'orders') {
      var n = toEn_(r.value).replace(/[^0-9]/g, '');
      if (!/^01[0-9]{9}$/.test(n)) return { ok: false, err: 'number' };
      setSetting_('orders_number', n);
    } else return { ok: false, err: 'unknown' };
    return adminSettings_(r);
  });
}

function adminNewKey_(r) {
  return withLock_(function () {
    var key = randomCode_(32);
    setSetting_('admin_key', key);
    setSetting_('admin_url', APP_URL + 'admin/#' + key);
    return { ok: true, url: APP_URL + 'admin/#' + key };
  });
}

// ===================================================================
// Nightly jobs (trigger, about 00:15 Egypt time)
// ===================================================================
function nightly() {
  clearCatalogCache_();
  try { eraseOldDeleted_(); } catch (e) { logError_('nightly-erase', e); }
  try { dailySummary_(); } catch (e) { logError_('nightly-summary', e); }
}

/** Day 31 after a tenant is deleted: erase her product rows and photos (her tenant row stays). */
function eraseOldDeleted_() {
  var limit = Utilities.formatDate(new Date(Date.now() - 30 * 86400000), TZ, 'yyyy-MM-dd');
  var gone = {};
  rows_('Tenants').forEach(function (t) { if (t.status === 'deleted' && t.date_deleted && t.date_deleted < limit) gone[t.brand_code] = true; });
  if (!Object.keys(gone).length) return;
  withLock_(function () {
    var sh = sheet_('Products');
    var rows = rows_('Products');
    for (var i = rows.length - 1; i >= 0; i--) {
      var p = rows[i];
      if (gone[p.brand_code]) { trash_(p.full_id); trash_(p.thumb_id); sh.deleteRow(p._row); }
    }
    delete ROWS_.Products;
  });
}

function weeklyBackup() {
  var folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('BACKUPS'));
  DriveApp.getFileById(ss_().getId()).makeCopy('Naii Database backup ' + today_(), folder);
}

function monthlyAnalytics() { analyticsFile_(); }

// ===================================================================
// Statistics (one Sheet per month in «03 الإحصاءات - Analytics»)
// ===================================================================
var LOG_HEAD = ['الوقت', 'اليوم', 'الساعة', 'يوم الأسبوع', 'رقم الجهاز', 'جديدة', 'الحدث', 'قيمة 1', 'قيمة 2', 'قيمة 3', 'الجهاز', 'المتصفح', 'الشاشة', 'رمز الموبايل'];
var SUM_HEAD = ['اليوم', 'الزيارات', 'عميلات مختلفات', 'جديدات', 'زيارات بلا نقرة', 'متوسط مدة الزيارة (ث)', 'متوسط زمن التحميل (ث)', 'فشل التحميل', 'محاولة تلقائية نجحت',
  'سلات بدأت', 'ضغطات إرسال', 'ضغطات إنسخي الطلب', 'نسبة التخلي %', 'متوسط المنتجات المختلفة', 'متوسط القطع', 'طلبات فيها ملاحظة %', 'تحذير الطلب الكبير',
  'تحذير غير متاح', 'أعلى 5 أقسام', 'أعلى 5 منتجات إضافة', 'دخول التاجرات', 'أخطاء الخادم', 'أعلى زيارات في دقيقة'];
var DEFS = [
  ['القيمة / Value', 'معناها / Meaning', 'أهميتها / Importance'],
  ['الزيارات', 'عدد مرات فتح الكتالوج', 'حجم الاستخدام العام'],
  ['عميلات مختلفات', 'عدد الأجهزة المختلفة (رقم مجهول)', 'العدد الحقيقي للعميلات النشطات'],
  ['جديدات وعائدات', 'أول زيارة لهذا الجهاز أو لا', 'هل تنمو القاعدة وهل يعدن'],
  ['الزيارات بالساعة', 'توزيع الفتح على ساعات اليوم', 'أفضل وقت للنشر'],
  ['الزيارات بيوم الأسبوع', 'الفتح حسب اليوم', 'أيام الإقبال والفتور'],
  ['مدة الزيارة', 'ثوانٍ من الفتح للمغادرة', 'هل الكتالوج يستحق التصفح'],
  ['عدد الصفحات في الزيارة', 'كم صفحة فتحت العميلة', 'عمق التصفح'],
  ['زيارات بلا نقرة', 'فتحت الرابط ثم غادرت دون أي نقرة', 'هل الصفحة الأولى جذابة'],
  ['الجهاز', 'أندرويد أو آيفون أو كمبيوتر', 'اتجاه التصميم والاختبار'],
  ['المتصفح', 'Chrome أو Safari أو داخل واتساب وإنستجرام', 'يكشف مشكلة المتصفح الداخلي'],
  ['حجم الشاشة', 'العرض والارتفاع', 'هل تتسع الأزرار على الموبايلات الصغيرة'],
  ['فتحات كل قسم', 'مرات فتح كل قسم من الـ12', 'ترتيب الأقسام وأين الاهتمام'],
  ['فتحات القسم الفرعي', 'مرات فتح كل فرع', 'تفاصيل الاهتمام'],
  ['أقسام فارغة فُتحت', 'قسم أو فرع بلا منتجات متاحة فُتح', 'طلب غير ملبّى: ابحثي عن تاجرات'],
  ['أبعد منتج وصلت إليه', 'كم منتجاً مرّت عليه في القسم', 'هل الأقسام الطويلة تُقرأ للنهاية'],
  ['مشاهدات المنتج', 'فتح صفحة المنتج', 'أي منتج يلفت النظر'],
  ['تكبير الصورة', 'فتح الصورة بملء الشاشة', 'جودة الصورة وجاذبيتها'],
  ['إضافات للسلة', 'مرات الإضافة للسلة', 'أقوى إشارة اهتمام'],
  ['نسبة المشاهدة إلى الإضافة', 'الإضافات ÷ المشاهدات', 'جودة المنتج والوصف والسعر'],
  ['منتجات لا تُشاهد', 'لم تُفتح منذ 30 يوماً', 'تنبيه التاجرة لتحسين الصورة أو الوصف'],
  ['الأعلى إضافة', 'أكثر منتجات تُضاف', 'ما يُنصح التاجرات بإنتاجه'],
  ['سلات بدأت', 'أول إضافة في الزيارة', 'نية الشراء'],
  ['ضغطات إرسال', 'ضغط زر الإرسال على واتساب (ليس طلباً مؤكداً)', 'أقرب رقم للطلبات'],
  ['نسبة التخلي', 'سلات بدأت ولم تُرسل', 'أين نخسر الطلبات'],
  ['متوسط المنتجات المختلفة', 'في الطلب الواحد', 'حجم الطلب'],
  ['متوسط القطع', 'مجموع الكميات', 'حجم الطلب'],
  ['طلبات فيها ملاحظة', 'نسبة الطلبات التي كُتبت لها ملاحظة', 'هل ميزة الملاحظة مفيدة'],
  ['ضغطات إنسخي الطلب', 'بديل عند عدم فتح واتساب', 'تكشف مشكلة فتح واتساب'],
  ['إنسخي الطلب من صندوق ما بعد الفتح', 'واتساب لم يفتح بعد الإرسال', 'نفس الغرض'],
  ['حذف من السلة', 'إزالة منتج بعد إضافته', 'تردد العميلة'],
  ['تحذير الطلب الكبير', 'رابط الطلب أطول من الطول الآمن', 'هل الحد يزعج'],
  ['تحذير غير متاح', 'منتج اختفى بعد إضافته', 'تحديث التاجرات للتوفر'],
  ['تحذير الرقم غير مضبوط', 'رقم الطلبات فارغ', 'خطأ إداري يجب إصلاحه فوراً'],
  ['طلبات كل عميلة', 'عدد ضغطات الإرسال لكل رمز موبايل', 'نسبة العميلات الدائمات (10 مرات، 5 مرات أو أقل)'],
  ['مشاهدات البراند', 'مرات فتح منتجات كل براند', 'قيمة الرف عند كل تاجرة'],
  ['إضافات السلة بالبراند', 'ترتيب البراندات حسب الإضافة', 'قرار التجديد والتسعير'],
  ['دخول التاجرة من رابطها', 'مرات فتح شاشاتها', 'تعرفين من لا تستخدم النظام'],
  ['أخطاء رفع الصور', 'محاولات رفع فشلت', 'مشاكل التاجرات التقنية'],
  ['زمن التحميل', 'ثوانٍ حتى ظهور الأقسام', 'أهم رقم لتجربة العميلة'],
  ['فشل التحميل', 'مرات «تعذر تحميل الكتالوج»', 'إنذار مبكر للسعة'],
  ['محاولة تلقائية نجحت', 'نجاح الإعادة بعد فشل أول', 'تثبت جدوى الإعادة التلقائية'],
  ['أخطاء الخادم', 'أخطاء في Apps Script', 'اكتشاف الأعطال'],
  ['ذروة الطلبات', 'أعلى عدد زيارات في دقيقة واحدة', 'هل نقترب من حد الـ30'],
  ['', '', ''],
  ['أسماء الأحداث في تبويب Log', 'visit, cat, sub, empty, far, view, photo, add, remove, cart_start, send, copy, copy_box, big, gone, nonum, fail, retry_ok, leave, tenant_open, upload_fail, server_error', 'الحدث مكتوب في عمود «الحدث» والقيم في «قيمة 1/2/3»']
];

function analyticsFile_() {
  var month = Utilities.formatDate(new Date(), TZ, 'yyyy-MM');
  var id = getSetting_('analytics_file_id');
  if (id) {
    try {
      var cur = SpreadsheetApp.openById(id);
      var nm = cur.getName();
      if (nm.indexOf('Naii Analytics ' + month) === 0) {
        var log = cur.getSheetByName('Log');
        if (log.getLastRow() * LOG_HEAD.length < 8000000) return cur;
      }
    } catch (e) { }
  }
  var folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('ANALYTICS'));
  var name = 'Naii Analytics ' + month;
  for (var i = 2; folder.getFilesByName(name).hasNext(); i++) {
    var f = SpreadsheetApp.open(folder.getFilesByName(name).next());
    if (f.getSheetByName('Log') && f.getSheetByName('Log').getLastRow() * LOG_HEAD.length < 8000000) { setSetting_('analytics_file_id', f.getId()); return f; }
    name = 'Naii Analytics ' + month + ' (' + i + ')';
  }
  var ss = SpreadsheetApp.create(name);
  DriveApp.getFileById(ss.getId()).moveTo(folder);
  ss.setSpreadsheetTimeZone(TZ);
  var defs = ss.getSheets()[0].setName('اقرأيني: التعريفات');
  defs.getRange(1, 1, DEFS.length, 3).setValues(DEFS);
  defs.getRange(1, 1, 1, 3).setFontWeight('bold');
  defs.setColumnWidths(1, 3, 260);
  var log = ss.insertSheet('Log');
  log.getRange(1, 1, 1, LOG_HEAD.length).setValues([LOG_HEAD]).setFontWeight('bold');
  log.setFrozenRows(1);
  var sum = ss.insertSheet('ملخص يومي');
  sum.getRange(1, 1, 1, SUM_HEAD.length).setValues([SUM_HEAD]).setFontWeight('bold');
  sum.setFrozenRows(1);
  setSetting_('analytics_file_id', ss.getId());
  return ss;
}

function mobileCode_(m) {
  var n = toEn_(m).replace(/[^0-9]/g, '');
  if (!/^01[0-9]{9}$/.test(n)) return '';
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, n).map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

/** Batched events from the customer page: {ev:[[event,x1,x2,x3,clientMs]], vid, isNew, dev, br, scr, m} */
function saveStats_(r) {
  var ev = (r.ev || []).slice(0, 300);
  if (!ev.length) return;
  var mob = r.m ? mobileCode_(r.m) : '';
  var now = new Date();
  var rows = ev.map(function (e) {
    var d = e[4] ? new Date(+e[4]) : now;
    if (Math.abs(d - now) > 86400000) d = now;
    return [Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH:mm:ss'), Utilities.formatDate(d, TZ, 'yyyy-MM-dd'), Utilities.formatDate(d, TZ, 'HH'),
      Utilities.formatDate(d, TZ, 'EEE'), String(r.vid || '').slice(0, 40), r.isNew ? 'yes' : 'no', String(e[0] || '').slice(0, 30),
      String(e[1] == null ? '' : e[1]).slice(0, 120), String(e[2] == null ? '' : e[2]).slice(0, 120), String(e[3] == null ? '' : e[3]).slice(0, 120),
      String(r.dev || '').slice(0, 20), String(r.br || '').slice(0, 30), String(r.scr || '').slice(0, 20), e[0] === 'send' ? mob : ''];
  });
  withLock_(function () {
    var log = analyticsFile_().getSheetByName('Log');
    log.getRange(log.getLastRow() + 1, 1, rows.length, LOG_HEAD.length).setValues(rows);
  });
}

function logEvent_(name, x1, x2, x3) {
  try { saveStats_({ ev: [[name, x1, x2, x3]], vid: 'server' }); } catch (e) { }
}
function logError_(where, err) {
  try { console.error(where, err); saveStats_({ ev: [['server_error', where, String(err && err.message || err).slice(0, 110), '']], vid: 'server' }); } catch (e) { }
}

/** Writes yesterday's summary row as fixed values (no formulas). */
function dailySummary_() {
  var day = Utilities.formatDate(new Date(Date.now() - 12 * 3600000), TZ, 'yyyy-MM-dd');
  var base = 'Naii Analytics ' + day.slice(0, 7);
  var folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('ANALYTICS'));
  var files = [], it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(); if (f.getName().indexOf(base) === 0) files.push(f); }
  if (!files.length) return;
  files.sort(function (a, b) { return a.getName().length - b.getName().length || (a.getName() < b.getName() ? -1 : 1); });
  var p = PropertiesService.getScriptProperties();
  var rows = [];
  files.forEach(function (file) {
    var log = SpreadsheetApp.open(file).getSheetByName('Log');
    if (!log) return;
    var key = 'SUM_FROM_' + file.getId();
    var from = Math.max(+(p.getProperty(key) || 2), 2), last = log.getLastRow();
    if (last < from) return;
    var vals = log.getRange(from, 1, last - from + 1, LOG_HEAD.length).getDisplayValues();
    var keep = vals.length;
    for (var i = 0; i < vals.length; i++) { if (vals[i][1] > day) { keep = i; break; } if (vals[i][1] === day) rows.push(vals[i]); }
    p.setProperty(key, String(from + keep));
  });
  writeSummary_(SpreadsheetApp.open(files[0]), day, rows);
}

function writeSummary_(ss, day, rows) {
  var by = function (name) { return rows.filter(function (r) { return r[6] === name; }); };
  var visits = by('visit'), leaves = by('leave'), sends = by('send'), starts = by('cart_start');
  var uniq = {}, fresh = {}, perMin = {};
  visits.forEach(function (r) { uniq[r[4]] = 1; if (r[5] === 'yes') fresh[r[4]] = 1; var m = r[0].slice(0, 16); perMin[m] = (perMin[m] || 0) + 1; });
  var avg = function (list, idx) { var n = list.filter(function (r) { return r[idx] !== ''; }); return n.length ? Math.round(n.reduce(function (a, r) { return a + (+r[idx] || 0); }, 0) / n.length * 10) / 10 : ''; };
  var top = function (list, idx) {
    var c = {}; list.forEach(function (r) { c[r[idx]] = (c[r[idx]] || 0) + 1; });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 5).map(function (k) { return k + ' (' + c[k] + ')'; }).join('، ');
  };
  var row = [day, visits.length, Object.keys(uniq).length, Object.keys(fresh).length, leaves.filter(function (r) { return r[9] === '0'; }).length,
    avg(leaves, 7), avg(visits, 7), by('fail').length, by('retry_ok').length, starts.length, sends.length, by('copy').length + by('copy_box').length,
    starts.length ? Math.round((1 - Math.min(sends.length, starts.length) / starts.length) * 100) : '', avg(sends, 7), avg(sends, 8),
    sends.length ? Math.round(sends.filter(function (r) { return r[9] === 'yes'; }).length / sends.length * 100) : '',
    by('big').length, by('gone').length, top(by('cat'), 7), top(by('add'), 7), by('tenant_open').length, by('server_error').length,
    Object.keys(perMin).reduce(function (a, k) { return Math.max(a, perMin[k]); }, 0)];
  var sum = ss.getSheetByName('ملخص يومي');
  sum.getRange(sum.getLastRow() + 1, 1, 1, row.length).setValues([row]);
}
