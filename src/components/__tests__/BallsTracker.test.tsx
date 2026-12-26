import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BallsTracker } from '../BallsTracker';
import { parseSchedulePayload } from '../../lib/sheetParser';
import { TEST_SCHEDULE_PAYLOAD } from '../../test/fixtures';
import * as api from '../../lib/api';
import { App } from '../../App';

describe('BallsTracker', () => {
  const schedule = parseSchedulePayload(
    TEST_SCHEDULE_PAYLOAD,
    new Date('2026-12-19T20:00:00Z')
  );

  it('renders KPI summary, Women/Men groups, all status badges, and Activity Log', () => {
    render(<BallsTracker schedule={schedule} />);

    // KPI summary
    expect(screen.getByText('4 of 11')).toBeInTheDocument();
    expect(screen.getByText('7 balls on hand')).toBeInTheDocument();
    expect(screen.getByText('12 / 24')).toBeInTheDocument();

    // Group sections
    expect(screen.getByText('Women (5)')).toBeInTheDocument();
    expect(screen.getByText('Men (6)')).toBeInTheDocument();

    // Status badges inside the player balances table
    const balanceTable = screen.getAllByRole('table')[0];
    expect(within(balanceTable).getAllByText('Stocked')).toHaveLength(3);
    expect(within(balanceTable).getAllByText('Low — Refill')).toHaveLength(1);
    expect(within(balanceTable).getAllByText('Out — Refill')).toHaveLength(1);
    expect(within(balanceTable).getAllByText('Not Issued')).toHaveLength(6);

    // Activity Log (newest first)
    expect(screen.getByText('Activity Log (9)')).toBeInTheDocument();
    expect(screen.getByText('Topped back up')).toBeInTheDocument();
    const logRows = screen.getAllByRole('row').filter((row) => row.textContent?.includes('Topped back up'));
    expect(logRows).toHaveLength(1);
  });

  it('filters players by Needs Refill, Has Balls, Not Issued, and All', async () => {
    const user = userEvent.setup();
    render(<BallsTracker schedule={schedule} />);

    const tables = screen.getAllByRole('table');
    const balanceTable = tables[0];

    await user.click(screen.getByRole('button', { name: /needs refill/i }));
    expect(within(balanceTable).getByText('Claire Santos')).toBeInTheDocument();
    expect(within(balanceTable).getByText('Hannah Park')).toBeInTheDocument();
    expect(within(balanceTable).queryByText('Maya Tanaka')).not.toBeInTheDocument();
    expect(within(balanceTable).queryByText('Chloe Bennett')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /has balls/i }));
    expect(within(balanceTable).getByText('Maya Tanaka')).toBeInTheDocument();
    expect(within(balanceTable).getByText('Claire Santos')).toBeInTheDocument();
    expect(within(balanceTable).getByText('Daniel Cho')).toBeInTheDocument();
    expect(within(balanceTable).getByText('Alex Rivera')).toBeInTheDocument();
    expect(within(balanceTable).queryByText('Hannah Park')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /not issued/i }));
    expect(within(balanceTable).getByText('Chloe Bennett')).toBeInTheDocument();
    expect(within(balanceTable).queryByText('Maya Tanaka')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^all/i }));
    expect(within(balanceTable).getByText('Maya Tanaka')).toBeInTheDocument();
    expect(within(balanceTable).getByText('Chloe Bennett')).toBeInTheDocument();
  });

  it('shows empty Activity Log message before any balls are distributed', () => {
    const preDistSchedule = parseSchedulePayload(
      {
        ...TEST_SCHEDULE_PAYLOAD,
        balls: {
          sheetName: 'Balls',
          rows: [
            ['Target / Player', '2'],
            ['Group', 'Rank', 'Name', 'Distributed', 'Used', 'On Hand', 'Status', '', 'Date', 'Player', 'Action', 'Qty', 'Match / Notes'],
            ['Women', '3.0', 'Maya Tanaka', '0', '0', '0', '⚪ Not Issued', '', '', '', '', '', ''],
            ['Total', '', '1 players', '0', '0', '0', '0 holding balls', '', '', '', '', '', ''],
          ],
        },
      },
      new Date('2026-12-19T20:00:00Z')
    );

    render(<BallsTracker schedule={preDistSchedule} />);
    expect(screen.getByText('0 of 1')).toBeInTheDocument();
    expect(screen.getByText('Activity Log (0)')).toBeInTheDocument();
    expect(
      screen.getByText(/no distributions or usage have been recorded yet/i)
    ).toBeInTheDocument();
  });

  it('shows sync instructions when the Balls tab is not synced yet', () => {
    const noBallsSchedule = parseSchedulePayload(
      { ...TEST_SCHEDULE_PAYLOAD, balls: null },
      new Date('2026-12-19T20:00:00Z')
    );
    render(<BallsTracker schedule={noBallsSchedule} />);
    expect(screen.getByText(/balls tab is not synced yet/i)).toBeInTheDocument();
  });

  it('switches to the Balls tab in App', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(TEST_SCHEDULE_PAYLOAD);

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    await user.click(await screen.findByRole('tab', { name: /^balls$/i }));
    expect(screen.getByText('Activity Log (9)')).toBeInTheDocument();
    expect(screen.getByText('4 of 11')).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
