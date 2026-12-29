import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MatchDayPrintSheet } from '../MatchDayPrintSheet';
import { parseSchedulePayload } from '../../lib/sheetParser';
import { TEST_SCHEDULE_PAYLOAD } from '../../test/fixtures';
import * as api from '../../lib/api';
import * as matchDayPng from '../../lib/matchDayPng';
import { App } from '../../App';
import type { RawSheetPayload } from '../../types/schedule';

function makeHomeAwayPayload(): RawSheetPayload {
  return {
    ...TEST_SCHEDULE_PAYLOAD,
    rows: TEST_SCHEDULE_PAYLOAD.rows.map((row, rIdx) => {
      if (rIdx === 5) {
        return row.map((cell, cIdx) => {
          if (cIdx === 3) return 'Park A (Home)';
          if (cIdx === 4) return 'Park B (Away)';
          return cell;
        });
      }
      return row;
    }),
  };
}

describe('MatchDayPrintSheet & PrintMenu', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const homeAwaySchedule = parseSchedulePayload(
    makeHomeAwayPayload(),
    new Date('2026-12-27T20:00:00Z')
  );

  it('renders Home match Use balls badges, Needs balls flag, simplified Team Balls Left, and omits activity/KPI clutter', () => {
    const { container } = render(
      <MatchDayPrintSheet
        schedule={homeAwaySchedule}
        match={homeAwaySchedule.matches[0]}
      />
    );

    expect(screen.getByText('vs Team Alpha')).toBeInTheDocument();
    expect(screen.getByText('Home · Our Balls')).toBeInTheDocument();
    expect(screen.getByText('9:00 AM')).toBeInTheDocument();
    expect(screen.getByText('Park A (Home)')).toBeInTheDocument();
    expect(screen.getByText('3/3 lines set')).toBeInTheDocument();
    expect(screen.getAllByText('7.0')).toHaveLength(3);

    // Home ball provider badges & court needing balls
    expect(screen.getAllByText('Use balls').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Needs balls')).toBeInTheDocument();
    expect(screen.getByText(/Line 1: Daniel Cho/)).toBeInTheDocument();

    // Simplified Team Balls Left section
    expect(screen.getByText('Team Balls Left')).toBeInTheDocument();
    expect(screen.getByText('Total: 7 left')).toBeInTheDocument();
    expect(container.querySelectorAll('.print-match-day-table')).toHaveLength(2);
    expect(screen.getAllByText('Use')).toHaveLength(2);

    // Verify removed clutter is absent
    expect(screen.queryByText(/Recent Ball Activity/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Captain Reserve/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Distributed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Used$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Topped back up/i)).not.toBeInTheDocument();
  });

  it('renders Home and Away matches together with Away do-not-use-balls notice and zero Use balls badges on Away', () => {
    const { container } = render(
      <MatchDayPrintSheet
        schedule={homeAwaySchedule}
        matches={[homeAwaySchedule.matches[0], homeAwaySchedule.matches[1]]}
      />
    );

    const sections = container.querySelectorAll('section');
    expect(sections.length).toBeGreaterThanOrEqual(2);
    expect(within(sections[0]).getByText('vs Team Alpha')).toBeInTheDocument();
    expect(within(sections[0]).getByText('Home · Our Balls')).toBeInTheDocument();
    expect(within(sections[0]).getAllByText('Use balls')).toHaveLength(2);

    expect(within(sections[1]).getByText('vs Team Beta')).toBeInTheDocument();
    expect(within(sections[1]).getByText('Away · Opp Balls')).toBeInTheDocument();
    expect(
      within(sections[1]).getByText(
        'Away game — opponent provides balls (do not use our balls)'
      )
    ).toBeInTheDocument();
    expect(within(sections[1]).queryByText('Use balls')).not.toBeInTheDocument();

    expect(screen.getByText('Team Balls Left')).toBeInTheDocument();
    expect(screen.getAllByText('Use (3-Jan)')).toHaveLength(2);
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
        ['Rank', 'Name', 'Location', 'Park A (Home)'],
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
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(makeHomeAwayPayload());
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const downloadSpy = vi
      .spyOn(matchDayPng, 'downloadMatchDayPng')
      .mockResolvedValue('match-day-2027-01-03-vs-team-alpha.png');

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    const printBtn = await screen.findByRole('button', { name: /print/i });
    await user.click(printBtn);

    expect(screen.getByText(/3-Jan · vs Team Alpha \(Home\)/i)).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /download png/i })).toBeEnabled();
    expect(screen.getByRole('menuitem', { name: /print \/ save pdf/i })).toBeEnabled();
    expect(screen.queryByText(/full season/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /full schedule/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('menuitem', { name: /print \/ save pdf/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('print-portrait-page-style')).toBeInTheDocument();
    expect(screen.getByTestId('print-match-day-section')).toHaveClass('hidden', 'print:block');
    expect(screen.getByTestId('print-selected-weeks-grid')).toBeInTheDocument();
    expect(screen.queryByTestId('print-selected-weeks-list')).not.toBeInTheDocument();
    expect(screen.getByTestId('print-schedule-section')).toHaveClass('block', 'print:hidden');
    expect(screen.getByTestId('print-waivers-section')).toHaveClass('hidden');

    act(() => {
      window.dispatchEvent(new Event('afterprint'));
    });
    await waitFor(() => {
      expect(screen.queryByTestId('print-match-day-section')).not.toBeInTheDocument();
    });
    expect(screen.queryByTestId('print-portrait-page-style')).not.toBeInTheDocument();
    expect(screen.getByTestId('print-schedule-section')).toHaveClass('block');
    expect(screen.getByTestId('print-waivers-section')).toHaveClass('hidden', 'print:block');

    await user.click(screen.getByRole('button', { name: /print/i }));
    await user.click(screen.getByRole('menuitem', { name: /download png/i }));
    expect(downloadSpy).toHaveBeenCalledTimes(1);
    const passedMatches = downloadSpy.mock.calls[0][1] as Array<{ dateLabel: string }>;
    expect(passedMatches).toHaveLength(1);
    expect(passedMatches[0].dateLabel).toBe('3-Jan');
    expect(downloadSpy.mock.calls[0][3]).toBe('grid');
  });

  it('configures number of weeks in PrintMenu via stepper, presets, and input without closing menu', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(makeHomeAwayPayload());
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

    await user.click(within(menu).getByRole('button', { name: /increase weeks/i }));
    expect(menu).toBeInTheDocument();
    expect(weeksInput).toHaveValue(2);
    expect(within(menu).getByText('Next 2 Weeks & Balls')).toBeInTheDocument();
    expect(within(menu).getByText('3-Jan – 10-Jan · 2 matches')).toBeInTheDocument();

    await user.click(within(menu).getByRole('button', { name: '4 wks' }));
    expect(weeksInput).toHaveValue(4);
    expect(within(menu).getByText('3-Jan – 31-Jan · 4 matches')).toBeInTheDocument();

    const allBtn = within(menu).getByRole('button', { name: /^All \(\d+\)$/ });
    const expectedAll = Number(allBtn.textContent?.match(/\d+/)?.[0] ?? 0);
    await user.click(allBtn);
    expect(weeksInput).toHaveValue(expectedAll);

    fireEvent.change(weeksInput, { target: { value: '3' } });
    expect(weeksInput).toHaveValue(3);
    expect(within(menu).getByText('3-Jan – 17-Jan · 3 matches')).toBeInTheDocument();

    fireEvent.change(weeksInput, { target: { value: '99' } });
    expect(weeksInput).toHaveValue(expectedAll);

    await user.click(within(menu).getByRole('button', { name: '2 wks' }));
    expect(weeksInput).toHaveValue(2);
    expect(within(menu).getAllByText('2-week grid & balls left')).toHaveLength(2);

    // Switch layout to Both without closing the menu
    await user.click(within(menu).getByRole('button', { name: /^both$/i }));
    expect(menu).toBeInTheDocument();
    expect(within(menu).getAllByText('2-week grid + list & balls left')).toHaveLength(2);

    await user.click(within(menu).getByRole('menuitem', { name: /print \/ save pdf/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    const matchDaySection = screen.getByTestId('print-match-day-section');
    expect(within(matchDaySection).getByTestId('print-selected-weeks-grid')).toBeInTheDocument();
    expect(within(matchDaySection).getByTestId('print-selected-weeks-list')).toBeInTheDocument();
    expect(matchDaySection).toHaveTextContent('vs Team Alpha');
    expect(matchDaySection).toHaveTextContent('vs Team Beta');

    act(() => {
      window.dispatchEvent(new Event('afterprint'));
    });

    await user.click(screen.getByRole('button', { name: /print/i }));
    await user.click(screen.getByRole('menuitem', { name: /download png/i }));
    expect(downloadSpy).toHaveBeenCalledTimes(1);
    const passedMatches = downloadSpy.mock.calls[0][1] as Array<{ dateLabel: string }>;
    expect(passedMatches.map((m) => m.dateLabel)).toEqual(['3-Jan', '10-Jan']);
    expect(downloadSpy.mock.calls[0][3]).toBe('both');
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
        ['Rank', 'Name', 'Location', 'Park A (Home)', 'Park B (Away)'],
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
    expect(screen.queryByText(/full season/i)).not.toBeInTheDocument();
  });

  it('renders MatchDayPrintSheet cleanly for grid, list, and both layouts', () => {
    const twoMatches = [homeAwaySchedule.matches[0], homeAwaySchedule.matches[1]];

    const { rerender } = render(
      <MatchDayPrintSheet schedule={homeAwaySchedule} matches={twoMatches} layout="grid" />
    );
    const gridSection = screen.getByTestId('print-selected-weeks-grid');
    expect(gridSection).toBeInTheDocument();
    expect(within(gridSection).getByText('Season Halves')).toBeInTheDocument();
    expect(within(gridSection).getByText('Date')).toBeInTheDocument();
    expect(within(gridSection).getByText('Time')).toBeInTheDocument();
    expect(within(gridSection).getByText('Vs Team')).toBeInTheDocument();
    expect(within(gridSection).getByText('Location')).toBeInTheDocument();
    expect(within(gridSection).getByText('Balls')).toBeInTheDocument();
    expect(within(gridSection).getByRole('columnheader', { name: 'Games' })).toBeInTheDocument();
    expect(within(gridSection).queryByTitle('1st Half games')).not.toBeInTheDocument();
    expect(within(gridSection).queryByTitle('2nd Half games')).not.toBeInTheDocument();
    expect(within(gridSection).queryByRole('columnheader', { name: 'Total' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('print-selected-weeks-list')).not.toBeInTheDocument();
    expect(screen.getByText('Team Balls Left')).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader', { name: 'Games' }).length).toBeGreaterThanOrEqual(2);

    rerender(
      <MatchDayPrintSheet schedule={homeAwaySchedule} matches={twoMatches} layout="list" />
    );
    expect(screen.queryByTestId('print-selected-weeks-grid')).not.toBeInTheDocument();
    expect(screen.getByTestId('print-selected-weeks-list')).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader', { name: 'Games' }).length).toBeGreaterThanOrEqual(2);

    rerender(
      <MatchDayPrintSheet schedule={homeAwaySchedule} matches={twoMatches} layout="both" />
    );
    expect(screen.getByTestId('print-selected-weeks-grid')).toBeInTheDocument();
    expect(screen.getByTestId('print-selected-weeks-list')).toBeInTheDocument();
    expect(screen.getByText('Team Balls Left')).toBeInTheDocument();

    const fourMatches = homeAwaySchedule.matches.filter((m) => !m.isBye).slice(0, 4);
    rerender(
      <MatchDayPrintSheet schedule={homeAwaySchedule} matches={fourMatches} layout="grid" />
    );
    const fourGrid = screen.getByTestId('print-selected-weeks-grid');
    expect(within(fourGrid).getByText('24-Jan')).toBeInTheDocument();
    expect(within(fourGrid).getByText('BYE')).toBeInTheDocument();
  });

  it('renders court numbers in MatchDayPrintSheet list and grid layouts', () => {
    const withCourtsPayload: RawSheetPayload = {
      updatedAt: '2026-12-29T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan', '10-Jan'],
        ['', '', 'Time', '9:30 AM', '8:00 AM'],
        ['', '', 'Vs Team', 'Team Alpha', 'Team Beta'],
        ['', '', '', '', ''],
        ['', '', 'Location', 'Park A (Home)', 'Park B (Away)'],
        ['Rank', 'Name', '1H / 2H (Tot)\nCourts', '8, 9, 10', '2, 3, 4'],
        ['3.5', 'Maya Tanaka', '', 'Line 1', ''],
        ['', '', '', '', ''],
        ['3.5', 'Daniel Cho', '', 'Line 1', ''],
      ],
      backgrounds: [
        Array(5).fill('#ffffff'),
        Array(5).fill('#ffffff'),
        Array(5).fill('#ffffff'),
        Array(5).fill('#ffffff'),
        Array(5).fill('#ffffff'),
        ['#ffffff', '#ffffff', '#ffffff', '#e6f3f8', '#e6f3f8'],
        ['#b6dde8', '#b6dde8', '#b6dde8', '#b6dde8', '#fff2cc'],
        Array(5).fill('#ffffff'),
        Array(5).fill('#f2dbdb'),
        Array(5).fill('#ffffff'),
      ],
      balls: null,
    };
    const parsed = parseSchedulePayload(withCourtsPayload, new Date('2026-12-27T20:00:00Z'));

    const { rerender } = render(
      <MatchDayPrintSheet schedule={parsed} matches={parsed.matches} layout="list" />
    );
    expect(screen.getByText('Cts 8, 9, 10')).toBeInTheDocument();
    expect(screen.getByText('Cts 2, 3, 4')).toHaveClass('bg-[#fef08a]');

    rerender(
      <MatchDayPrintSheet schedule={parsed} matches={parsed.matches} layout="grid" />
    );
    const gridSection = screen.getByTestId('print-selected-weeks-grid');
    expect(within(gridSection).getByText('Courts')).toBeInTheDocument();
    expect(within(gridSection).getByText('8, 9, 10')).toBeInTheDocument();
    expect(within(gridSection).getByText('2, 3, 4').closest('td')).toHaveClass('bg-[#fef08a]');
  });

  it('renders warning indicator in MatchDayPrintSheet list layout for Line 3? ⚠️', () => {
    const withWarningPayload: RawSheetPayload = {
      updatedAt: '2026-12-29T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan'],
        ['', '', 'Time', '9:30 AM'],
        ['', '', 'Vs Team', 'Team Alpha'],
        ['', '', '', ''],
        ['', '', 'Location', 'Park A (Home)'],
        ['Rank', 'Name', '1H / 2H (Tot)\nCourts', '8, 9, 10'],
        ['3.5', 'Maya Tanaka', '', 'Line 3? ⚠️'],
        ['', '', '', ''],
        ['3.5', 'Daniel Cho', '', 'Line 3?'],
      ],
      backgrounds: Array.from({ length: 10 }, () => Array(4).fill('#ffffff')),
      balls: null,
    };
    const parsed = parseSchedulePayload(withWarningPayload, new Date('2026-12-27T20:00:00Z'));

    render(<MatchDayPrintSheet schedule={parsed} matches={parsed.matches} layout="list" />);
    expect(screen.getByTitle('Unsure / backup ready')).toBeInTheDocument();
    expect(screen.getByText('7.0')).toBeInTheDocument();
    expect(screen.getByText('1/3 lines set')).toBeInTheDocument();
  });
});
