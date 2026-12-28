import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MatchDayPrintSheet } from '../MatchDayPrintSheet';
import { parseSchedulePayload } from '../../lib/sheetParser';
import { TEST_SCHEDULE_PAYLOAD } from '../../test/fixtures';
import * as api from '../../lib/api';
import * as matchDayPng from '../../lib/matchDayPng';
import { App } from '../../App';

describe('MatchDayPrintSheet & PrintMenu', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const schedule = parseSchedulePayload(
    TEST_SCHEDULE_PAYLOAD,
    new Date('2026-12-27T20:00:00Z')
  );

  it('renders upcoming match lineup, court ball totals, subs, unavailable players, KPIs, and activity log', () => {
    const { container } = render(
      <MatchDayPrintSheet schedule={schedule} match={schedule.matches[0]} />
    );

    expect(screen.getByText(/vs Team Alpha/i)).toBeInTheDocument();
    expect(screen.getByText('9:00 AM')).toBeInTheDocument();
    expect(screen.getByText('Park A')).toBeInTheDocument();
    expect(screen.getByText('3/3 lines set')).toBeInTheDocument();

    // Line pills & court ratings + ball totals
    expect(screen.getAllByText('Line 1').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('4 balls')).toBeInTheDocument();
    expect(screen.getByText('3 balls')).toBeInTheDocument();
    expect(screen.getAllByText('7.0')).toHaveLength(3);

    // Subs & unavailable summaries
    expect(screen.getByText(/Subs \/ Available:/i)).toBeInTheDocument();
    expect(screen.getByText(/Unavailable \(X\):/i)).toBeInTheDocument();

    // Ball Distribution KPIs & table
    expect(screen.getByText('Ball Distribution')).toBeInTheDocument();
    expect(screen.getByText('4 of 11')).toBeInTheDocument();
    expect(screen.getByText('12 / 24')).toBeInTheDocument();
    expect(container.querySelectorAll('.print-match-day-table').length).toBe(2);
    expect(screen.getByText('Recent Ball Activity (9)')).toBeInTheDocument();
    expect(screen.getByText('Latest 5 of 9')).toBeInTheDocument();
    expect(screen.getByText('Topped back up')).toBeInTheDocument();
  });

  it('renders multiple weeks with Playing column pills when passed a matches array', () => {
    const { container } = render(
      <MatchDayPrintSheet
        schedule={schedule}
        matches={[schedule.matches[0], schedule.matches[1]]}
      />
    );

    const sections = container.querySelectorAll('section');
    expect(sections.length).toBeGreaterThanOrEqual(2);
    expect(within(sections[0]).getByText('vs Team Alpha')).toBeInTheDocument();
    expect(within(sections[1]).getByText('vs Team Beta')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Playing' })).toBeInTheDocument();
    expect(screen.getAllByText('3-Jan L2')).toHaveLength(2);
    expect(screen.getAllByText('10-Jan L1')).toHaveLength(2);
  });

  it('renders no-lineup fallback and unsynced Balls message cleanly', () => {
    const noLineupPayload = {
      ...TEST_SCHEDULE_PAYLOAD,
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan'],
        ['', '', 'Time', '9:00 AM'],
        ['', '', 'Vs Team', 'Team Alpha'],
        ['', '', '', ''],
        ['Rank', 'Name', 'Location', 'Park A'],
        ['3.5', 'Maya Tanaka', '', ''],
        ['', '', '', ''],
        ['3.5', 'Daniel Cho', '', ''],
      ],
      backgrounds: Array.from({ length: 9 }, () => Array(4).fill('#ffffff')),
      balls: null,
    };
    const parsed = parseSchedulePayload(noLineupPayload, new Date('2026-12-27T20:00:00Z'));

    render(<MatchDayPrintSheet schedule={parsed} match={parsed.matches[0]} />);
    expect(screen.getByText('Lineup not assigned yet')).toBeInTheDocument();
    expect(screen.getByText('Available Women (1)')).toBeInTheDocument();
    expect(screen.getByText('Available Men (1)')).toBeInTheDocument();
    expect(screen.getByText('Balls tab is not synced yet.')).toBeInTheDocument();
  });

  it('opens Print menu, prints next match in portrait mode, resets on afterprint, and downloads PNG', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(TEST_SCHEDULE_PAYLOAD);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const downloadSpy = vi
      .spyOn(matchDayPng, 'downloadMatchDayPng')
      .mockResolvedValue('match-day-2027-01-03-vs-team-alpha.png');

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    const printBtn = await screen.findByRole('button', { name: /print/i });
    await user.click(printBtn);

    expect(screen.getByText(/3-Jan · vs Team Alpha/i)).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /download png/i })).toBeEnabled();
    expect(screen.getByRole('menuitem', { name: /print \/ save pdf/i })).toBeEnabled();
    expect(screen.getByRole('menuitem', { name: /full schedule & checklist/i })).toBeEnabled();

    // Print / Save PDF for Next Match & Balls
    await user.click(screen.getByRole('menuitem', { name: /print \/ save pdf/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('print-portrait-page-style')).toBeInTheDocument();
    expect(screen.getByTestId('print-match-day-section')).toHaveClass('hidden', 'print:block');
    expect(screen.getByTestId('print-schedule-section')).toHaveClass('block', 'print:hidden');
    expect(screen.getByTestId('print-waivers-section')).toHaveClass('hidden');

    // Reset back to full print mode on afterprint
    act(() => {
      window.dispatchEvent(new Event('afterprint'));
    });
    await waitFor(() => {
      expect(screen.queryByTestId('print-match-day-section')).not.toBeInTheDocument();
    });
    expect(screen.queryByTestId('print-portrait-page-style')).not.toBeInTheDocument();
    expect(screen.getByTestId('print-schedule-section')).toHaveClass('block');
    expect(screen.getByTestId('print-waivers-section')).toHaveClass('hidden', 'print:block');

    // Download PNG
    await user.click(screen.getByRole('button', { name: /print/i }));
    await user.click(screen.getByRole('menuitem', { name: /download png/i }));
    expect(downloadSpy).toHaveBeenCalledTimes(1);
    const passedMatches = downloadSpy.mock.calls[0][1] as Array<{ dateLabel: string }>;
    expect(passedMatches).toHaveLength(1);
    expect(passedMatches[0].dateLabel).toBe('3-Jan');
  });

  it('configures number of weeks in PrintMenu via stepper, presets, and input without closing menu', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(TEST_SCHEDULE_PAYLOAD);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const downloadSpy = vi
      .spyOn(matchDayPng, 'downloadMatchDayPng')
      .mockResolvedValue('match-day-multi.png');

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    await user.click(await screen.findByRole('button', { name: /print/i }));
    const menu = screen.getByRole('menu');
    const weeksInput = within(menu).getByLabelText(/number of weeks/i);
    expect(weeksInput).toHaveValue(1);

    // Stepper + button increases to 2 without closing menu
    await user.click(within(menu).getByRole('button', { name: /increase weeks/i }));
    expect(menu).toBeInTheDocument();
    expect(weeksInput).toHaveValue(2);
    expect(within(menu).getByText('Next 2 Weeks & Balls')).toBeInTheDocument();
    expect(within(menu).getByText('3-Jan – 10-Jan · 2 matches')).toBeInTheDocument();

    // Quick-pick 4 wks preset
    await user.click(within(menu).getByRole('button', { name: '4 wks' }));
    expect(weeksInput).toHaveValue(4);
    expect(within(menu).getByText('3-Jan – 31-Jan · 4 matches')).toBeInTheDocument();

    // Quick-pick All preset
    const allBtn = within(menu).getByRole('button', { name: /^All \(\d+\)$/ });
    const expectedAll = Number(allBtn.textContent?.match(/\d+/)?.[0] ?? 0);
    await user.click(allBtn);
    expect(weeksInput).toHaveValue(expectedAll);

    // Typing directly into input updates live and clamps above maxWeeks
    fireEvent.change(weeksInput, { target: { value: '3' } });
    expect(weeksInput).toHaveValue(3);
    expect(within(menu).getByText('3-Jan – 17-Jan · 3 matches')).toBeInTheDocument();

    fireEvent.change(weeksInput, { target: { value: '99' } });
    expect(weeksInput).toHaveValue(expectedAll);

    // Quick-pick 2 wks preset
    await user.click(within(menu).getByRole('button', { name: '2 wks' }));
    expect(weeksInput).toHaveValue(2);
    expect(within(menu).getByText('2-week image for group chats')).toBeInTheDocument();
    expect(within(menu).getByText('Portrait 2-week lineup & balls')).toBeInTheDocument();

    // Print / Save PDF renders both selected matches in print-match-day-section
    await user.click(within(menu).getByRole('menuitem', { name: /print \/ save pdf/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    const matchDaySection = screen.getByTestId('print-match-day-section');
    expect(matchDaySection).toHaveTextContent('vs Team Alpha');
    expect(matchDaySection).toHaveTextContent('vs Team Beta');

    act(() => {
      window.dispatchEvent(new Event('afterprint'));
    });

    // Download PNG passes the 2 selected matches
    await user.click(screen.getByRole('button', { name: /print/i }));
    await user.click(screen.getByRole('menuitem', { name: /download png/i }));
    expect(downloadSpy).toHaveBeenCalledTimes(1);
    const passedMatches = downloadSpy.mock.calls[0][1] as Array<{ dateLabel: string }>;
    expect(passedMatches.map((m) => m.dateLabel)).toEqual(['3-Jan', '10-Jan']);
  });

  it('disables Next Match PNG and PDF options when all matches are in the past', async () => {
    const user = userEvent.setup();
    const pastPayload = {
      ...TEST_SCHEDULE_PAYLOAD,
      rows: [
        ['Sample 7.0 Mixed 18+ 2025'],
        ['Captain', 'Alex', 'Date', '2025-01-03', '2025-01-10'],
        ['', '', 'Time', '9:00 AM', '9:00 AM'],
        ['', '', 'Vs Team', 'Old Team A', 'Old Team B'],
        ['', '', '', '', ''],
        ['Rank', 'Name', 'Location', 'Park A', 'Park B'],
        ['3.5', 'Maya Tanaka', '', 'Line 1', ''],
      ],
      backgrounds: Array.from({ length: 7 }, () => Array(5).fill('#ffffff')),
    };
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(pastPayload);

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    await user.click(await screen.findByRole('button', { name: /print/i }));
    expect(screen.getByText('No upcoming match scheduled')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /download png/i })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: /print \/ save pdf/i })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: /full schedule & checklist/i })).toBeEnabled();
  });
});
