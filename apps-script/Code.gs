/**
 * Kilauea Heat 7.0 Mixed 18+ 2027 — Read-Only Schedule, Waivers & Balls JSON Endpoint
 *
 * Attach this script to the team Google Sheet (Extensions -> Apps Script).
 * It ONLY reads the "Schedule" tab (sheetId 1781350520), the "Waivers" tab (sheetId 1917982769),
 * and the "Balls" tab (sheetId 340546786).
 * It NEVER accesses "Team Matchups", "Scouting", "My Team Statistics", "Contacts", or "Raw_*" tabs.
 *
 * Privacy sanitization (enforced server-side before returning JSON):
 * - Strips phone numbers from every returned cell (including Captain Cell #).
 * - Strips the entire Opposing Captain row (names and phone numbers).
 * - Strips Row 1 (Line Win% / scouting stats in columns C+).
 *
 * Setup / Updating:
 * 1. In Apps Script -> Project Settings -> Script Properties, ensure:
 *      Property: TEAM_PASSCODE
 *      Value:    <a strong, non-guessable passphrase>
 *    (Do NOT reuse an example value — the Web App URL is embedded in the public static site.)
 * 2. First time: Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 *    Updating an existing deployment (keeps the exact same /exec URL!):
 *      Deploy -> Manage deployments -> Edit (pencil) -> Version: New version -> Deploy.
 */

const SCHEDULE_SHEET_ID = 1781350520;
const SCHEDULE_SHEET_FALLBACK_NAME = 'Schedule';
const WAIVERS_SHEET_ID = 1917982769;
const WAIVERS_SHEET_FALLBACK_NAME = 'Waivers';
const BALLS_SHEET_ID = 340546786;
const BALLS_SHEET_FALLBACK_NAME = 'Balls';

const PHONE_REGEX = /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}/g;

function doGet(e) {
  const expected = (
    PropertiesService.getScriptProperties().getProperty('TEAM_PASSCODE') || ''
  ).trim();
  const provided = ((e && e.parameter && e.parameter.code) || '').trim();

  if (!expected) {
    return jsonResponse({
      ok: false,
      error: 'SERVER_NOT_CONFIGURED',
      message: 'TEAM_PASSCODE is not set in Script Properties.',
    });
  }

  if (!provided || provided.toLowerCase() !== expected.toLowerCase()) {
    return jsonResponse({
      ok: false,
      error: 'INVALID_PASSCODE',
      message: 'Invalid team passcode.',
    });
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const scheduleSheet =
    ss.getSheets().find(function (s) {
      return s.getSheetId() === SCHEDULE_SHEET_ID;
    }) || ss.getSheetByName(SCHEDULE_SHEET_FALLBACK_NAME);

  if (!scheduleSheet) {
    return jsonResponse({
      ok: false,
      error: 'SCHEDULE_SHEET_NOT_FOUND',
      message: 'Could not locate the Schedule tab.',
    });
  }

  const scheduleRange = scheduleSheet.getDataRange();
  const sanitizedSchedule = sanitizeScheduleGrid_(
    scheduleRange.getDisplayValues(),
    scheduleRange.getBackgrounds()
  );

  const waiversSheet =
    ss.getSheets().find(function (s) {
      return s.getSheetId() === WAIVERS_SHEET_ID;
    }) || ss.getSheetByName(WAIVERS_SHEET_FALLBACK_NAME);
  let waiversPayload = null;

  if (waiversSheet) {
    const waiversRange = waiversSheet.getDataRange();
    waiversPayload = {
      sheetName: waiversSheet.getName(),
      rows: sanitizeRowsPhoneText_(waiversRange.getDisplayValues()),
      backgrounds: waiversRange.getBackgrounds(),
    };
  }

  const ballsSheet =
    ss.getSheets().find(function (s) {
      return s.getSheetId() === BALLS_SHEET_ID;
    }) || ss.getSheetByName(BALLS_SHEET_FALLBACK_NAME);
  let ballsPayload = null;

  if (ballsSheet) {
    const ballsRange = ballsSheet.getDataRange();
    ballsPayload = {
      sheetName: ballsSheet.getName(),
      rows: sanitizeRowsPhoneText_(ballsRange.getDisplayValues()),
      backgrounds: ballsRange.getBackgrounds(),
    };
  }

  return jsonResponse({
    ok: true,
    updatedAt: new Date().toISOString(),
    timeZone: ss.getSpreadsheetTimeZone() || 'Pacific/Honolulu',
    sheetName: scheduleSheet.getName(),
    rows: sanitizedSchedule.rows,
    backgrounds: sanitizedSchedule.backgrounds,
    waivers: waiversPayload,
    balls: ballsPayload,
  });
}

function scrubPhoneText_(value) {
  const str = value == null ? '' : String(value);
  if (!str) return '';
  if (!PHONE_REGEX.test(str)) {
    PHONE_REGEX.lastIndex = 0;
    return str;
  }
  PHONE_REGEX.lastIndex = 0;
  return str
    .replace(PHONE_REGEX, '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s·•|\-:.,/()]+|[\s·•|\-:.,/()]+$/g, '')
    .trim();
}

function sanitizeRowsPhoneText_(rows) {
  return (rows || []).map(function (row) {
    return (row || []).map(scrubPhoneText_);
  });
}

function sanitizeScheduleGrid_(rows, backgrounds) {
  const outRows = (rows || []).map(function (row) {
    return (row || []).slice();
  });
  const outBgs = (backgrounds || []).map(function (row) {
    return (row || []).slice();
  });

  // Row 0 (Title / Line Win% row): keep cols 0-1, blank cols 2+ so scouting/win% stays sheet-only.
  if (outRows.length > 0) {
    for (let c = 2; c < outRows[0].length; c++) {
      outRows[0][c] = '';
      if (outBgs[0] && c < outBgs[0].length) {
        outBgs[0][c] = '#ffffff';
      }
    }
  }

  const maxHeaderScan = Math.min(outRows.length, 12);
  for (let r = 0; r < maxHeaderScan; r++) {
    const row = outRows[r] || [];
    const bgRow = outBgs[r] || [];
    const colA = String(row[0] || '').trim().toLowerCase();
    const colB = String(row[1] || '').trim().toLowerCase();
    const colC = String(row[2] || '').trim().toLowerCase();

    // Captain phone ("Cell #" / "Phone"): blank ONLY cols 0-1 so Time values in cols 2+ stay intact.
    if (colA.indexOf('cell') !== -1 || colA.indexOf('phone') !== -1) {
      if (row.length > 0) row[0] = '';
      if (row.length > 1) row[1] = '';
      if (bgRow.length > 0) bgRow[0] = '#ffffff';
      if (bgRow.length > 1) bgRow[1] = '#ffffff';
    }

    // Opposing captain row ("Opp. Captain" / "Opp. Cpt Phone #"): blank the entire row.
    const hasOpp = colB.indexOf('opp') !== -1 || colC.indexOf('opp') !== -1;
    const isOppCpt =
      colB.indexOf('phone') !== -1 ||
      colB.indexOf('cpt') !== -1 ||
      colB.indexOf('captain') !== -1 ||
      colC.indexOf('phone') !== -1 ||
      colC.indexOf('cpt') !== -1 ||
      colC.indexOf('captain') !== -1;

    if (hasOpp && isOppCpt) {
      for (let c = 0; c < row.length; c++) {
        row[c] = '';
        if (c < bgRow.length) {
          bgRow[c] = '#ffffff';
        }
      }
    }
  }

  // Defense-in-depth: strip any remaining phone-like strings across every cell.
  return {
    rows: sanitizeRowsPhoneText_(outRows),
    backgrounds: outBgs,
  };
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * Optional quick test inside the Apps Script editor.
 * Select "testScheduleEndpoint" from the function dropdown and click Run.
 */
function testScheduleEndpoint() {
  const code =
    PropertiesService.getScriptProperties().getProperty('TEAM_PASSCODE') || '';
  const output = doGet({ parameter: { code: code } }).getContent();
  Logger.log(output);
}
