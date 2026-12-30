import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const schedule = parseSchedulePayload(
    TEST_SCHEDULE_PAYLOAD,
    new Date('2026-12-19T20:00:00Z')
  );

  it('renders ScheduleTable with clean Name column (no waiver icons), no Line Win % row, no Opp. Captain row, no tel links, no <= 7.0 Lines row, and legend', () => {
    const { container } = render(<ScheduleTable schedule={schedule} />);
    expect(container.querySelector('.print-schedule-table')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.queryByText(/waiver/i)).not.toBeInTheDocument();
    expect(screen.getByText('Women (5)')).toBeInTheDocument();
    expect(screen.getByText('Men (6)')).toBeInTheDocument();
    expect(screen.queryByText('≤ 7.0 Lines')).not.toBeInTheDocument();
    expect(screen.queryByText('Line Win %')).not.toBeInTheDocument();
    expect(screen.queryByText('Win %')).not.toBeInTheDocument();
    expect(screen.queryByText('Opp. Captain')).not.toBeInTheDocument();
    expect(container.querySelectorAll('a[href^="tel:"]')).toHaveLength(0);
    expect(screen.getAllByText('Line 1')[0]).toHaveClass('bg-emerald-600');
    expect(screen.getAllByText('Line 2')[0]).toHaveClass('bg-blue-600');
    expect(screen.getAllByText('Line 3')[0]).toHaveClass('bg-violet-600');
    expect(screen.getByText('X = Not available')).toBeInTheDocument();
    expect(screen.getByText('Yellow = Schedule change')).toBeInTheDocument();
  });

  it('renders MatchList with Schedule Change tag, no opposing captain or tel links, no per-line win %, and <= 7.0 line count', () => {
    const { container } = render(<MatchList schedule={schedule} />);
    expect(screen.getByText('Schedule Change')).toBeInTheDocument();
    expect(screen.queryByText(/opp\. cpt/i)).not.toBeInTheDocument();
    expect(container.querySelectorAll('a[href^="tel:"]')).toHaveLength(0);
    expect(screen.getAllByText('3/3 lines set').length).toBeGreaterThan(0);
    expect(screen.getByText('1/3 lines ≤ 7.0')).toBeInTheDocument();
  });

  it('renders WaiversTable in its own view with signed/pending summary and merged Balls on-hand column', () => {
    render(<WaiversTable schedule={schedule} />);
    expect(screen.getByText('5 of 11 signed')).toBeInTheDocument();
    expect(screen.getByText('6 pending')).toBeInTheDocument();
    expect(screen.getByText('Balls on hand: 7')).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Rank',
      'Name',
      'Waiver',
      'Balls',
    ]);
    expect(screen.getAllByText('Signed')).toHaveLength(5);
    expect(screen.getAllByText('Pending')).toHaveLength(6);
  });

  it('omits Balls column in WaiversTable when balls data is absent', () => {
    const withoutBalls = parseSchedulePayload(
      { ...TEST_SCHEDULE_PAYLOAD, balls: null },
      new Date('2026-12-19T20:00:00Z')
    );
    render(<WaiversTable schedule={withoutBalls} />);
    expect(screen.queryByText(/balls on hand/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Rank',
      'Name',
      'Waiver',
    ]);
  });

  it('switches to Team Checklist tab, omits Matchups and Balls tabs, and calls window.print when Print is clicked', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(TEST_SCHEDULE_PAYLOAD);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    const { container } = render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    await user.click(await screen.findByRole('tab', { name: /team checklist/i }));
    expect(screen.getByText('5 of 11 signed')).toBeInTheDocument();
    expect(screen.getByText('Balls on hand: 7')).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /matchups/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /^balls$/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Next Match Confirmations')).not.toBeInTheDocument();
    expect(container.querySelectorAll('a[href^="tel:"]')).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: /print/i }));
    await user.click(screen.getByRole('menuitem', { name: /print \/ save pdf/i }));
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
    expect(headers).toEqual(['Rank', 'Name', 'Waiver', 'Schedule Sent', 'Balls']);

    expect(screen.getAllByText('Sent')).toHaveLength(2);
    expect(screen.getByText('Partial')).toBeInTheDocument();
    expect(screen.getAllByText('Pending')).toHaveLength(2);
  });

  it('includes Waivers and Schedule Sent/Notes for print while on the Schedule tab', async () => {
    const user = userEvent.setup();
    const withNotes = {
      ...TEST_SCHEDULE_PAYLOAD,
      waivers: {
        sheetName: 'Waivers',
        rows: [
          ['Group', 'Rank', 'Name', 'Waiver', 'Availability', 'Notes'],
          ['Women', '3.5', 'Maya Tanaka', '❌ Pending', '⏳ Partial', 'Out week 2'],
          ['Men', '4.0', 'Alex Rivera', '✅ Signed', '✅ Sent', 'Available all'],
        ],
      },
    };
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(withNotes);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    const scheduleSection = await screen.findByTestId('print-schedule-section');
    const waiversSection = screen.getByTestId('print-waivers-section');
    expect(scheduleSection).toHaveClass('block');
    expect(waiversSection).toHaveClass('hidden', 'print:block', 'print:break-inside-avoid');
    expect(waiversSection).toHaveTextContent('Waivers: 1 of 2 signed');
    expect(waiversSection).toHaveTextContent('Schedule sent: 1 of 2');
    expect(waiversSection).toHaveTextContent('Out week 2');
    expect(waiversSection).toHaveTextContent('Available all');

    await user.click(screen.getByRole('button', { name: /print/i }));
    await user.click(screen.getByRole('menuitem', { name: /print \/ save pdf/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });

  it('keeps Schedule section mounted for print while on the Team Checklist tab', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(TEST_SCHEDULE_PAYLOAD);

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    await user.click(await screen.findByRole('tab', { name: /team checklist/i }));
    const scheduleSection = screen.getByTestId('print-schedule-section');
    const waiversSection = screen.getByTestId('print-waivers-section');
    expect(scheduleSection).toHaveClass('hidden', 'print:block');
    expect(waiversSection).toHaveClass('block', 'print:break-inside-avoid');
    expect(scheduleSection).toHaveTextContent('X = Not available');
    vi.restoreAllMocks();
  });

  it('omits empty waivers section on Schedule tab when no waivers are present', async () => {
    const user = userEvent.setup();
    const withoutWaivers = {
      ...TEST_SCHEDULE_PAYLOAD,
      rows: TEST_SCHEDULE_PAYLOAD.rows.map((row) => [...row]),
      waivers: null,
    };
    vi.spyOn(api, 'getAppsScriptUrl').mockReturnValue('https://script.google.com/macros/s/test/exec');
    vi.spyOn(api, 'fetchScheduleFromSheet').mockResolvedValue(withoutWaivers);

    render(<App />);
    await user.type(screen.getByLabelText(/team passcode/i), 'secret');
    await user.click(screen.getByRole('button', { name: /view team schedule/i }));

    await screen.findByTestId('print-schedule-section');
    expect(screen.queryByTestId('print-waivers-section')).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('renders two-column print tbody structure with preserved single thead in WaiversTable', () => {
    const withAvailability = {
      ...TEST_SCHEDULE_PAYLOAD,
      waivers: {
        sheetName: 'Waivers',
        rows: [
          ['Group', 'Rank', 'Name', 'Waiver', 'Availability'],
          ['Women', '3.5', 'Maya Tanaka', '❌ Pending', '❌ Pending'],
          ['Men', '4.0', 'Alex Rivera', '✅ Signed', '✅ Sent'],
        ],
      },
    };
    const parsed = parseSchedulePayload(withAvailability, new Date('2026-12-19T20:00:00Z'));

    const { container } = render(<WaiversTable schedule={parsed} />);
    const table = container.querySelector('table.print-waivers-table.print-waivers-two-col');
    expect(table).toBeInTheDocument();
    expect(table?.querySelectorAll('thead')).toHaveLength(1);
    expect(table?.querySelector('thead')).toHaveClass('print:hidden');
    expect(table?.querySelectorAll('tbody.print-waivers-section')).toHaveLength(2);
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Rank',
      'Name',
      'Waiver',
      'Schedule Sent',
      'Balls',
    ]);
  });

  it('renders Games (1st Half/2nd Half/Total) headers, gray tentative columns, dashed tentative Line pills, trims trailing March post-season columns, and styles MatchList', async () => {
    const user = userEvent.setup();
    const withTentativeAndHalves = {
      updatedAt: '2026-12-27T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan', '10-Jan', '17-Jan', '24-Jan', '31-Jan', '7-Feb', '14-Feb', '21-Feb', '28-Feb', '7-Mar', '14-Mar', '21-Mar', '28-Mar'],
        ['', '', 'Time', '9:30 AM', '12:30 PM', '8:00 AM', '9:30 AM', '', '9:30 AM', '1:30 PM', '12:30 PM', '9:30 AM', '', '', 'TBD', 'TBD'],
        ['', '', 'Vs Team', 'Opp 1', 'Opp 2', 'Opp 3', 'Opp 4', 'BYE', 'Opp 5', 'Opp 6', 'Opp 7', 'Opp 8', 'BYE', 'BYE', 'Playoffs - Semis', 'Playoffs - Finals'],
        ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
        ['Rank', 'Name', '1H / 2H (Tot)', 'Park', 'Park', 'Park', 'Park', '', 'Park', 'Park', 'Park', 'Park', 'Make-up Deadline', '', 'TBD', 'TBD'],
        ['3.0', 'Claire Santos', '2 / 1 (3)', 'Line 1', '', 'Line 2', '', '', 'Line 1?', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
        ['4.0', 'Alex Rivera', '2 / 1 (3)', 'Line 1', 'Line 2', '', '', '', 'Line 1?', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
        ['Line #? = Tentative lineup (2nd Half: Feb 7–28)', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
      ],
      backgrounds: Array.from({ length: 11 }, () => Array(16).fill('#ffffff')),
    };
    const parsed = parseSchedulePayload(withTentativeAndHalves, new Date('2026-12-27T20:00:00Z'));

    const { unmount } = render(<ScheduleTable schedule={parsed} />);
    expect(screen.getByTitle('Total scheduled games')).toHaveTextContent('Games');
    expect(screen.queryByTitle('1st Half games')).not.toBeInTheDocument();
    expect(screen.queryByTitle('2nd Half games')).not.toBeInTheDocument();
    expect(screen.queryByTitle('2nd Half games (tentative)')).not.toBeInTheDocument();
    expect(screen.getByText('1st Half')).toBeInTheDocument();
    const tentativeBanner = screen.getByText('2nd Half · Tentative');
    expect(tentativeBanner).toBeInTheDocument();
    expect(tentativeBanner).toHaveClass('bg-gray-300');
    expect(screen.getByText('31-Jan')).toBeInTheDocument();
    expect(screen.getByText('28-Feb')).toBeInTheDocument();
    expect(screen.queryByText('7-Mar')).not.toBeInTheDocument();
    expect(screen.queryByText('14-Mar')).not.toBeInTheDocument();
    expect(screen.queryByText('21-Mar')).not.toBeInTheDocument();
    expect(screen.queryByText('28-Mar')).not.toBeInTheDocument();
    expect(screen.queryByText('Playoffs - Semis')).not.toBeInTheDocument();
    expect(screen.queryByText('Playoffs - Finals')).not.toBeInTheDocument();
    const jan3Header = screen.getByText('3-Jan').closest('th');
    const feb7Header = screen.getByText('7-Feb').closest('th');
    expect(jan3Header).not.toHaveClass('bg-gray-200');
    expect(feb7Header).toHaveClass('bg-gray-200');
    expect(screen.getByText('Line')).toBeInTheDocument();
    const tentativePills = screen.getAllByTitle('Tentative lineup');
    expect(tentativePills.length).toBeGreaterThanOrEqual(2);
    expect(tentativePills[0]).toHaveTextContent('Line 1');
    expect(tentativePills[0]).toHaveClass('border-dashed');
    expect(tentativePills[0].closest('td')).toHaveClass('bg-gray-200/80');
    const jan3Line1Cell = screen.getAllByText('Line 1')[0].closest('td');
    expect(jan3Line1Cell).not.toHaveClass('bg-gray-200/80');
    unmount();

    render(<MatchList schedule={parsed} />);
    expect(screen.getAllByText('1st Half').length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText('2nd Half · Tentative')).toBeInTheDocument();
    expect(screen.getAllByText('2nd Half').length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText(/31-Jan/)).toBeInTheDocument();
    expect(screen.getByText(/28-Feb/)).toBeInTheDocument();
    expect(screen.queryByText(/7-Mar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/14-Mar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/21-Mar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/28-Mar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Playoffs - Semis/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Playoffs - Finals/)).not.toBeInTheDocument();
    expect(screen.getByText('Line')).toBeInTheDocument();
    const feb7Card = screen.getByText(/7-Feb/).closest('article');
    expect(feb7Card).toHaveClass('bg-gray-100/90');
    // Open the 7-Feb tentative match card to inspect compact roster counts and tentative border
    const rosterButtons = screen.getAllByRole('button', { name: /roster/i });
    await user.click(rosterButtons[5]);
    expect(screen.getAllByText('Games').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('Games: 1st / 2nd (Total)')).not.toBeInTheDocument();
    expect(screen.getAllByTitle('3 scheduled games').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByTitle('Tentative lineup').length).toBeGreaterThanOrEqual(2);
  });

  it('renders simplified ? and X badges without verbose sheet annotations in ScheduleTable and MatchList while keeping Line 1?', async () => {
    const user = userEvent.setup();
    const withAnnotatedCells = {
      updatedAt: '2026-12-27T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan', '10-Jan', '24-Jan', '7-Feb', '14-Feb'],
        ['', '', 'Time', '9:30 AM', '12:30 PM', '9:30 AM', '9:30 AM', '1:30 PM'],
        ['', '', 'Vs Team', 'Opp 1', 'Opp 2', 'Opp 3', 'Opp 4', 'Opp 5'],
        ['', '', '', '', '', '', '', ''],
        ['Rank', 'Name', '1H / 2H (Tot)', 'Park', 'Park', 'Park', 'Park', 'Park'],
        ['3.0', 'Claire Santos', '0 / 0 (0)', '? ⚠️ 6.0 8am', '? (6.0 8am)', '? (17 or 24)', '? (if needed)', 'X (6.0 Ewa)'],
        ['3.5', 'Hannah Park', '0 / 1 (1)', '', '? (1 of 2)', 'Line 1?', '', ''],
        ['', '', '', '', '', '', '', ''],
        ['4.0', 'Alex Rivera', '0 / 1 (1)', '', '', 'Line 1?', '', ''],
      ],
      backgrounds: Array.from({ length: 10 }, () => Array(8).fill('#ffffff')),
    };
    const parsed = parseSchedulePayload(withAnnotatedCells, new Date('2026-12-27T20:00:00Z'));
    const hiddenNotes = ['6.0 8am', '6.0 Ewa', '17 or 24', 'if needed', '1 of 2', '⚠️'];

    const { container, unmount } = render(<ScheduleTable schedule={parsed} />);
    const tableText = container.textContent ?? '';
    for (const note of hiddenNotes) {
      expect(tableText).not.toContain(note);
    }
    const tentativeBadges = screen.getAllByTitle('Questionable / Tentative');
    expect(tentativeBadges).toHaveLength(5);
    for (const badge of tentativeBadges) {
      expect(badge).toHaveTextContent('?');
    }
    const unavailableBadges = screen.getAllByTitle('Not available');
    expect(unavailableBadges).toHaveLength(1);
    expect(unavailableBadges[0]).toHaveTextContent('X');
    expect(screen.getAllByText('Line 1')).toHaveLength(2);
    expect(screen.getAllByTitle('Tentative lineup')).toHaveLength(2);
    unmount();

    const listRender = render(<MatchList schedule={parsed} />);
    // 3-Jan is expanded by default; expand the remaining 4 match cards
    const rosterButtons = screen.getAllByRole('button', { name: /roster/i });
    for (let i = 1; i < rosterButtons.length; i++) {
      await user.click(rosterButtons[i]);
    }
    const listText = listRender.container.textContent ?? '';
    for (const note of hiddenNotes) {
      expect(listText).not.toContain(note);
    }
    const listTentativeBadges = screen.getAllByTitle('Questionable / Tentative');
    expect(listTentativeBadges).toHaveLength(5);
    for (const badge of listTentativeBadges) {
      expect(badge).toHaveTextContent('?');
    }
    expect(screen.getAllByText('X')).toHaveLength(1);
    expect(screen.getAllByText('Line 1').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByTitle('Tentative lineup').length).toBeGreaterThanOrEqual(2);
  });

  it('shows Home ball providers and Away do-not-use-balls guidance in ScheduleTable and MatchList', async () => {
    const user = userEvent.setup();
    const withHomeAway = {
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
    const parsed = parseSchedulePayload(withHomeAway, new Date('2026-12-27T20:00:00Z'));

    const { unmount } = render(<ScheduleTable schedule={parsed} />);
    expect(screen.getByText('Balls')).toBeInTheDocument();
    expect(screen.getByText('Our balls')).toBeInTheDocument();
    expect(screen.getByText('Opp balls')).toBeInTheDocument();
    expect(screen.getByText("Don't use ours")).toBeInTheDocument();
    expect(screen.getByText('Daniel, Alex')).toBeInTheDocument();
    expect(screen.getByText('+1 needed')).toBeInTheDocument();
    expect(screen.getAllByTitle('Use your balls (Home game)')).toHaveLength(2);
    expect(
      screen.getByText('= Use your balls (Home only; Away = opponent provides)')
    ).toBeInTheDocument();
    unmount();

    render(<MatchList schedule={parsed} />);
    expect(screen.getByText('Home · Our Balls')).toBeInTheDocument();
    expect(screen.getByText('Away · Opp Balls')).toBeInTheDocument();
    expect(
      screen.getByText('Away game — opponent provides balls (do not use ours)')
    ).toBeInTheDocument();
    expect(screen.getAllByText('Use balls').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Needs balls')).toBeInTheDocument();
    expect(screen.getAllByText('Use ball')).toHaveLength(2);

    // Expand the Away match card (10-Jan) and confirm NO Use balls / Use ball badges appear there
    const rosterButtons = screen.getAllByRole('button', { name: /roster/i });
    await user.click(rosterButtons[1]);
    const awayCard = screen.getByText(/10-Jan/).closest('article')!;
    expect(awayCard).not.toHaveTextContent('Use balls');
    expect(awayCard).not.toHaveTextContent('Use ball');
  });

  it('renders inline confirmations in ScheduleTable and MatchList without a top card', () => {
    const withPartialConfirmations = {
      ...TEST_SCHEDULE_PAYLOAD,
      rows: [
        ...TEST_SCHEDULE_PAYLOAD.rows.map((row, rIdx) => {
          if (rIdx === 12) return row.map((c, cIdx) => (cIdx === 3 ? 'Line 1 ✓' : c));
          if (rIdx === 17) return row.map((c, cIdx) => (cIdx === 3 ? 'Line 3 ✓' : c));
          return row;
        }),
        ['Line # ✓ = Confirmed playing', ...Array(16).fill('')],
      ],
      backgrounds: [
        ...TEST_SCHEDULE_PAYLOAD.backgrounds,
        Array(17).fill('#ffffff'),
      ],
    };
    const parsedPartial = parseSchedulePayload(
      withPartialConfirmations,
      new Date('2026-12-19T20:00:00Z')
    );

    const { unmount: unmountGrid } = render(<ScheduleTable schedule={parsedPartial} />);
    expect(screen.getAllByTitle('Confirmed playing')).toHaveLength(2);
    expect(screen.getAllByTitle('Pending confirmation')).toHaveLength(4);
    expect(screen.getByText('2/6 ✓')).toBeInTheDocument();
    expect(screen.getByText('Line # ✓ = Confirmed playing')).toBeInTheDocument();
    expect(screen.getByText('= Pending confirmation')).toBeInTheDocument();
    unmountGrid();

    render(<MatchList schedule={parsedPartial} />);
    expect(screen.getByText('2/6 confirmed')).toBeInTheDocument();
    expect(screen.getAllByTitle('Confirmed playing').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Line # ✓ = Confirmed playing')).toBeInTheDocument();
  });

  it('renders Courts row in ScheduleTable and Cts badges in MatchList with yellow highlight, and omits when absent', () => {
    const withoutCourts = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-19T20:00:00Z')
    );
    const { unmount: unmountNoCourts } = render(<ScheduleTable schedule={withoutCourts} />);
    expect(screen.queryByText('Courts')).not.toBeInTheDocument();
    unmountNoCourts();

    const withCourts = {
      updatedAt: '2026-12-29T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan', '10-Jan', '17-Jan'],
        ['', '', 'Time', '9:30 AM', '', '8:00 AM'],
        ['', '', 'Vs Team', 'Opp 1', 'BYE', 'Opp 2'],
        ['', '', '', '', '', ''],
        ['', '', 'Location', 'Park A (Home)', 'Moved to Sun 1/17', 'Park B (Away)'],
        ['Rank', 'Name', '1H / 2H (Tot)\nCourts', '8, 9, 10', '', '2, 3, 4'],
        ['3.0', 'Claire Santos', '1 / 0 (1)', 'Line 1', '', ''],
        ['', '', '', '', '', ''],
        ['4.0', 'Alex Rivera', '1 / 0 (1)', 'Line 1', '', ''],
      ],
      backgrounds: [
        Array(6).fill('#ffffff'),
        Array(6).fill('#ffffff'),
        Array(6).fill('#ffffff'),
        Array(6).fill('#ffffff'),
        Array(6).fill('#ffffff'),
        ['#ffffff', '#ffffff', '#ffffff', '#e6f3f8', '#fff2cc', '#fff2cc'],
        ['#b6dde8', '#b6dde8', '#b6dde8', '#b6dde8', '#b6dde8', '#fff2cc'],
        Array(6).fill('#ffffff'),
        Array(6).fill('#f2dbdb'),
        Array(6).fill('#ffffff'),
      ],
    };
    const parsedWithCourts = parseSchedulePayload(withCourts, new Date('2026-12-19T20:00:00Z'));

    const { unmount: unmountGrid } = render(<ScheduleTable schedule={parsedWithCourts} />);
    expect(screen.getByText('Courts')).toBeInTheDocument();
    expect(screen.getByText('8, 9, 10')).toBeInTheDocument();
    const changedCourtCell = screen.getByText('2, 3, 4').closest('td');
    expect(changedCourtCell).toHaveClass('bg-[#fef08a]');
    unmountGrid();

    render(<MatchList schedule={parsedWithCourts} />);
    expect(screen.getByText('Cts 8, 9, 10')).toBeInTheDocument();
    expect(screen.getByText('Cts 2, 3, 4')).toHaveClass('bg-[#fef08a]');
  });

  it('renders warning icons and legend item for assigned cells with ⚠️ in ScheduleTable and MatchList', () => {
    const withWarning = {
      updatedAt: '2026-12-29T18:00:00Z',
      timeZone: 'Pacific/Honolulu',
      sheetName: 'Schedule',
      rows: [
        ['Sample 7.0 Mixed 18+ 2027'],
        ['Captain', 'Alex', 'Date', '3-Jan'],
        ['', '', 'Time', '9:30 AM'],
        ['', '', 'Vs Team', 'Opp 1'],
        ['', '', '', ''],
        ['', '', 'Location', 'Park A (Home)'],
        ['Rank', 'Name', '1H / 2H (Tot)\nCourts', '8, 9, 10'],
        ['3.5', 'Maya Tanaka', '1 / 0 (1)', 'Line 3? ⚠️'],
        ['', '', '', ''],
        ['3.5', 'Daniel Cho', '1 / 0 (1)', 'Line 3?'],
      ],
      backgrounds: [
        Array(4).fill('#ffffff'),
        Array(4).fill('#ffffff'),
        Array(4).fill('#ffffff'),
        Array(4).fill('#ffffff'),
        Array(4).fill('#ffffff'),
        ['#ffffff', '#ffffff', '#ffffff', '#e6f3f8'],
        ['#b6dde8', '#b6dde8', '#b6dde8', '#b6dde8'],
        Array(4).fill('#ffffff'),
        Array(4).fill('#f2dbdb'),
        Array(4).fill('#ffffff'),
      ],
    };
    const parsed = parseSchedulePayload(withWarning, new Date('2026-12-19T20:00:00Z'));

    const { unmount } = render(<ScheduleTable schedule={parsed} />);
    expect(screen.getAllByText('Line 3')).toHaveLength(2);
    expect(screen.getAllByTitle('Tentative lineup')).toHaveLength(2);
    expect(screen.getAllByTitle('Unsure / backup ready')).toHaveLength(1);
    expect(screen.getByText('= Unsure / backup ready')).toBeInTheDocument();
    unmount();

    render(<MatchList schedule={parsed} />);
    expect(screen.getAllByTitle('Unsure / backup ready').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('= Unsure / backup ready')).toBeInTheDocument();
    expect(screen.getByText('1/3 lines set')).toBeInTheDocument();
  });
});
