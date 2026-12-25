/**
 * Orion Digital Apps Portal — Google Apps Script Backend
 * PT. Orion Neoteknologi Ekosistem (ONE Messaging Workspace v1.0)
 *
 * PETUNJUK CEPAT:
 * 1. Jalankan fungsi setupDatabase() satu kali dari editor Apps Script.
 * 2. Login awal menggunakan akun Admin: admin@orion.co.id / Orion@2026
 *    (segera ganti kata sandi melalui menu Profil > Keamanan & Sesi).
 * 3. Lengkapi kolom URL di spreadsheet DB_OrionPortal > tab "Apps"
 *    dengan URL /exec masing-masing aplikasi internal.
 */

var DEFAULT_DB_ID = '1UqEDaLAPkY846bOW1b6nweI8RN8Yevb7ko6qFcjicuQ';
var DB_PROP_KEY = 'ORION_PORTAL_DB_ID';
var APP_CACHE_KEY = 'ORION_APPS_LIST_V1';
var APP_CACHE_TTL_SEC = 300; // 5 menit
var SHEET_USERS = 'Users';
var SHEET_APPS = 'Apps';
var SHEET_SESSIONS = 'Sessions';
var SHEET_LOGS = 'Logs';
var PASSWORD_PEPPER = 'ORION_NEOTEK_PORTAL_2026_V1';

function doGet(e) {
  var tpl = HtmlService.createTemplateFromFile('Index');
  tpl.initialView = (e && e.parameter && e.parameter.page) ? String(e.parameter.page) : '';
  return tpl.evaluate()
    .setTitle('Orion Digital Apps Portal — PT. Orion Neoteknologi Ekosistem')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function getDb_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(DB_PROP_KEY) || DEFAULT_DB_ID;
  if (id !== DEFAULT_DB_ID) {
    props.setProperty(DB_PROP_KEY, DEFAULT_DB_ID);
    id = DEFAULT_DB_ID;
  }
  return SpreadsheetApp.openById(id);
}

function setupDatabase() {
  var ss = setupDatabaseInternal_();
  Logger.log('Database siap digunakan: ' + ss.getName() + ' | URL: ' + ss.getUrl());
  return { ok: true, name: ss.getName(), url: ss.getUrl(), id: ss.getId() };
}

function setupDatabaseInternal_() {
  var props = PropertiesService.getScriptProperties();
  var ss = SpreadsheetApp.openById(DEFAULT_DB_ID);
  props.setProperty(DB_PROP_KEY, DEFAULT_DB_ID);

  var shUsers = ensureSheet_(ss, SHEET_USERS, [
    'UserID', 'NamaLengkap', 'Email', 'PasswordHash', 'Salt', 'Divisi', 'Role',
    'Telepon', 'Status', 'DefaultLayout', 'Timezone', 'OpenNewTab',
    'Notifications', 'PinnedAppsJSON', 'LastLogin', 'CreatedAt'
  ]);
  if (shUsers.getLastRow() < 2) {
    var salt = generateSalt_();
    var nowStr = formatIsoNow_();
    shUsers.appendRow([
      'ORN-0001',
      'Administrator Orion',
      'admin@orion.co.id',
      hashPassword_('Orion@2026', salt),
      salt,
      'BOD & Manajemen',
      'ADMIN',
      '+62 812-0000-0000',
      'AKTIF',
      'grid',
      'WIB',
      true,
      true,
      '[]',
      '',
      nowStr
    ]);
  }

  var shApps = ensureSheet_(ss, SHEET_APPS, [
    'AppID', 'Title', 'Category', 'URL', 'Description', 'Icon',
    'IsBuiltIn', 'OpenNewTab', 'SortOrder', 'Status', 'CreatedBy', 'CreatedAt'
  ]);
  if (shApps.getLastRow() < 2) {
    var nowApp = formatIsoNow_();
    var seedApps = [
      ['app-kalkulator-harga', 'Kalkulator Harga', 'Sales & Marketing', '', 'Hitung estimasi harga, margin, dan skema tarif layanan secara cepat.', 'calculator', true, true, 1, 'AKTIF', 'system', nowApp],
      ['app-price-list', 'Price List Customer', 'Sales & Marketing', '', 'Daftar harga resmi dan referensi tarif khusus pelanggan.', 'tag', true, true, 2, 'AKTIF', 'system', nowApp],
      ['app-quotation', 'Quotation', 'Sales & Marketing', '', 'Buat, kelola, dan ekspor dokumen penawaran harga ke klien.', 'file-text', true, true, 3, 'AKTIF', 'system', nowApp],
      ['app-pipeline', 'Pipeline', 'Sales & Marketing', '', 'Pantau prospek, tahapan penjualan, dan status deal komersial.', 'trending-up', true, true, 4, 'AKTIF', 'system', nowApp],
      ['app-promosi', 'Promosi', 'Sales & Marketing', '', 'Kelola materi promosi, banner, dan kampanye layanan ONE Messaging.', 'megaphone', true, true, 5, 'AKTIF', 'system', nowApp],
      ['app-surat-masuk', 'Surat Masuk', 'Operasional & Legal', '', 'Registrasi, arsip digital, dan pelacakan disposisi surat masuk.', 'inbox', true, true, 6, 'AKTIF', 'system', nowApp],
      ['app-surat-keluar', 'Surat Keluar', 'Operasional & Legal', '', 'Penomoran otomatis, penerbitan, dan arsip surat keluar resmi.', 'send', true, true, 7, 'AKTIF', 'system', nowApp],
      ['app-rate-notif', 'Rate Notif', 'Operasional & Legal', '', 'Pembuatan dan pengiriman notifikasi perubahan tarif ke klien/operator.', 'bell', true, true, 8, 'AKTIF', 'system', nowApp],
      ['app-mou-tracking', 'MoU Tracking', 'Operasional & Legal', '', 'Monitoring masa berlaku, status tanda tangan, dan arsip dokumen MoU.', 'file-signature', true, true, 9, 'AKTIF', 'system', nowApp],
      ['app-finance', 'Finance App Baru', 'Finance & FAT', '', 'Monitoring transaksi keuangan, penagihan, dan laporan divisi FAT.', 'wallet', true, true, 10, 'AKTIF', 'system', nowApp],
      ['app-gaji-insentif', 'Gaji & Insentif', 'HR & Payroll', '', 'Pengelolaan payroll, THR, bonus insentif, dan komisi freelance.', 'users', true, true, 11, 'AKTIF', 'system', nowApp]
    ];
    shApps.getRange(2, 1, seedApps.length, seedApps[0].length).setValues(seedApps);
  }

  ensureSheet_(ss, SHEET_SESSIONS, [
    'Token', 'UserID', 'Email', 'RememberDevice', 'CreatedAt', 'ExpiresAt', 'Active'
  ]);

  ensureSheet_(ss, SHEET_LOGS, [
    'Timestamp', 'Action', 'Email', 'Detail'
  ]);

  // Tab bawaan (mis. Sheet1) tidak dihapus otomatis agar data yang sudah ada tetap aman.

  CacheService.getScriptCache().remove(APP_CACHE_KEY);
  return ss;
}

function ensureSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
  }
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#E6F4EB')
      .setFontColor('#0A4021');
    sh.setFrozenRows(1);
  }
  return sh;
}

function formatIsoNow_() {
  return new Date().toISOString();
}

function formatWibDate_(dateObj) {
  var d = dateObj || new Date();
  return Utilities.formatDate(d, 'Asia/Jakarta', 'dd/MM/yyyy, HH:mm') + ' WIB';
}

function generateSalt_() {
  return Utilities.getUuid().replace(/-/g, '').substring(0, 16);
}

function generateToken_() {
  return 'tok_' + Utilities.getUuid().replace(/-/g, '') + '_' + new Date().getTime();
}

function hashPassword_(plain, salt) {
  var raw = PASSWORD_PEPPER + '|' + salt + '|' + String(plain);
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
  return digest.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function sanitizeText_(val, maxLen) {
  var s = String(val === null || val === undefined ? '' : val).trim();
  if (maxLen && s.length > maxLen) {
    s = s.substring(0, maxLen);
  }
  return s;
}

function isValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function isValidUrl_(url) {
  var s = String(url || '').trim();
  if (!s) return true;
  return /^https?:\/\//i.test(s);
}

function parseBool_(v, fallback) {
  if (v === true || v === 'TRUE' || v === 'true' || v === 1) return true;
  if (v === false || v === 'FALSE' || v === 'false' || v === 0) return false;
  return fallback;
}

function safeJsonParse_(str, fallback) {
  try {
    return JSON.parse(String(str || ''));
  } catch (e) {
    return fallback;
  }
}

function logActivity_(action, email, detail) {
  try {
    var ss = getDb_();
    var sh = ss.getSheetByName(SHEET_LOGS);
    if (sh) {
      sh.appendRow([formatWibDate_(new Date()), action, email || '-', sanitizeText_(detail, 250)]);
    }
  } catch (e) {}
}

function getUserRowByEmail_(shUsers, email) {
  var target = String(email || '').trim().toLowerCase();
  var data = shUsers.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][2] || '').trim().toLowerCase() === target) {
      return { rowIndex: i + 1, values: data[i] };
    }
  }
  return null;
}

function getUserRowById_(shUsers, userId) {
  var target = String(userId || '').trim();
  var data = shUsers.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0] || '').trim() === target) {
      return { rowIndex: i + 1, values: data[i] };
    }
  }
  return null;
}

function mapUserPublic_(row) {
  var fullName = String(row[1] || 'Pengguna Orion');
  var initials = fullName
    .split(/\s+/)
    .filter(function (p) { return p.length > 0; })
    .slice(0, 2)
    .map(function (p) { return p.charAt(0).toUpperCase(); })
    .join('') || 'ON';
  return {
    userId: String(row[0] || ''),
    fullName: fullName,
    initials: initials,
    email: String(row[2] || ''),
    division: String(row[5] || 'Umum'),
    role: String(row[6] || 'USER'),
    phone: String(row[7] || ''),
    status: String(row[8] || 'AKTIF'),
    defaultLayout: String(row[9] || 'grid'),
    timezone: String(row[10] || 'WIB'),
    openNewTab: parseBool_(row[11], true),
    notifications: parseBool_(row[12], true),
    pinnedApps: safeJsonParse_(row[13], []),
    lastLogin: String(row[14] || '-')
  };
}

function createSession_(userId, email, rememberDevice) {
  var ss = getDb_();
  var sh = ss.getSheetByName(SHEET_SESSIONS);
  var token = generateToken_();
  var now = new Date();
  var ttlHours = rememberDevice ? (30 * 24) : 12;
  var expires = new Date(now.getTime() + ttlHours * 60 * 60 * 1000);
  sh.appendRow([
    token,
    userId,
    email,
    Boolean(rememberDevice),
    now.toISOString(),
    expires.toISOString(),
    true
  ]);
  CacheService.getScriptCache().put('SES_' + token, JSON.stringify({
    userId: userId,
    email: email,
    expiresMs: expires.getTime()
  }), 21600);
  return { token: token, expiresAt: expires.toISOString() };
}

function requireSession_(token) {
  var clean = String(token || '').trim();
  if (!clean) {
    return { ok: false, error: 'Sesi tidak ditemukan. Silakan masuk kembali.' };
  }
  var ss = getDb_();
  var cache = CacheService.getScriptCache();
  var cached = safeJsonParse_(cache.get('SES_' + clean), null);
  var nowMs = new Date().getTime();

  var userId = null;
  if (cached && cached.expiresMs > nowMs) {
    userId = cached.userId;
  } else {
    var shSes = ss.getSheetByName(SHEET_SESSIONS);
    var rows = shSes.getDataRange().getValues();
    for (var i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][0]) === clean) {
        var active = parseBool_(rows[i][6], false);
        var expMs = new Date(rows[i][5]).getTime();
        if (!active || isNaN(expMs) || expMs <= nowMs) {
          return { ok: false, error: 'Sesi Anda telah berakhir. Silakan masuk kembali.' };
        }
        userId = String(rows[i][1]);
        cache.put('SES_' + clean, JSON.stringify({
          userId: userId,
          email: String(rows[i][2]),
          expiresMs: expMs
        }), 21600);
        break;
      }
    }
  }
  if (!userId) {
    return { ok: false, error: 'Sesi tidak valid. Silakan masuk kembali.' };
  }
  var shUsers = ss.getSheetByName(SHEET_USERS);
  var userRec = getUserRowById_(shUsers, userId);
  if (!userRec) {
    return { ok: false, error: 'Akun pengguna tidak ditemukan.' };
  }
  if (String(userRec.values[8] || '').toUpperCase() !== 'AKTIF') {
    return { ok: false, error: 'Akun Anda sedang nonaktif. Hubungi administrator.' };
  }
  return { ok: true, userRec: userRec, ss: ss };
}

function readAppsCached_(ss) {
  var cache = CacheService.getScriptCache();
  var cached = cache.get(APP_CACHE_KEY);
  if (cached) {
    var parsed = safeJsonParse_(cached, null);
    if (Array.isArray(parsed)) return parsed;
  }
  var sh = (ss || getDb_()).getSheetByName(SHEET_APPS);
  var data = sh.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0] || String(row[9] || 'AKTIF').toUpperCase() !== 'AKTIF') continue;
    list.push({
      appId: String(row[0]),
      title: String(row[1]),
      category: String(row[2] || 'Sales & Marketing'),
      url: String(row[3] || '').trim(),
      description: String(row[4] || ''),
      icon: String(row[5] || 'link'),
      isBuiltIn: parseBool_(row[6], false),
      openNewTab: parseBool_(row[7], true),
      sortOrder: Number(row[8] || (i + 100)),
      createdBy: String(row[10] || 'system')
    });
  }
  list.sort(function (a, b) {
    return (a.sortOrder - b.sortOrder) || a.title.localeCompare(b.title);
  });
  try {
    cache.put(APP_CACHE_KEY, JSON.stringify(list), APP_CACHE_TTL_SEC);
  } catch (e) {}
  return list;
}

function canSeeAllDivisions_(userRow) {
  var role = String(userRow[6] || '').trim().toUpperCase();
  var division = String(userRow[5] || '').trim().toLowerCase();
  return role === 'ADMIN' || division === 'bod & manajemen';
}

function filterAppsForUser_(apps, userRow) {
  if (!Array.isArray(apps)) return [];
  if (canSeeAllDivisions_(userRow)) return apps;
  var userDiv = String(userRow[5] || '').trim().toLowerCase();
  return apps.filter(function (app) {
    return String(app.category || '').trim().toLowerCase() === userDiv;
  });
}

function apiLogin(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var email = sanitizeText_(payload && payload.email, 120).toLowerCase();
    var password = String((payload && payload.password) || '');
    var remember = Boolean(payload && payload.rememberDevice);

    if (!isValidEmail_(email)) {
      return { ok: false, error: 'Masukkan alamat email perusahaan yang valid.' };
    }
    if (!password) {
      return { ok: false, error: 'Kata sandi wajib diisi.' };
    }

    var ss = getDb_();
    var shUsers = ss.getSheetByName(SHEET_USERS);
    var rec = getUserRowByEmail_(shUsers, email);
    if (!rec) {
      return { ok: false, error: 'Email atau kata sandi tidak cocok.' };
    }
    if (String(rec.values[8] || '').toUpperCase() !== 'AKTIF') {
      return { ok: false, error: 'Akun Anda berstatus nonaktif. Hubungi administrator.' };
    }
    var salt = String(rec.values[4] || '');
    var expected = String(rec.values[3] || '');
    if (hashPassword_(password, salt) !== expected) {
      logActivity_('LOGIN_FAILED', email, 'Password tidak cocok');
      return { ok: false, error: 'Email atau kata sandi tidak cocok.' };
    }

    var lastLoginText = formatWibDate_(new Date());
    shUsers.getRange(rec.rowIndex, 15).setValue(lastLoginText);
    rec.values[14] = lastLoginText;

    var ses = createSession_(String(rec.values[0]), email, remember);
    logActivity_('LOGIN_SUCCESS', email, remember ? 'Ingat 30 hari' : 'Sesi standar');

    return {
      ok: true,
      token: ses.token,
      expiresAt: ses.expiresAt,
      user: mapUserPublic_(rec.values),
      apps: filterAppsForUser_(readAppsCached_(ss), rec.values)
    };
  } catch (err) {
    return { ok: false, error: 'Terjadi kesalahan server: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function apiRegister(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var fullName = sanitizeText_(payload && payload.fullName, 100);
    var email = sanitizeText_(payload && payload.email, 120).toLowerCase();
    var division = sanitizeText_(payload && payload.division, 60) || 'Sales & Marketing';
    var password = String((payload && payload.password) || '');
    var confirmPassword = String((payload && payload.confirmPassword) || '');
    var agreeTerms = Boolean(payload && payload.agreeTerms);

    if (fullName.length < 3) {
      return { ok: false, error: 'Nama lengkap minimal 3 karakter.' };
    }
    if (!isValidEmail_(email)) {
      return { ok: false, error: 'Format email perusahaan tidak valid.' };
    }
    if (password.length < 8) {
      return { ok: false, error: 'Kata sandi minimal 8 karakter.' };
    }
    if (password !== confirmPassword) {
      return { ok: false, error: 'Konfirmasi kata sandi tidak cocok.' };
    }
    if (!agreeTerms) {
      return { ok: false, error: 'Anda wajib menyetujui kebijakan penggunaan internal.' };
    }

    var ss = getDb_();
    var shUsers = ss.getSheetByName(SHEET_USERS);
    if (getUserRowByEmail_(shUsers, email)) {
      return { ok: false, error: 'Email tersebut sudah terdaftar. Silakan masuk.' };
    }

    var nextNum = shUsers.getLastRow();
    var userId = 'ORN-' + ('0000' + nextNum).slice(-4);
    var salt = generateSalt_();
    var newRow = [
      userId,
      fullName,
      email,
      hashPassword_(password, salt),
      salt,
      division,
      'USER',
      '',
      'AKTIF',
      'grid',
      'WIB',
      true,
      true,
      '[]',
      '',
      formatIsoNow_()
    ];
    shUsers.appendRow(newRow);
    logActivity_('REGISTER', email, 'Divisi: ' + division);

    return {
      ok: true,
      email: email,
      message: 'Akun berhasil dibuat. Silakan masuk menggunakan email dan kata sandi Anda.'
    };
  } catch (err) {
    return { ok: false, error: 'Gagal mendaftarkan akun: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function apiSsoGoogle() {
  try {
    var activeEmail = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
    if (!activeEmail) {
      return {
        ok: false,
        error: 'SSO Google tidak tersedia pada mode akses publik anonim. Gunakan email & kata sandi terdaftar.'
      };
    }
    var ss = getDb_();
    var shUsers = ss.getSheetByName(SHEET_USERS);
    var rec = getUserRowByEmail_(shUsers, activeEmail);
    if (!rec) {
      return {
        ok: false,
        error: 'Akun Google (' + activeEmail + ') belum terdaftar di portal. Silakan Daftar Akun terlebih dahulu.'
      };
    }
    var lastLoginText = formatWibDate_(new Date());
    shUsers.getRange(rec.rowIndex, 15).setValue(lastLoginText);
    rec.values[14] = lastLoginText;
    var ses = createSession_(String(rec.values[0]), activeEmail, true);
    logActivity_('LOGIN_SSO_GOOGLE', activeEmail, 'Berhasil via Google SSO');
    return {
      ok: true,
      token: ses.token,
      expiresAt: ses.expiresAt,
      user: mapUserPublic_(rec.values),
      apps: filterAppsForUser_(readAppsCached_(ss), rec.values)
    };
  } catch (err) {
    return { ok: false, error: 'SSO Google gagal: ' + err.message };
  }
}

function apiValidateSession(token) {
  var auth = requireSession_(token);
  if (!auth.ok) return auth;
  return {
    ok: true,
    user: mapUserPublic_(auth.userRec.values),
    apps: filterAppsForUser_(readAppsCached_(auth.ss), auth.userRec.values)
  };
}

function apiLogout(token) {
  try {
    var clean = String(token || '').trim();
    if (clean) {
      CacheService.getScriptCache().remove('SES_' + clean);
      var ss = getDb_();
      var shSes = ss.getSheetByName(SHEET_SESSIONS);
      var rows = shSes.getDataRange().getValues();
      for (var i = rows.length - 1; i >= 1; i--) {
        if (String(rows[i][0]) === clean) {
          shSes.getRange(i + 1, 7).setValue(false);
          logActivity_('LOGOUT', String(rows[i][2]), 'Keluar sesi tunggal');
          break;
        }
      }
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function apiLogoutAll(token) {
  var auth = requireSession_(token);
  if (!auth.ok) return auth;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var userId = String(auth.userRec.values[0]);
    var email = String(auth.userRec.values[2]);
    var shSes = auth.ss.getSheetByName(SHEET_SESSIONS);
    var rows = shSes.getDataRange().getValues();
    var cache = CacheService.getScriptCache();
    var revokedCount = 0;
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][1]) === userId && parseBool_(rows[i][6], false)) {
        shSes.getRange(i + 1, 7).setValue(false);
        cache.remove('SES_' + String(rows[i][0]));
        revokedCount++;
      }
    }
    logActivity_('LOGOUT_ALL', email, 'Mencabut ' + revokedCount + ' sesi');
    return { ok: true, revokedCount: revokedCount };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function apiGetApps(token, forceRefresh) {
  var auth = requireSession_(token);
  if (!auth.ok) return auth;
  if (forceRefresh) {
    CacheService.getScriptCache().remove(APP_CACHE_KEY);
  }
  return { ok: true, apps: filterAppsForUser_(readAppsCached_(auth.ss), auth.userRec.values) };
}

function apiAddApp(token, payload) {
  var auth = requireSession_(token);
  if (!auth.ok) return auth;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var title = sanitizeText_(payload && payload.title, 80);
    var userDiv = sanitizeText_(auth.userRec.values[5], 60) || 'Sales & Marketing';
    var category = canSeeAllDivisions_(auth.userRec.values)
      ? (sanitizeText_(payload && payload.category, 60) || userDiv)
      : userDiv;
    var url = sanitizeText_(payload && payload.url, 500);
    var description = sanitizeText_(payload && payload.description, 220);
    var icon = sanitizeText_(payload && payload.icon, 30) || 'link';
    var openNewTab = parseBool_(payload && payload.openNewTab, true);

    if (title.length < 2) {
      return { ok: false, error: 'Nama aplikasi minimal 2 karakter.' };
    }
    if (!url || !isValidUrl_(url)) {
      return { ok: false, error: 'URL wajib diawali http:// atau https://' };
    }

    var shApps = auth.ss.getSheetByName(SHEET_APPS);
    var appId = 'custom-' + new Date().getTime();
    var sortOrder = shApps.getLastRow() + 10;
    var creatorEmail = String(auth.userRec.values[2]);

    shApps.appendRow([
      appId,
      title,
      category,
      url,
      description || 'Link aplikasi internal tambahan.',
      icon,
      false,
      openNewTab,
      sortOrder,
      'AKTIF',
      creatorEmail,
      formatIsoNow_()
    ]);

    CacheService.getScriptCache().remove(APP_CACHE_KEY);
    logActivity_('ADD_APP', creatorEmail, title + ' (' + category + ')');

    return {
      ok: true,
      apps: filterAppsForUser_(readAppsCached_(auth.ss), auth.userRec.values),
      createdAppId: appId
    };
  } catch (err) {
    return { ok: false, error: 'Gagal menambahkan link: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function apiDeleteCustomApp(token, appId) {
  var auth = requireSession_(token);
  if (!auth.ok) return auth;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var target = String(appId || '').trim();
    var shApps = auth.ss.getSheetByName(SHEET_APPS);
    var data = shApps.getDataRange().getValues();
    var foundRow = -1;
    var title = '';
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === target) {
        if (parseBool_(data[i][6], false)) {
          return { ok: false, error: 'Aplikasi bawaan tidak dapat dihapus dari portal.' };
        }
        var isAdmin = String(auth.userRec.values[6] || '').toUpperCase() === 'ADMIN';
        var isOwner = String(data[i][10] || '').toLowerCase() === String(auth.userRec.values[2] || '').toLowerCase();
        if (!isAdmin && !isOwner) {
          return { ok: false, error: 'Hanya pembuat link atau Admin yang dapat menghapus aplikasi ini.' };
        }
        foundRow = i + 1;
        title = String(data[i][1]);
        break;
      }
    }
    if (foundRow === -1) {
      return { ok: false, error: 'Aplikasi tidak ditemukan.' };
    }
    shApps.deleteRow(foundRow);
    CacheService.getScriptCache().remove(APP_CACHE_KEY);
    logActivity_('DELETE_APP', String(auth.userRec.values[2]), title);
    return { ok: true, apps: filterAppsForUser_(readAppsCached_(auth.ss), auth.userRec.values) };
  } catch (err) {
    return { ok: false, error: 'Gagal menghapus link: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function apiTogglePin(token, appId) {
  var auth = requireSession_(token);
  if (!auth.ok) return auth;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var cleanId = String(appId || '').trim();
    var pinned = safeJsonParse_(auth.userRec.values[13], []);
    if (!Array.isArray(pinned)) pinned = [];
    var idx = pinned.indexOf(cleanId);
    var isPinned;
    if (idx >= 0) {
      pinned.splice(idx, 1);
      isPinned = false;
    } else {
      pinned.push(cleanId);
      isPinned = true;
    }
    var shUsers = auth.ss.getSheetByName(SHEET_USERS);
    shUsers.getRange(auth.userRec.rowIndex, 14).setValue(JSON.stringify(pinned));
    return { ok: true, pinnedApps: pinned, isPinned: isPinned };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function apiUpdateProfile(token, payload) {
  var auth = requireSession_(token);
  if (!auth.ok) return auth;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var fullName = sanitizeText_(payload && payload.fullName, 100);
    var division = sanitizeText_(payload && payload.division, 60);
    var phone = sanitizeText_(payload && payload.phone, 40);
    var defaultLayout = (payload && payload.defaultLayout === 'list') ? 'list' : 'grid';
    var tz = sanitizeText_(payload && payload.timezone, 10);
    if (['WIB', 'WITA', 'WIT'].indexOf(tz) === -1) tz = 'WIB';
    var openNewTab = parseBool_(payload && payload.openNewTab, true);
    var notifications = parseBool_(payload && payload.notifications, true);

    if (fullName.length < 3) {
      return { ok: false, error: 'Nama lengkap minimal 3 karakter.' };
    }

    var shUsers = auth.ss.getSheetByName(SHEET_USERS);
    var r = auth.userRec.rowIndex;
    shUsers.getRange(r, 2).setValue(fullName);
    if (division) shUsers.getRange(r, 6).setValue(division);
    shUsers.getRange(r, 8).setValue(phone);
    shUsers.getRange(r, 10).setValue(defaultLayout);
    shUsers.getRange(r, 11).setValue(tz);
    shUsers.getRange(r, 12).setValue(openNewTab);
    shUsers.getRange(r, 13).setValue(notifications);

    auth.userRec.values[1] = fullName;
    if (division) auth.userRec.values[5] = division;
    auth.userRec.values[7] = phone;
    auth.userRec.values[9] = defaultLayout;
    auth.userRec.values[10] = tz;
    auth.userRec.values[11] = openNewTab;
    auth.userRec.values[12] = notifications;

    logActivity_('UPDATE_PROFILE', String(auth.userRec.values[2]), 'Layout: ' + defaultLayout + ', TZ: ' + tz);
    return { ok: true, user: mapUserPublic_(auth.userRec.values), apps: filterAppsForUser_(readAppsCached_(auth.ss), auth.userRec.values) };
  } catch (err) {
    return { ok: false, error: 'Gagal menyimpan profil: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}

function apiChangePassword(token, payload) {
  var auth = requireSession_(token);
  if (!auth.ok) return auth;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var currentPw = String((payload && payload.currentPassword) || '');
    var newPw = String((payload && payload.newPassword) || '');
    var confirmPw = String((payload && payload.confirmPassword) || '');

    if (!currentPw) {
      return { ok: false, error: 'Kata sandi saat ini wajib diisi.' };
    }
    if (newPw.length < 8) {
      return { ok: false, error: 'Kata sandi baru minimal 8 karakter.' };
    }
    if (newPw !== confirmPw) {
      return { ok: false, error: 'Konfirmasi kata sandi baru tidak cocok.' };
    }

    var salt = String(auth.userRec.values[4] || '');
    var currentHash = String(auth.userRec.values[3] || '');
    if (hashPassword_(currentPw, salt) !== currentHash) {
      return { ok: false, error: 'Kata sandi saat ini salah.' };
    }

    var newSalt = generateSalt_();
    var shUsers = auth.ss.getSheetByName(SHEET_USERS);
    shUsers.getRange(auth.userRec.rowIndex, 4).setValue(hashPassword_(newPw, newSalt));
    shUsers.getRange(auth.userRec.rowIndex, 5).setValue(newSalt);

    logActivity_('CHANGE_PASSWORD', String(auth.userRec.values[2]), 'Kata sandi diperbarui');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'Gagal memperbarui kata sandi: ' + err.message };
  } finally {
    lock.releaseLock();
  }
}
