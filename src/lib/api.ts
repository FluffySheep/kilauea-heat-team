import type { RawSheetPayload, RawSheetResponse } from '../types/schedule';
import { DEMO_SCHEDULE_PAYLOAD } from '../data/demoSchedule';

export type FetchErrorCode =
  | 'NOT_CONFIGURED'
  | 'INVALID_PASSCODE'
  | 'SERVER_NOT_CONFIGURED'
  | 'SCHEDULE_SHEET_NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export class ScheduleApiError extends Error {
  readonly code: FetchErrorCode;

  constructor(code: FetchErrorCode, message: string) {
    super(message);
    this.name = 'ScheduleApiError';
    this.code = code;
  }
}

export function getAppsScriptUrl(): string {
  return (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
}

export function getTeamBrandName(): string {
  return (import.meta.env.VITE_TEAM_BRAND || 'Kilauea Heat Tennis').trim();
}

export function isDemoModeRequested(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('demo') === '1' || params.get('demo') === 'true';
}

export function getDemoPayload(): RawSheetPayload {
  return {
    ...DEMO_SCHEDULE_PAYLOAD,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Fetches ONLY the Schedule tab from the deployed Google Apps Script Web App.
 * Uses a simple GET request with no custom headers so browsers do not issue
 * a CORS preflight OPTIONS request (which Apps Script Web Apps do not support).
 */
export async function fetchScheduleFromSheet(passcode: string): Promise<RawSheetPayload> {
  const baseUrl = getAppsScriptUrl();
  if (!baseUrl) {
    throw new ScheduleApiError(
      'NOT_CONFIGURED',
      'The Apps Script endpoint URL (VITE_APPS_SCRIPT_URL) is not configured yet.'
    );
  }

  const trimmed = passcode.trim();
  if (!trimmed) {
    throw new ScheduleApiError('INVALID_PASSCODE', 'Please enter the team passcode.');
  }

  const separator = baseUrl.includes('?') ? '&' : '?';
  const requestUrl = `${baseUrl}${separator}code=${encodeURIComponent(trimmed)}`;

  let response: Response;
  try {
    response = await fetch(requestUrl, {
      method: 'GET',
      redirect: 'follow',
    });
  } catch {
    throw new ScheduleApiError(
      'NETWORK_ERROR',
      'Unable to reach Google Sheets right now. Please check your connection and try again.'
    );
  }

  if (!response.ok) {
    throw new ScheduleApiError(
      'NETWORK_ERROR',
      `Schedule service returned an unexpected status (${response.status}).`
    );
  }

  let data: RawSheetResponse;
  try {
    data = (await response.json()) as RawSheetResponse;
  } catch {
    throw new ScheduleApiError(
      'UNKNOWN_ERROR',
      'Received an invalid response from the schedule endpoint. Verify the Apps Script Web App deployment settings.'
    );
  }

  if (!data.ok) {
    const errCode = (data.error || 'UNKNOWN_ERROR') as FetchErrorCode;
    if (errCode === 'INVALID_PASSCODE') {
      throw new ScheduleApiError(
        'INVALID_PASSCODE',
        'Incorrect team passcode. Check with your captain and try again.'
      );
    }
    if (errCode === 'SERVER_NOT_CONFIGURED') {
      throw new ScheduleApiError(
        'SERVER_NOT_CONFIGURED',
        'TEAM_PASSCODE has not been configured in Google Apps Script Settings yet.'
      );
    }
    if (errCode === 'SCHEDULE_SHEET_NOT_FOUND') {
      throw new ScheduleApiError(
        'SCHEDULE_SHEET_NOT_FOUND',
        'Could not locate the Schedule tab in the spreadsheet.'
      );
    }
    throw new ScheduleApiError(
      'UNKNOWN_ERROR',
      data.message || 'Could not load the team schedule.'
    );
  }

  return {
    updatedAt: data.updatedAt || new Date().toISOString(),
    timeZone: data.timeZone || 'Pacific/Honolulu',
    sheetName: data.sheetName || 'Schedule',
    rows: data.rows || [],
    backgrounds: data.backgrounds || [],
  };
}
