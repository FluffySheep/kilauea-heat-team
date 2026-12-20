import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MixedLinesPanel } from '../MixedLinesPanel';
import { analyzeMatchPairings } from '../../lib/mixedDoubles';
import { parseSchedulePayload } from '../../lib/sheetParser';
import { TEST_SCHEDULE_PAYLOAD } from '../../test/fixtures';

describe('MixedLinesPanel', () => {
  it('renders 3 valid assigned mixed doubles courts with combined <= 7.0 ratings', () => {
    const schedule = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-19T20:00:00Z')
    );
    const analysis = analyzeMatchPairings(schedule.players, schedule.matches[0].colIndex, 7.0);

    render(<MixedLinesPanel analysis={analysis} />);

    expect(screen.getByText(/assigned mixed doubles courts/i)).toBeInTheDocument();
    expect(screen.getByText('3/3 lines set')).toBeInTheDocument();
    expect(screen.getAllByText('7.0 / 7.0')).toHaveLength(3);
  });

  it('surfaces a 7.0 rating-crunch warning when fewer than 3 legal <= 7.0 pairs can be formed', () => {
    const schedule = parseSchedulePayload(
      TEST_SCHEDULE_PAYLOAD,
      new Date('2026-12-19T20:00:00Z')
    );
    // Week 5 (31-Jan): both 3.0 women + 3.5M & 3.0M are X -> only 1 legal <= 7.0 pair possible!
    const week5 = schedule.matches[4];
    const analysis = analyzeMatchPairings(schedule.players, week5.colIndex, 7.0);

    render(<MixedLinesPanel analysis={analysis} />);

    expect(screen.getByText('1/3 lines ≤ 7.0')).toBeInTheDocument();
    expect(screen.getByText(/only 1 of 3 legal mixed pairs/i)).toBeInTheDocument();
  });
});
