import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ScheduleTable } from '../ScheduleTable';
import { MatchList } from '../MatchList';
import { WaiversTable } from '../WaiversTable';
import { parseSchedulePayload } from '../../lib/sheetParser';
import { TEST_SCHEDULE_PAYLOAD } from '../../test/fixtures';
import * as api from '../../lib/api';
import { App } from '../../App';

describe('Simplified schedule & waivers views', () => {
  const schedule = parseSchedulePayload(
    TEST_SCHEDULE_PAYLOAD,
    new Date('2026-12-19T20:00:00Z')
  );

  it('renders ScheduleTable with clean Name column (no waiver icons), <= 7.0 Lines row, and legend', () => {
    const { container } = render(<ScheduleTable schedule={schedule} />);
    expect(container.querySelector('.print-schedule-table')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.queryByText(/waiver/i)).not.toBeInTheDocument();
    expect(screen.getByText('Women (5)')).toBeInTheDocument();
    expect(screen.getByText('Men (6)')).toBeInTheDocument();
    expect(screen.getByText('≤ 7.0 Lines')).toBeInTheDocument();
    expect(screen.getByText('X = Not available')).toBeInTheDocument();
    expect(screen.getByText('Yellow = Schedule change')).toBeInTheDocument();
  });

  it('renders MatchList with Schedule Change tag and <= 7.0 line count', () => {
    render(<MatchList schedule={schedule} />);
    expect(screen.getByText('Schedule Change')).toBeInTheDocument();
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

  it('switches to Waivers tab and calls window.print when Print is clicked', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(TEST_SCHEDULE_PAYLOAD);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    await user.click(await screen.findByRole('tab', { name: /waivers/i }));
    expect(screen.getByText('5 of 11 signed')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /print/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });
});
