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

  it('renders ScheduleTable with clean Name column (no waiver icons), no Line Win % row, Opp. Captain, no <= 7.0 Lines row, and legend', () => {
    const { container } = render(<ScheduleTable schedule={schedule} />);
    expect(container.querySelector('.print-schedule-table')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.queryByText(/waiver/i)).not.toBeInTheDocument();
    expect(screen.getByText('Women (5)')).toBeInTheDocument();
    expect(screen.getByText('Men (6)')).toBeInTheDocument();
    expect(screen.queryByText('≤ 7.0 Lines')).not.toBeInTheDocument();
    expect(screen.queryByText('Line Win %')).not.toBeInTheDocument();
    expect(screen.queryByText('Win %')).not.toBeInTheDocument();
    expect(screen.queryByText('55%')).not.toBeInTheDocument();
    expect(screen.queryByText('45%')).not.toBeInTheDocument();
    expect(screen.queryByText('54%')).not.toBeInTheDocument();
    expect(screen.queryByText('90%*')).not.toBeInTheDocument();
    expect(screen.getByText('Opp. Captain')).toBeInTheDocument();
    expect(screen.getAllByText('Avery Grant').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: '808-555-0141' }).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Line 1')[0]).toHaveClass('bg-emerald-600');
    expect(screen.getAllByText('Line 2')[0]).toHaveClass('bg-blue-600');
    expect(screen.getAllByText('Line 3')[0]).toHaveClass('bg-violet-600');
    expect(screen.getByText('X = Not available')).toBeInTheDocument();
    expect(screen.getByText('Yellow = Schedule change')).toBeInTheDocument();
  });

  it('renders MatchList with Schedule Change tag, opposing captain name, no per-line win %, and <= 7.0 line count', () => {
    render(<MatchList schedule={schedule} />);
    expect(screen.getByText('Schedule Change')).toBeInTheDocument();
    expect(screen.getAllByText('Avery Grant').length).toBeGreaterThan(0);
    expect(screen.queryByText('L1 55%')).not.toBeInTheDocument();
    expect(screen.queryByText('L2 45%')).not.toBeInTheDocument();
    expect(screen.queryByText('L3 54%')).not.toBeInTheDocument();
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

  it('switches to Team Checklist tab, omits Matchups tab, and calls window.print when Print is clicked', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(TEST_SCHEDULE_PAYLOAD);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    await user.click(await screen.findByRole('tab', { name: /team checklist/i }));
    expect(screen.getByText('5 of 11 signed')).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /matchups/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /print/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });

  it('renders ? tentative cells and ? = Questionable legend item in ScheduleTable', () => {
    const withQuestionableLegend = {
      ...TEST_SCHEDULE_PAYLOAD,
      rows: [
        ...TEST_SCHEDULE_PAYLOAD.rows,
        ['? = Questionable', ...Array(16).fill('')],
      ],
      backgrounds: [
        ...TEST_SCHEDULE_PAYLOAD.backgrounds,
        Array(17).fill('#ffffff'),
      ],
    };
    const parsed = parseSchedulePayload(
      withQuestionableLegend,
      new Date('2026-12-19T20:00:00Z')
    );

    render(<ScheduleTable schedule={parsed} />);
    const tentativeBadges = screen.getAllByTitle('Questionable / Tentative');
    expect(tentativeBadges.length).toBeGreaterThanOrEqual(2);
    expect(tentativeBadges[0]).toHaveTextContent('?');
    expect(tentativeBadges[0]).toHaveClass('bg-amber-50', 'border-amber-200', 'text-amber-800');
    expect(screen.getByText('? = Questionable')).toBeInTheDocument();
  });

  it('renders Schedule Sent column next to Waiver with Sent, Partial, Pending badges and summary', () => {
    const withAvailability = {
      ...TEST_SCHEDULE_PAYLOAD,
      waivers: {
        sheetName: 'Waivers',
        rows: [
          ['Group', 'Rank', 'Name', 'Waiver', 'Availability'],
          ['Women', '3.5', 'Maya Tanaka', '❌ Pending', '❌ Pending'],
          ['Women', '3.0', 'Claire Santos', '✅ Signed', '✅ Sent'],
          ['Women', '3.0', 'Hannah Park', '✅ Signed', '⏳ Partial'],
          ['Men', '4.0', 'Alex Rivera', '✅ Signed', '✅ Sent'],
        ],
      },
    };
    const parsed = parseSchedulePayload(withAvailability, new Date('2026-12-19T20:00:00Z'));

    render(<WaiversTable schedule={parsed} />);
    expect(screen.getByText('Waivers: 3 of 4 signed')).toBeInTheDocument();
    expect(screen.getByText('1 pending')).toBeInTheDocument();
    expect(screen.getByText('Schedule sent: 2 of 4')).toBeInTheDocument();
    expect(screen.getByText('1 partial')).toBeInTheDocument();
    expect(screen.getByText('1 not sent')).toBeInTheDocument();

    const headers = screen.getAllByRole('columnheader').map((th) => th.textContent);
    expect(headers).toEqual(['Rank', 'Name', 'Waiver', 'Schedule Sent']);

    expect(screen.getAllByText('Sent')).toHaveLength(2);
    expect(screen.getByText('Partial')).toBeInTheDocument();
    expect(screen.getAllByText('Pending')).toHaveLength(2);
  });
});
