import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ScheduleTable } from '../ScheduleTable';
import { MatchList } from '../MatchList';
import { parseSchedulePayload } from '../../lib/sheetParser';
import { TEST_SCHEDULE_PAYLOAD } from '../../test/fixtures';

describe('Simplified schedule views', () => {
  const schedule = parseSchedulePayload(
    TEST_SCHEDULE_PAYLOAD,
    new Date('2026-12-19T20:00:00Z')
  );

  it('renders ScheduleTable with Women/Men groups, <= 7.0 Lines row, and legend', () => {
    render(<ScheduleTable schedule={schedule} />);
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
});
