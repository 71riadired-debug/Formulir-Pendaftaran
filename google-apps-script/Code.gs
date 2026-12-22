/**
 * LokaKomputer — Backend Google Apps Script untuk Google Sheets
 * ============================================================
 * Petunjuk Singkat:
 * 1. Buat Google Sheet baru di Google Drive Anda.
 * 2. Klik menu Extensions (Ekstensi) -> Apps Script.
 * 3. Hapus isi default, lalu tempel seluruh kode ini ke Code.gs.
 * 4. Pilih fungsi `setupDatabase` di toolbar atas lalu klik Run (Jalankan) sekali.
 *    (Berikan izin akses saat diminta Google.)
 * 5. Opsional: Buka Project Settings -> Script Properties, tambahkan:
 *    - ADMIN_EMAIL = email Google admin Anda (misal: 71riadi.red@gmail.com)
 * 6. Klik Deploy -> New deployment -> pilih jenis "Web app":
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 7. Salin URL Web app (.../exec) dan tempelkan di menu "Sheet & Apps Script" aplikasi.
 */

var SCRIPT_VERSION = '1.0.0';

var SHEET_NAMES = {
  COURSES: 'Courses',
  COHORTS: 'Cohorts',
  REGISTRATIONS: 'Registrations',
  CONFIG: 'Config',
  AUDIT_LOGS: 'AuditLogs',
};

var HEADERS = {
  Courses: [
    'id', 'code', 'title', 'category', 'level', 'durationWeeks',
    'sessionsCount', 'feeIdr', 'description', 'syllabusSummary',
    'imageUrl', 'isActive', 'createdBy', 'createdAt', 'updatedAt'
  ],
  Cohorts: [
    'id', 'courseId', 'courseTitle', 'batchName', 'instructorName',
    'mode', 'scheduleText', 'startDate', 'endDate', 'capacity',
    'enrolledCount', 'status', 'meetingLocation', 'createdBy',
    'createdAt', 'updatedAt'
  ],
  Registrations: [
    'id', 'registrationCode', 'applicantUid', 'courseId', 'courseTitle',
    'cohortId', 'cohortName', 'feeIdr', 'fullName', 'email', 'phone',
    'educationLevel', 'occupation', 'city', 'motivation', 'status',
    'paymentStatus', 'paymentMethod', 'paymentRef', 'paymentNotes',
    'adminNotes', 'createdAt', 'updatedAt'
  ],
  Config: [
    'key', 'institutionName', 'academicYear', 'bankName',
    'bankAccountNumber', 'bankAccountHolder', 'contactWhatsapp',
    'supportEmail', 'registrationOpen', 'updatedBy', 'updatedAt'
  ],
  AuditLogs: [
    'id', 'actorUid', 'actorEmail', 'action',
    'targetType', 'targetId', 'summary', 'createdAt'
  ],
};

function getSpreadsheet_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function getAdminEmail_() {
  var props = PropertiesService.getScriptProperties();
  return String(props.getProperty('ADMIN_EMAIL') || '').trim().toLowerCase();
}

function isAdminEmail_(email) {
  var configured = getAdminEmail_();
  if (!configured) return true; // Jika belum diset di Script Properties, izinkan sementara saat uji coba
  return String(email || '').trim().toLowerCase() === configured;
}

/**
 * Mencegah formula injection di Google Sheets jika user menginput =, +, -, @ di awal teks.
 */
function sanitizeCell_(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number' || typeof val === 'boolean') return val;
  var str = String(val);
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function nowIso_() {
  return new Date().toISOString();
}

function generateId_(prefix) {
  return prefix + '-' + new Date().getTime() + '-' + Math.random().toString(36).slice(2, 6);
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Jalankan fungsi ini SATU KALI untuk membuat 5 tab database beserta header.
 */
function setupDatabase() {
  var ss = getSpreadsheet_();
  var tabKeys = Object.keys(HEADERS);

  for (var i = 0; i < tabKeys.length; i++) {
    var name = tabKeys[i];
    var cols = HEADERS[name];
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    var firstRow = sheet.getRange(1, 1, 1, cols.length).getValues()[0];
    var isEmptyHeader = firstRow.every(function (cell) { return cell === ''; });
    if (isEmptyHeader) {
      sheet.getRange(1, 1, 1, cols.length).setValues([cols]);
    }
    sheet.setFrozenRows(1);
    var headerRange = sheet.getRange(1, 1, 1, cols.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#0f172a');
    headerRange.setFontColor('#ffffff');
  }

  // Pastikan tab Config memiliki baris default
  var cfgSheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
  if (cfgSheet && cfgSheet.getLastRow() < 2) {
    cfgSheet.appendRow([
      'default',
      'LokaKomputer',
      '2027 · Periode Ganjil',
      'Bank Mandiri',
      '124-00-0987654-3',
      'LKP LokaKomputer Nusantara',
      '0812-3456-7890',
      'pendaftaran@lokakomputer.id',
      true,
      'system',
      nowIso_()
    ]);
  }

  Logger.log('Setup database LokaKomputer selesai pada spreadsheet: ' + ss.getName());
}

function sheetToObjects_(sheetName) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var rows = [];

  for (var r = 1; r < values.length; r++) {
    var rowArr = values[r];
    if (!rowArr[0]) continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var key = headers[c];
      var cellVal = rowArr[c];
      if (cellVal instanceof Date) {
        obj[key] = cellVal.toISOString();
      } else {
        obj[key] = cellVal;
      }
    }
    rows.push(obj);
  }
  return rows;
}

function findRowIndexById_(sheet, id) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      return i + 2; // 1-indexed + header
    }
  }
  return -1;
}

function writeRowObject_(sheetName, obj) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    setupDatabase();
    sheet = ss.getSheetByName(sheetName);
  }
  var cols = HEADERS[sheetName];
  var rowValues = cols.map(function (col) {
    return sanitizeCell_(obj[col] !== undefined ? obj[col] : '');
  });
  var rowIndex = findRowIndexById_(sheet, obj.id || obj.key);
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, cols.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }
}

function appendAuditLog_(actorUid, actorEmail, action, targetType, targetId, summary) {
  writeRowObject_(SHEET_NAMES.AUDIT_LOGS, {
    id: generateId_('log'),
    actorUid: actorUid || 'system',
    actorEmail: actorEmail || '',
    action: action,
    targetType: targetType,
    targetId: targetId,
    summary: summary,
    createdAt: nowIso_(),
  });
}

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = String(params.action || 'ping');

    if (action === 'ping') {
      var ss = getSpreadsheet_();
      var sheets = ss.getSheets().map(function (s) { return s.getName(); });
      return jsonResponse_({
        ok: true,
        version: SCRIPT_VERSION,
        spreadsheetName: ss.getName(),
        sheets: sheets,
        missingSheets: Object.keys(HEADERS).filter(function (n) { return sheets.indexOf(n) === -1; }),
        serverTime: nowIso_(),
      });
    }

    if (action === 'getCatalog') {
      var courses = sheetToObjects_(SHEET_NAMES.COURSES).map(function (c) {
        c.durationWeeks = Number(c.durationWeeks) || 0;
        c.sessionsCount = Number(c.sessionsCount) || 0;
        c.feeIdr = Number(c.feeIdr) || 0;
        c.isActive = c.isActive === true || String(c.isActive).toLowerCase() === 'true';
        return c;
      });
      var cohorts = sheetToObjects_(SHEET_NAMES.COHORTS).map(function (ch) {
        ch.capacity = Number(ch.capacity) || 0;
        ch.enrolledCount = Number(ch.enrolledCount) || 0;
        return ch;
      });
      var configs = sheetToObjects_(SHEET_NAMES.CONFIG);
      var config = configs.length > 0 ? configs[0] : null;
      if (config) {
        config.registrationOpen =
          config.registrationOpen === true ||
          String(config.registrationOpen).toLowerCase() === 'true';
      }
      return jsonResponse_({ ok: true, courses: courses, cohorts: cohorts, config: config });
    }

    if (action === 'getRegistrations') {
      var actorEmail = String(params.email || '').trim().toLowerCase();
      var actorUid = String(params.uid || '').trim();
      var isAdmin = isAdminEmail_(actorEmail) && String(params.isAdmin) === 'true';
      var allRegs = sheetToObjects_(SHEET_NAMES.REGISTRATIONS).map(function (r) {
        r.feeIdr = Number(r.feeIdr) || 0;
        return r;
      });
      var visible = isAdmin
        ? allRegs
        : allRegs.filter(function (r) {
            return (actorUid && String(r.applicantUid) === actorUid) ||
              (actorEmail && String(r.email).toLowerCase() === actorEmail);
          });
      visible.reverse();
      return jsonResponse_({ ok: true, registrations: visible });
    }

    if (action === 'getAuditLogs') {
      var reqEmail = String(params.email || '').trim().toLowerCase();
      if (!isAdminEmail_(reqEmail)) {
        return jsonResponse_({ ok: false, error: 'Akses log audit khusus administrator.' });
      }
      var logs = sheetToObjects_(SHEET_NAMES.AUDIT_LOGS).reverse().slice(0, 50);
      return jsonResponse_({ ok: true, auditLogs: logs });
    }

    return jsonResponse_({ ok: false, error: 'Aksi GET tidak dikenali: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var action = String(body.action || '');
    var actor = body.actor || {};
    var actorUid = String(actor.uid || 'user');
    var actorEmail = String(actor.email || '');
    var data = body.data || {};
    var now = nowIso_();

    if (action === 'setupDatabase') {
      setupDatabase();
      return jsonResponse_({ ok: true, message: 'Struktur tab Google Sheet berhasil disiapkan.' });
    }

    if (action === 'seedCatalog') {
      if (!isAdminEmail_(actorEmail)) {
        return jsonResponse_({ ok: false, error: 'Hanya admin yang dapat memuat data awal.' });
      }
      setupDatabase();
      var courses = data.courses || [];
      var cohorts = data.cohorts || [];
      for (var i = 0; i < courses.length; i++) {
        var c = courses[i];
        writeRowObject_(SHEET_NAMES.COURSES, Object.assign({}, c, {
          createdBy: actorUid, createdAt: now, updatedAt: now
        }));
      }
      for (var j = 0; j < cohorts.length; j++) {
        var ch = cohorts[j];
        writeRowObject_(SHEET_NAMES.COHORTS, Object.assign({}, ch, {
          createdBy: actorUid, createdAt: now, updatedAt: now
        }));
      }
      if (data.config) {
        writeRowObject_(SHEET_NAMES.CONFIG, Object.assign({}, data.config, {
          key: 'default', updatedBy: actorUid, updatedAt: now
        }));
      }
      appendAuditLog_(actorUid, actorEmail, 'SEED_CATALOG', 'config', 'default',
        'Menginisialisasi katalog program kursus dan gelombang pada Google Sheet.');
      return jsonResponse_({ ok: true });
    }

    if (action === 'saveCourse') {
      if (!isAdminEmail_(actorEmail)) {
        return jsonResponse_({ ok: false, error: 'Akses khusus admin.' });
      }
      var courseId = data.id || generateId_('crs');
      var existingCourses = sheetToObjects_(SHEET_NAMES.COURSES);
      var prevCourse = existingCourses.filter(function (x) { return x.id === courseId; })[0];
      writeRowObject_(SHEET_NAMES.COURSES, Object.assign({}, data, {
        id: courseId,
        createdBy: prevCourse ? prevCourse.createdBy : actorUid,
        createdAt: prevCourse ? prevCourse.createdAt : now,
        updatedAt: now,
      }));
      appendAuditLog_(actorUid, actorEmail, prevCourse ? 'UPDATE_COURSE' : 'CREATE_COURSE',
        'course', courseId, 'Menyimpan program kursus "' + data.title + '".');
      return jsonResponse_({ ok: true, id: courseId });
    }

    if (action === 'deleteCourse') {
      if (!isAdminEmail_(actorEmail)) {
        return jsonResponse_({ ok: false, error: 'Akses khusus admin.' });
      }
      var cSheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.COURSES);
      var cRow = cSheet ? findRowIndexById_(cSheet, data.id) : -1;
      if (cRow > 0) cSheet.deleteRow(cRow);
      appendAuditLog_(actorUid, actorEmail, 'DELETE_COURSE', 'course', data.id,
        'Menghapus program kursus "' + (data.title || data.id) + '".');
      return jsonResponse_({ ok: true });
    }

    if (action === 'saveCohort') {
      if (!isAdminEmail_(actorEmail)) {
        return jsonResponse_({ ok: false, error: 'Akses khusus admin.' });
      }
      var cohortId = data.id || generateId_('coh');
      var existingCohorts = sheetToObjects_(SHEET_NAMES.COHORTS);
      var prevCohort = existingCohorts.filter(function (x) { return x.id === cohortId; })[0];
      writeRowObject_(SHEET_NAMES.COHORTS, Object.assign({}, data, {
        id: cohortId,
        createdBy: prevCohort ? prevCohort.createdBy : actorUid,
        createdAt: prevCohort ? prevCohort.createdAt : now,
        updatedAt: now,
      }));
      appendAuditLog_(actorUid, actorEmail, prevCohort ? 'UPDATE_COHORT' : 'CREATE_COHORT',
        'cohort', cohortId, 'Menyimpan gelombang "' + data.batchName + '".');
      return jsonResponse_({ ok: true, id: cohortId });
    }

    if (action === 'deleteCohort') {
      if (!isAdminEmail_(actorEmail)) {
        return jsonResponse_({ ok: false, error: 'Akses khusus admin.' });
      }
      var chSheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.COHORTS);
      var chRow = chSheet ? findRowIndexById_(chSheet, data.id) : -1;
      if (chRow > 0) chSheet.deleteRow(chRow);
      appendAuditLog_(actorUid, actorEmail, 'DELETE_COHORT', 'cohort', data.id,
        'Menghapus gelombang "' + (data.batchName || data.id) + '".');
      return jsonResponse_({ ok: true });
    }

    if (action === 'createRegistration') {
      var regId = generateId_('reg');
      var regRecord = Object.assign({}, data, {
        id: regId,
        applicantUid: actorUid,
        status: 'menunggu_pembayaran',
        paymentStatus: 'belum_bayar',
        paymentMethod: '',
        paymentRef: '',
        paymentNotes: '',
        adminNotes: '',
        createdAt: now,
        updatedAt: now,
      });
      writeRowObject_(SHEET_NAMES.REGISTRATIONS, regRecord);
      return jsonResponse_({ ok: true, id: regId, registrationCode: regRecord.registrationCode });
    }

    if (action === 'submitPaymentProof') {
      var regs = sheetToObjects_(SHEET_NAMES.REGISTRATIONS);
      var target = regs.filter(function (r) { return r.id === data.id; })[0];
      if (!target) return jsonResponse_({ ok: false, error: 'Data pendaftaran tidak ditemukan.' });
      if (String(target.applicantUid) !== actorUid && !isAdminEmail_(actorEmail)) {
        return jsonResponse_({ ok: false, error: 'Tidak memiliki izin memperbarui pendaftaran ini.' });
      }
      target.paymentMethod = data.paymentMethod;
      target.paymentRef = data.paymentRef;
      target.paymentNotes = data.paymentNotes || '';
      target.paymentStatus = 'menunggu_verifikasi';
      target.status = 'menunggu_verifikasi';
      target.updatedAt = now;
      writeRowObject_(SHEET_NAMES.REGISTRATIONS, target);
      return jsonResponse_({ ok: true });
    }

    if (action === 'cancelRegistration') {
      var regsCancel = sheetToObjects_(SHEET_NAMES.REGISTRATIONS);
      var targetCancel = regsCancel.filter(function (r) { return r.id === data.id; })[0];
      if (!targetCancel) return jsonResponse_({ ok: false, error: 'Data tidak ditemukan.' });
      if (String(targetCancel.applicantUid) !== actorUid && !isAdminEmail_(actorEmail)) {
        return jsonResponse_({ ok: false, error: 'Tidak memiliki izin membatalkan pendaftaran ini.' });
      }
      if (targetCancel.status !== 'menunggu_pembayaran' && targetCancel.status !== 'menunggu_verifikasi') {
        return jsonResponse_({ ok: false, error: 'Status final tidak dapat dibatalkan oleh peserta.' });
      }
      targetCancel.status = 'dibatalkan';
      targetCancel.updatedAt = now;
      writeRowObject_(SHEET_NAMES.REGISTRATIONS, targetCancel);
      return jsonResponse_({ ok: true });
    }

    if (action === 'adminUpdateRegistration') {
      if (!isAdminEmail_(actorEmail)) {
        return jsonResponse_({ ok: false, error: 'Verifikasi hanya dapat dilakukan admin.' });
      }
      var regsAdm = sheetToObjects_(SHEET_NAMES.REGISTRATIONS);
      var targetAdm = regsAdm.filter(function (r) { return r.id === data.id; })[0];
      if (!targetAdm) return jsonResponse_({ ok: false, error: 'Data pendaftaran tidak ditemukan.' });
      targetAdm.status = data.status;
      targetAdm.paymentStatus = data.paymentStatus;
      targetAdm.adminNotes = data.adminNotes || '';
      if (data.cohortId && data.cohortName) {
        targetAdm.cohortId = data.cohortId;
        targetAdm.cohortName = data.cohortName;
      }
      targetAdm.updatedAt = now;
      writeRowObject_(SHEET_NAMES.REGISTRATIONS, targetAdm);
      appendAuditLog_(actorUid, actorEmail, 'UPDATE_REGISTRATION', 'registration', data.id,
        targetAdm.registrationCode + ' diubah ke status "' + data.status + '".');
      return jsonResponse_({ ok: true });
    }

    if (action === 'deleteRegistration') {
      if (!isAdminEmail_(actorEmail)) {
        return jsonResponse_({ ok: false, error: 'Akses khusus admin.' });
      }
      var rSheet = getSpreadsheet_().getSheetByName(SHEET_NAMES.REGISTRATIONS);
      var rRow = rSheet ? findRowIndexById_(rSheet, data.id) : -1;
      if (rRow > 0) rSheet.deleteRow(rRow);
      appendAuditLog_(actorUid, actorEmail, 'DELETE_REGISTRATION', 'registration', data.id,
        'Menghapus data pendaftaran ' + (data.registrationCode || data.id) + '.');
      return jsonResponse_({ ok: true });
    }

    if (action === 'saveConfig') {
      if (!isAdminEmail_(actorEmail)) {
        return jsonResponse_({ ok: false, error: 'Akses khusus admin.' });
      }
      writeRowObject_(SHEET_NAMES.CONFIG, Object.assign({}, data, {
        key: 'default', updatedBy: actorUid, updatedAt: now
      }));
      appendAuditLog_(actorUid, actorEmail, 'UPDATE_CONFIG', 'config', 'default',
        'Memperbarui pengaturan periode pendaftaran dan rekening resmi.');
      return jsonResponse_({ ok: true });
    }

    return jsonResponse_({ ok: false, error: 'Aksi POST tidak dikenali: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}
