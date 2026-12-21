import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ScheduleTable } from '../ScheduleTable';
import { MatchList } from '../MatchList';
import { WaiversTable } from '../WaiversTable';
import { MatchupsView } from '../MatchupsView';
import { parseSchedulePayload } from '../../lib/sheetParser';
import { TEST_SCHEDULE_PAYLOAD } from '../../test/fixtures';
import * as api from '../../lib/api';
import { App } from '../../App';

describe('Simplified schedule & waivers views', () => {
  const schedule = parseSchedulePayload(
    TEST_SCHEDULE_PAYLOAD,
    new Date('2026-12-19T20:00:00Z')
  );

  it('renders ScheduleTable with clean Name column (no waiver icons), Win %, Opp. Captain, no <= 7.0 Lines row, and legend', () => {
    const { container } = render(<ScheduleTable schedule={schedule} />);
    expect(container.querySelector('.print-schedule-table')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.queryByText(/waiver/i)).not.toBeInTheDocument();
    expect(screen.getByText('Women (5)')).toBeInTheDocument();
    expect(screen.getByText('Men (6)')).toBeInTheDocument();
    expect(screen.queryByText('≤ 7.0 Lines')).not.toBeInTheDocument();
    expect(screen.getByText('Win %')).toBeInTheDocument();
    expect(screen.getAllByText('42%').length).toBeGreaterThan(0);
    expect(screen.getAllByText('64%').length).toBeGreaterThan(0);
    expect(screen.getAllByText('49%').length).toBeGreaterThan(0);
    expect(screen.getAllByText('81%').length).toBeGreaterThan(0);
    expect(screen.getByText('Opp. Captain')).toBeInTheDocument();
    expect(screen.getAllByText('Avery Grant').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: '808-555-0141' }).length).toBeGreaterThan(0);
    expect(screen.getByText('X = Not available')).toBeInTheDocument();
    expect(screen.getByText('Yellow = Schedule change')).toBeInTheDocument();
  });

  it('renders MatchList with Schedule Change tag, opposing captain name, win %, and <= 7.0 line count', () => {
    render(<MatchList schedule={schedule} />);
    expect(screen.getByText('Schedule Change')).toBeInTheDocument();
    expect(screen.getAllByText('Avery Grant').length).toBeGreaterThan(0);
    expect(screen.getAllByText('42% win · #1').length).toBeGreaterThan(0);
    expect(screen.getAllByText('3/3 lines set').length).toBeGreaterThan(0);
    expect(screen.getByText('1/3 lines ≤ 7.0')).toBeInTheDocument();
  });

  it('renders WaiversTable in its own view with signed/pending summary', () => {
    render(<WaiversTable schedule={schedule} />);
    expect(screen.getByText('5 of 11 signed')).toBeInTheDocument();
    expect(screen.getByText('6 pending')).toBeInTheDocument();
    expect(screen.getAllByText('Signed')).toHaveLength(5);
    expect(screen.getAllByText('Pending')).toHaveLength(6);
  });

  it('renders MatchupsView with filters, schedule badges, and A-Team/Rotation toggles', async () => {
    const user = userEvent.setup();
    render(<MatchupsView schedule={schedule} />);

    expect(screen.getByText('Team Alpha')).toBeInTheDocument();
    expect(screen.getByText('Team Delta')).toBeInTheDocument();
    expect(screen.getByText('Next · 3-Jan')).toBeInTheDocument();
    expect(screen.getAllByText('Suggested A-Team Lineup')).toHaveLength(4);
    expect(screen.getAllByText('Rotation Lineup Option')).toHaveLength(4);

    // Filter to Underdog only
    await user.click(screen.getByRole('button', { name: /underdog \(1\)/i }));
    expect(screen.getByText('Team Alpha')).toBeInTheDocument();
    expect(screen.queryByText('Team Delta')).not.toBeInTheDocument();

    // Switch lineup view to Rotation only
    await user.click(screen.getByRole('button', { name: /^rotation$/i }));
    expect(screen.queryByText('Suggested A-Team Lineup')).not.toBeInTheDocument();
    expect(screen.getByText('Rotation Lineup Option')).toBeInTheDocument();
  });

  it('shows graceful sync guidance when Team Matchups is missing from Apps Script payload', () => {
    const withoutMatchups = parseSchedulePayload(
      { ...TEST_SCHEDULE_PAYLOAD, matchups: null },
      new Date('2026-12-19T20:00:00Z')
    );
    render(<MatchupsView schedule={withoutMatchups} />);
    expect(screen.getByText(/team matchups tab is not synced yet/i)).toBeInTheDocument();
  });

  it('switches across Waivers and Matchups tabs and calls window.print when Print is clicked', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(TEST_SCHEDULE_PAYLOAD);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    await user.click(await screen.findByRole('tab', { name: /waivers/i }));
    expect(screen.getByText('5 of 11 signed')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /matchups/i }));
    expect(screen.getByText('Team Alpha')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /print/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });
});
