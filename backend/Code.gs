/**
 * ============================================================================
 * Limitless Senshi — Google Sheets + Google Apps Script Backend
 * Zero-cost personal database Web App (/exec) with full CRUD & JSON/CSV export
 * ============================================================================
 *
 * Setup:
 * 1. Create a blank Google Sheet (e.g., "Limitless Senshi DB").
 * 2. Open Extensions → Apps Script, paste this file into Code.gs, and save.
 * 3. Run `setupSheets()` once from the Apps Script toolbar and authorize.
 * 4. Click Deploy → New deployment → Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone (optional: set Script Property LIMITLESS_SECRET)
 * 5. Copy the `/exec` URL into Limitless Senshi → Settings (gear icon).
 */

var SHEET_SCHEMAS = {
  Profile_Stats: [
    'key',
    'value',
    'updated_at'
  ],
  Workout_Templates: [
    'exercise_id',
    'day',
    'name',
    'stat_key',
    'video_url',
    'tiers_json'
  ],
  Workouts_Log: [
    'timestamp',
    'day',
    'exercise_id',
    'exercise_name',
    'tier',
    'sets',
    'reps',
    'rpe',
    'energy_mode',
    'xp_earned',
    'yen_earned',
    'boss_dmg'
  ],
  Adaptive_Rules: [
    'exercise_id',
    'current_tier',
    'last_rpe',
    'prev_rpe',
    'consecutive_brutal',
    'pending_tier_delta',
    'updated_at'
  ],
  Meal_Presets: [
    'preset_id',
    'name',
    'total_weight_g',
    'calories',
    'protein',
    'carbs',
    'fat',
    'fiber',
    'ingredients_json'
  ],
  Meal_Log: [
    'timestamp',
    'meal_name',
    'grams',
    'calories',
    'protein',
    'carbs',
    'fat',
    'fiber'
  ],
  Checkins_Rewards: [
    'date',
    'weigh_in',
    'jp_word_done',
    'protein_hit',
    'boss_damage',
    'yen_earned',
    'notes'
  ]
};

var PRIMARY_KEYS = {
  Profile_Stats: 'key',
  Workout_Templates: 'exercise_id',
  Workouts_Log: 'timestamp',
  Adaptive_Rules: 'exercise_id',
  Meal_Presets: 'preset_id',
  Meal_Log: 'timestamp',
  Checkins_Rewards: 'date'
};

/**
 * Normalize sheet aliases (e.g., Foods_DB → Meal_Presets).
 */
function resolveSheetName_(name) {
  if (name === 'Foods_DB') return 'Meal_Presets';
  return name;
}

/**
 * Optional secret verification.
 * To require a token, set Script Property `LIMITLESS_SECRET` in Project Settings.
 */
function verifySecret_(incomingSecret) {
  var expected = PropertiesService.getScriptProperties().getProperty('LIMITLESS_SECRET');
  if (!expected) return true;
  return String(incomingSecret || '') === String(expected);
}

/**
 * Run once manually from the Apps Script editor to initialize all 7 tabs.
 */
function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var now = new Date().toISOString();

  Object.keys(SHEET_SCHEMAS).forEach(function (sheetName) {
    var headers = SHEET_SCHEMAS[sheetName];
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }

    var firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    var hasHeaders = firstRow.some(function (cell) {
      return String(cell).trim() !== '';
    });

    if (!hasHeaders) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }

    sheet.setFrozenRows(1);
    sheet
      .getRange(1, 1, 1, headers.length)
      .setBackground('#0B0D1F')
      .setFontColor('#00D4FF')
      .setFontWeight('bold');
  });

  // Seed default Profile_Stats keys if sheet only has headers
  var profileSheet = ss.getSheetByName('Profile_Stats');
  if (profileSheet.getLastRow() < 2) {
    var defaults = [
      ['level', '1', now],
      ['xp', '0', now],
      ['yen', '150', now],
      ['stats_json', JSON.stringify({ STR: 10, GRACE: 10, STAM: 10, INT: 10 }), now],
      ['targets_json', JSON.stringify({ calories: 1850, protein: 135, carbs: 185, fat: 60, fiber: 28, hydration: 8 }), now],
      ['weight_unit', 'lbs', now],
      ['boss_base_hp', '1000', now],
      ['boss_multiplier', '1.00', now],
      ['boss_max_hp', '1000', now],
      ['boss_current_hp', '1000', now],
      ['boss_index', '0', now],
      ['boss_week_start', Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'), now],
      ['last_week_completion_pct', '', now],
      ['active_energy_mode', 'Normal', now]
    ];
    profileSheet.getRange(2, 1, defaults.length, 3).setValues(defaults);
  }

  return { ok: true, sheets: Object.keys(SHEET_SCHEMAS) };
}

/**
 * GET endpoint:
 * - ?action=health
 * - ?action=pull
 * - ?action=get&sheet=Meal_Log
 * - ?action=export_json
 * - ?action=export_csv&sheet=Workouts_Log
 */
function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    if (!verifySecret_(params.secret)) {
      return jsonOut_({ ok: false, error: 'Unauthorized secret token' });
    }

    var action = String(params.action || 'health');

    if (action === 'health') {
      return jsonOut_({
        ok: true,
        app: 'Limitless Senshi',
        timestamp: new Date().toISOString(),
        sheets: Object.keys(SHEET_SCHEMAS)
      });
    }

    if (action === 'pull' || action === 'export_json') {
      var all = {};
      Object.keys(SHEET_SCHEMAS).forEach(function (name) {
        all[name] = readSheetObjects_(name);
      });
      return jsonOut_({
        ok: true,
        exported_at: new Date().toISOString(),
        sheets: all
      });
    }

    if (action === 'get') {
      var target = resolveSheetName_(params.sheet);
      if (!SHEET_SCHEMAS[target]) {
        return jsonOut_({ ok: false, error: 'Unknown sheet: ' + target });
      }
      return jsonOut_({ ok: true, sheet: target, rows: readSheetObjects_(target) });
    }

    if (action === 'export_csv') {
      var csvTarget = resolveSheetName_(params.sheet || 'Workouts_Log');
      if (!SHEET_SCHEMAS[csvTarget]) {
        return jsonOut_({ ok: false, error: 'Unknown sheet: ' + csvTarget });
      }
      var csv = sheetToCsv_(csvTarget);
      return ContentService.createTextOutput(csv).setMimeType(ContentService.MimeType.CSV);
    }

    return jsonOut_({ ok: false, error: 'Unsupported GET action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: err.message });
  }
}

/**
 * POST endpoint (accepts text/plain or application/json body for CORS-friendly PWA calls):
 * - action: 'sync_batch' | 'push_snapshot' | 'upsert_profile' | 'append_row' | 'upsert_row' | 'delete_row'
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);

    if (!verifySecret_(body.secret)) {
      return jsonOut_({ ok: false, error: 'Unauthorized secret token' });
    }

    var action = String(body.action || '');

    if (action === 'setup') {
      return jsonOut_(setupSheets());
    }

    if (action === 'sync_batch') {
      var ops = Array.isArray(body.operations) ? body.operations : [];
      var processed = 0;
      ops.forEach(function (op) {
        executeOperation_(op.action, op.sheet, op.payload);
        processed++;
      });
      return jsonOut_({ ok: true, processed: processed, timestamp: new Date().toISOString() });
    }

    if (action === 'push_snapshot') {
      var snap = body.snapshot || {};
      Object.keys(SHEET_SCHEMAS).forEach(function (sheetName) {
        if (Array.isArray(snap[sheetName])) {
          replaceSheetRows_(sheetName, snap[sheetName]);
        }
      });
      return jsonOut_({ ok: true, timestamp: new Date().toISOString() });
    }

    executeOperation_(action, body.sheet, body.payload || body.row || body.rows);
    return jsonOut_({ ok: true, action: action, timestamp: new Date().toISOString() });
  } catch (err) {
    return jsonOut_({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

/* ==================== INTERNAL CRUD HELPERS ==================== */

function executeOperation_(action, rawSheetName, payload) {
  var sheetName = resolveSheetName_(rawSheetName);
  if (!SHEET_SCHEMAS[sheetName]) {
    throw new Error('Unknown sheet: ' + sheetName);
  }

  if (action === 'upsert_profile') {
    var rows = Array.isArray(payload) ? payload : [payload];
    rows.forEach(function (r) {
      if (!r || !r.key) return;
      upsertRow_('Profile_Stats', {
        key: r.key,
        value: r.value == null ? '' : String(r.value),
        updated_at: new Date().toISOString()
      });
    });
    return;
  }

  if (action === 'append_row') {
    appendRow_(sheetName, payload || {});
    return;
  }

  if (action === 'upsert_row') {
    upsertRow_(sheetName, payload || {});
    return;
  }

  if (action === 'delete_row') {
    deleteRow_(sheetName, payload || {});
    return;
  }

  throw new Error('Unsupported POST action: ' + action);
}

function getOrCreateSheet_(sheetName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    setupSheets();
    sheet = ss.getSheetByName(sheetName);
  }
  return sheet;
}

function readSheetObjects_(sheetName) {
  var sheet = getOrCreateSheet_(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  var values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return values.map(function (row) {
    var obj = {};
    headers.forEach(function (h, i) {
      var v = row[i];
      if (v instanceof Date) {
        obj[h] = h === 'date'
          ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd')
          : v.toISOString();
      } else {
        obj[h] = v;
      }
    });
    return obj;
  });
}

function objectToRowArray_(sheetName, obj) {
  var headers = SHEET_SCHEMAS[sheetName];
  return headers.map(function (h) {
    if (h === 'updated_at' && (obj[h] == null || obj[h] === '')) {
      return new Date().toISOString();
    }
    var val = obj[h];
    if (val === undefined || val === null) return '';
    if (typeof val === 'object') return JSON.stringify(val);
    return val;
  });
}

function appendRow_(sheetName, obj) {
  var sheet = getOrCreateSheet_(sheetName);
  sheet.appendRow(objectToRowArray_(sheetName, obj));
}

function upsertRow_(sheetName, obj) {
  var sheet = getOrCreateSheet_(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var pk = PRIMARY_KEYS[sheetName];
  var pkIndex = headers.indexOf(pk);
  var pkVal = obj[pk];

  if (pkIndex === -1 || pkVal === undefined || pkVal === null || pkVal === '') {
    appendRow_(sheetName, obj);
    return;
  }

  var rowArr = objectToRowArray_(sheetName, obj);
  var lastRow = sheet.getLastRow();

  if (lastRow >= 2) {
    var colVals = sheet.getRange(2, pkIndex + 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < colVals.length; i++) {
      var existing = colVals[i][0];
      if (existing instanceof Date && pk === 'date') {
        existing = Utilities.formatDate(existing, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      }
      if (String(existing) === String(pkVal)) {
        sheet.getRange(i + 2, 1, 1, headers.length).setValues([rowArr]);
        return;
      }
    }
  }

  sheet.appendRow(rowArr);
}

function deleteRow_(sheetName, criteria) {
  var sheet = getOrCreateSheet_(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var pk = PRIMARY_KEYS[sheetName];
  var pkIndex = headers.indexOf(pk);
  var targetVal = criteria[pk] || criteria.id;
  if (pkIndex === -1 || !targetVal) return;

  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  var colVals = sheet.getRange(2, pkIndex + 1, lastRow - 1, 1).getValues();
  for (var i = colVals.length - 1; i >= 0; i--) {
    var existing = colVals[i][0];
    if (existing instanceof Date && pk === 'date') {
      existing = Utilities.formatDate(existing, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    }
    if (String(existing) === String(targetVal)) {
      sheet.deleteRow(i + 2);
      return;
    }
  }
}

function replaceSheetRows_(sheetName, objects) {
  var sheet = getOrCreateSheet_(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    sheet.getRange(2, 1, lastRow - 1, headers.length).clearContent();
  }
  if (!objects.length) return;
  var matrix = objects.map(function (obj) {
    return objectToRowArray_(sheetName, obj);
  });
  sheet.getRange(2, 1, matrix.length, headers.length).setValues(matrix);
}

function sheetToCsv_(sheetName) {
  var headers = SHEET_SCHEMAS[sheetName];
  var rows = readSheetObjects_(sheetName);
  var esc = function (v) {
    var s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  var lines = [headers.join(',')];
  rows.forEach(function (r) {
    lines.push(headers.map(function (h) { return esc(r[h]); }).join(','));
  });
  return lines.join('\n');
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
