/**
 * Kilauea Heat 7.0 Mixed 18+ 2027 — Read-Only Schedule, Waivers & Team Matchups JSON Endpoint
 *
 * Attach this script to the team Google Sheet (Extensions -> Apps Script).
 * It ONLY reads the "Schedule" tab (sheetId 1781350520), the "Waivers" tab (sheetId 1917982769),
 * and the succinct "Team Matchups" tab (sheetId 410164632).
 * It NEVER accesses the private "Scouting", "My Team Statistics", or "Raw_*" tabs.
 *
 * Setup / Updating:
 * 1. In Apps Script -> Project Settings -> Script Properties, ensure:
 *      Property: TEAM_PASSCODE
 *      Value:    <your chosen team passcode>
 * 2. First time: Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 *    Updating an existing deployment (keeps the exact same /exec URL!):
 *      Deploy -> Manage deployments -> Edit (pencil) -> Version: New version -> Deploy.
 */

const SCHEDULE_SHEET_ID = 1781350520;
const SCHEDULE_SHEET_FALLBACK_NAME = 'Schedule';
const WAIVERS_SHEET_ID = 1917982769;
const WAIVERS_SHEET_FALLBACK_NAME = 'Waivers';
const MATCHUPS_SHEET_ID = 410164632;
const MATCHUPS_SHEET_FALLBACK_NAME = 'Team Matchups';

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
  const waiversSheet =
    ss.getSheets().find(function (s) {
      return s.getSheetId() === WAIVERS_SHEET_ID;
    }) || ss.getSheetByName(WAIVERS_SHEET_FALLBACK_NAME);
  let waiversPayload = null;

  if (waiversSheet) {
    const waiversRange = waiversSheet.getDataRange();
    waiversPayload = {
      sheetName: waiversSheet.getName(),
      rows: waiversRange.getDisplayValues(),
      backgrounds: waiversRange.getBackgrounds(),
    };
  }

  const matchupsSheet =
    ss.getSheets().find(function (s) {
      return s.getSheetId() === MATCHUPS_SHEET_ID;
    }) || ss.getSheetByName(MATCHUPS_SHEET_FALLBACK_NAME);
  let matchupsPayload = null;

  if (matchupsSheet) {
    const matchupsRange = matchupsSheet.getDataRange();
    matchupsPayload = {
      sheetName: matchupsSheet.getName(),
      rows: matchupsRange.getDisplayValues(),
      backgrounds: matchupsRange.getBackgrounds(),
    };
  }

  return jsonResponse({
    ok: true,
    updatedAt: new Date().toISOString(),
    timeZone: ss.getSpreadsheetTimeZone() || 'Pacific/Honolulu',
    sheetName: scheduleSheet.getName(),
    rows: scheduleRange.getDisplayValues(),
    backgrounds: scheduleRange.getBackgrounds(),
    waivers: waiversPayload,
    matchups: matchupsPayload,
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
