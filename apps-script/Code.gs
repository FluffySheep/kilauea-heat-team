/**
 * Kilauea Heat 7.0 Mixed 18+ 2027 — Read-Only Schedule JSON Endpoint
 *
 * Attach this script to the team Google Sheet (Extensions -> Apps Script).
 * It ONLY reads the "Schedule" tab (sheetId 1781350520) and NEVER accesses
 * the "Scouting" tab or any other tab.
 *
 * Setup:
 * 1. In Apps Script -> Project Settings -> Script Properties, add:
 *      Property: TEAM_PASSCODE
 *      Value:    <your chosen team passcode>
 * 2. Deploy -> New deployment -> Web app:
 *      Execute as: Me
 *      Who has access: Anyone
 * 3. Copy the resulting Web App URL (ends with /exec) into your GitHub
 *    repository variable VITE_APPS_SCRIPT_URL (or .env.local for local dev).
 */

const SCHEDULE_SHEET_ID = 1781350520;
const SCHEDULE_SHEET_FALLBACK_NAME = 'Schedule';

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
  const sheet =
    ss.getSheets().find(function (s) {
      return s.getSheetId() === SCHEDULE_SHEET_ID;
    }) || ss.getSheetByName(SCHEDULE_SHEET_FALLBACK_NAME);

  if (!sheet) {
    return jsonResponse({
      ok: false,
      error: 'SCHEDULE_SHEET_NOT_FOUND',
      message: 'Could not locate the Schedule tab.',
    });
  }

  const range = sheet.getDataRange();
  return jsonResponse({
    ok: true,
    updatedAt: new Date().toISOString(),
    timeZone: ss.getSpreadsheetTimeZone() || 'Pacific/Honolulu',
    sheetName: sheet.getName(),
    rows: range.getDisplayValues(),
    backgrounds: range.getBackgrounds(),
  });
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
