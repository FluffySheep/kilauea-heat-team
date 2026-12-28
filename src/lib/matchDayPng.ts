import type {
  MatchColumn,
  ParsedSchedule,
  PlayerGroup,
} from '../types/schedule';
import { formatRating } from './mixedDoubles';
import {
  buildMatchDayExportData,
  buildMatchDayFilename,
  type MatchDayBallSection,
  type MatchDayExportData,
  type MatchDayPlayerWithBalls,
  type MatchDaySingleMatchData,
} from './matchDayExport';

const LOGICAL_WIDTH = 860;
const SCALE = 2;
const OUTER_PAD = 28;
const CONTENT_WIDTH = LOGICAL_WIDTH - OUTER_PAD * 2;
const FONT_FAMILY =
  "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

interface LinePalette {
  rowBg: string;
  rowBorder: string;
  pillBg: string;
  pillText: string;
  pillBorder?: string;
}

function getLinePalette(
  lineNumber: 1 | 2 | 3 | null,
  isTentative: boolean,
  isValid = true
): LinePalette {
  if (!isValid) {
    return {
      rowBg: '#fef2f2',
      rowBorder: '#fecaca',
      pillBg: '#fee2e2',
      pillText: '#991b1b',
      pillBorder: '#f87171',
    };
  }
  if (isTentative) {
    switch (lineNumber) {
      case 1:
        return {
          rowBg: '#f3f4f6',
          rowBorder: '#d1d5db',
          pillBg: '#d1fae5',
          pillText: '#064e3b',
          pillBorder: '#10b981',
        };
      case 2:
        return {
          rowBg: '#f3f4f6',
          rowBorder: '#d1d5db',
          pillBg: '#dbeafe',
          pillText: '#1e3a8a',
          pillBorder: '#3b82f6',
        };
      case 3:
        return {
          rowBg: '#f3f4f6',
          rowBorder: '#d1d5db',
          pillBg: '#ede9fe',
          pillText: '#4c1d95',
          pillBorder: '#8b5cf6',
        };
      default:
        return {
          rowBg: '#f3f4f6',
          rowBorder: '#d1d5db',
          pillBg: '#d1fae5',
          pillText: '#064e3b',
          pillBorder: '#10b981',
        };
    }
  }
  switch (lineNumber) {
    case 1:
      return {
        rowBg: '#ecfdf5',
        rowBorder: '#a7f3d0',
        pillBg: '#059669',
        pillText: '#ffffff',
      };
    case 2:
      return {
        rowBg: '#eff6ff',
        rowBorder: '#bfdbfe',
        pillBg: '#2563eb',
        pillText: '#ffffff',
      };
    case 3:
      return {
        rowBg: '#f5f3ff',
        rowBorder: '#ddd6fe',
        pillBg: '#7c3aed',
        pillText: '#ffffff',
      };
    default:
      return {
        rowBg: '#ecfdf5',
        rowBorder: '#a7f3d0',
        pillBg: '#059669',
        pillText: '#ffffff',
      };
  }
}

function getSectionColors(group: PlayerGroup): { bg: string; text: string } {
  switch (group) {
    case 'women':
      return { bg: '#fff1f2', text: '#881337' };
    case 'men':
      return { bg: '#f0f9ff', text: '#0c4a6e' };
    default:
      return { bg: '#f5f5f4', text: '#292524' };
  }
}

function getCountTextColor(onHand: number, targetPerPlayer: number): string {
  if (onHand >= targetPerPlayer) return '#047857';
  if (onHand > 0) return '#92400e';
  return '#a8a29e';
}

function font(size: number, weight: 400 | 500 | 600 | 700 | 800 = 400): string {
  return `${weight} ${size}px ${FONT_FAMILY}`;
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  options: {
    fill?: string;
    stroke?: string;
    lineWidth?: number;
    dash?: number[];
  }
): void {
  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, r);
  if (options.fill) {
    ctx.fillStyle = options.fill;
    ctx.fill();
  }
  if (options.stroke) {
    ctx.strokeStyle = options.stroke;
    ctx.lineWidth = options.lineWidth ?? 1;
    if (options.dash && options.dash.length > 0) {
      ctx.setLineDash(options.dash);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function measurePillWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  opts: { fontSpec?: string; padX?: number } = {}
): number {
  ctx.font = opts.fontSpec ?? font(10, 700);
  const padX = opts.padX ?? 8;
  return Math.ceil(ctx.measureText(text).width) + padX * 2;
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  opts: {
    bg: string;
    textColor: string;
    borderColor?: string;
    dash?: number[];
    fontSpec?: string;
    padX?: number;
    height?: number;
    radius?: number;
    draw?: boolean;
  }
): number {
  const fontSpec = opts.fontSpec ?? font(10, 700);
  const padX = opts.padX ?? 8;
  const height = opts.height ?? 19;
  const radius = opts.radius ?? height / 2;
  ctx.font = fontSpec;
  const width = Math.ceil(ctx.measureText(text).width) + padX * 2;

  if (opts.draw !== false) {
    drawRoundedRect(ctx, x, y, width, height, radius, {
      fill: opts.bg,
      stroke: opts.borderColor,
      lineWidth: 1,
      dash: opts.dash,
    });
    ctx.fillStyle = opts.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = fontSpec;
    ctx.fillText(text, x + width / 2, y + height / 2 + 0.5);
  }
  return width;
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (maxWidth <= 0) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = '…';
  let candidate = text;
  while (candidate.length > 0 && ctx.measureText(candidate + ellipsis).width > maxWidth) {
    candidate = candidate.slice(0, -1);
  }
  return candidate ? `${candidate}${ellipsis}` : ellipsis;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  const words = cleaned.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function formatMemberNameRank(entry: MatchDayPlayerWithBalls): string {
  const rankPart = entry.player.rank ? ` (${entry.player.rank})` : '';
  return `${entry.player.name}${rankPart}`;
}

function drawHighlightedTextSegment(
  ctx: CanvasRenderingContext2D,
  x: number,
  centerY: number,
  text: string,
  opts: {
    fontSpec: string;
    textColor: string;
    highlight: boolean;
    draw: boolean;
  }
): number {
  ctx.font = opts.fontSpec;
  const textWidth = Math.ceil(ctx.measureText(text).width);
  const padX = opts.highlight ? 4 : 0;
  const totalWidth = textWidth + padX * 2;
  if (opts.draw) {
    if (opts.highlight) {
      drawRoundedRect(ctx, x, centerY - 9, totalWidth, 18, 4, { fill: '#fef08a' });
    }
    ctx.fillStyle = opts.highlight ? '#78350f' : opts.textColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = opts.fontSpec;
    ctx.fillText(text, x + padX, centerY);
  }
  return totalWidth;
}

function renderPlayerCourtSide(
  ctx: CanvasRenderingContext2D,
  x: number,
  centerY: number,
  maxWidth: number,
  members: MatchDayPlayerWithBalls[],
  missingLabel: string,
  isProvider: boolean,
  draw: boolean
): void {
  if (members.length === 0) {
    if (draw) {
      ctx.font = font(12, 600);
      ctx.fillStyle = '#b91c1c';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(missingLabel, x, centerY);
    }
    return;
  }

  const first = members[0];
  const badgeText = 'Use balls';
  const badgeW = isProvider
    ? measurePillWidth(ctx, badgeText, { fontSpec: font(9, 700), padX: 6 })
    : 0;
  const gapAfterName = isProvider ? 6 : 0;
  const nameText =
    members.length > 1
      ? members.map((m) => `${m.player.name}${m.player.rank ? ` (${m.player.rank})` : ''}`).join(', ')
      : `${first.player.name}${first.player.rank ? ` (${first.player.rank})` : ''}`;

  const availNameW = Math.max(40, maxWidth - badgeW - gapAfterName);
  ctx.font = font(12, 600);
  const clipped = truncateText(ctx, nameText, availNameW);
  const actualNameW = Math.ceil(ctx.measureText(clipped).width);

  if (draw) {
    ctx.fillStyle = '#1c1917';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(clipped, x, centerY);

    if (isProvider) {
      drawPill(ctx, x + actualNameW + gapAfterName, centerY - 8.5, badgeText, {
        bg: '#ecfccb',
        borderColor: '#a3e635',
        textColor: '#365314',
        fontSpec: font(9, 700),
        padX: 6,
        height: 17,
        radius: 4,
        draw: true,
      });
    }
  }
}

function renderMatchCard(
  ctx: CanvasRenderingContext2D,
  matchData: MatchDaySingleMatchData,
  cardTop: number,
  limitLabel: string,
  draw: boolean
): number {
  const { match, ballPlan } = matchData;
  const isHome = !match.isBye && match.venueType === 'home';
  const isAway = !match.isBye && match.venueType === 'away';
  const cardX = OUTER_PAD;
  const cardW = CONTENT_WIDTH;
  const innerPad = 14;
  const innerX = cardX + innerPad;
  const innerW = cardW - innerPad * 2;
  const bannerH = match.isBye ? 44 : 66;
  const hasLineIssue = matchData.hasAssignedLineup
    ? matchData.assignedHasErrors
    : matchData.maxLegalLines < matchData.requiredLines;

  // Ball notice banner measurement
  const showHomeBar =
    isHome &&
    (ballPlan.providers.length > 0 || ballPlan.courtsNeedingBalls.length > 0);
  const homeBarParts: string[] = [];
  if (ballPlan.providers.length > 0) {
    homeBarParts.push(
      ballPlan.providers.map((p) => `${p.lineLabel}: ${p.playerName}`).join(' · ')
    );
  }
  if (ballPlan.courtsNeedingBalls.length > 0) {
    homeBarParts.push(
      ballPlan.courtsNeedingBalls.map((l) => `${l}: Needs balls`).join(' · ')
    );
  }
  const homeBarText = homeBarParts.join(' · ');
  ctx.font = font(10.5, 600);
  const homeBarLines = showHomeBar
    ? wrapTextLines(ctx, `Use balls: ${homeBarText}`, innerW - 22)
    : [];
  const ballBannerH = isAway
    ? 28
    : showHomeBar
      ? Math.max(28, homeBarLines.length * 15 + 12)
      : 0;

  let bodyH = ballBannerH > 0 ? ballBannerH + 10 : 0;
  const hasAnyAssigned =
    matchData.lines.length > 0 || matchData.unbucketedAssigned.length > 0;
  const showFooterSubs =
    matchData.hasAssignedLineup &&
    (matchData.availableWomen.length > 0 ||
      matchData.availableMen.length > 0 ||
      matchData.availableOther.length > 0);
  const subsText = showFooterSubs
    ? [...matchData.availableWomen, ...matchData.availableMen, ...matchData.availableOther]
        .map(formatMemberNameRank)
        .join(', ')
    : '';
  const questionableText = matchData.questionablePlayers
    .map(formatMemberNameRank)
    .join(', ');
  const unavailableText = matchData.unavailablePlayers
    .map(formatMemberNameRank)
    .join(', ');

  const wrapFooterLines = (label: string, text: string): string[] => {
    if (!text) return [];
    ctx.font = font(10.5, 700);
    const labelW = Math.ceil(ctx.measureText(label).width) + 6;
    ctx.font = font(10.5, 400);
    return wrapTextLines(ctx, text, innerW - labelW);
  };

  const subsLines = wrapFooterLines('Subs / Available:', subsText);
  const questionableLines = wrapFooterLines('Questionable (?):', questionableText);
  const unavailableLines = wrapFooterLines('Unavailable (X):', unavailableText);
  const hasFooterNotes =
    subsLines.length > 0 || questionableLines.length > 0 || unavailableLines.length > 0;

  let unassRowsCount = 0;
  if (hasAnyAssigned) {
    if (matchData.lines.length > 0) {
      bodyH += 18;
      bodyH += matchData.lines.length * 40 + (matchData.lines.length - 1) * 6;
    }
    if (matchData.unbucketedAssigned.length > 0) {
      if (matchData.lines.length > 0) bodyH += 8;
      bodyH +=
        matchData.unbucketedAssigned.length * 30 +
        (matchData.unbucketedAssigned.length - 1) * 6;
    }
  } else {
    bodyH += matchData.shortfallReason && !match.isBye ? 44 : 28;
    if (!match.isBye) {
      unassRowsCount = Math.max(
        matchData.availableWomen.length,
        matchData.availableMen.length,
        1
      );
      bodyH += 10 + 24 + unassRowsCount * 22 + 6;
    }
  }

  let footerH = 0;
  if (hasFooterNotes) {
    footerH = 12;
    if (subsLines.length > 0) footerH += subsLines.length * 15 + 4;
    if (questionableLines.length > 0) footerH += questionableLines.length * 15 + 4;
    if (unavailableLines.length > 0) footerH += unavailableLines.length * 15 + 2;
  }

  const cardH = bannerH + innerPad + bodyH + (hasFooterNotes ? 10 + footerH : 0) + innerPad;
  const cardBorderColor = match.hasScheduleChange
    ? '#fcd34d'
    : match.isNext
      ? '#f5b5a8'
      : match.isTentativeMatch
        ? '#d1d5db'
        : '#e7e5e4';
  const bannerBg = match.isTentativeMatch
    ? '#f3f4f6'
    : match.isNext
      ? '#fff5f2'
      : '#fafaf9';

  if (draw) {
    drawRoundedRect(ctx, cardX, cardTop, cardW, cardH, 10, {
      fill: '#ffffff',
      stroke: cardBorderColor,
      lineWidth: 1.25,
    });

    ctx.save();
    traceRoundedRect(ctx, cardX + 0.5, cardTop + 0.5, cardW - 1, cardH - 1, 9.5);
    ctx.clip();
    ctx.fillStyle = bannerBg;
    ctx.fillRect(cardX, cardTop, cardW, bannerH);
    ctx.restore();

    ctx.strokeStyle = '#e7e5e4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cardX, cardTop + bannerH);
    ctx.lineTo(cardX + cardW, cardTop + bannerH);
    ctx.stroke();

    const dateText = match.weekdayLabel
      ? `${match.weekdayLabel}, ${match.dateLabel}`
      : match.dateLabel;
    let bx = innerX;
    bx += drawHighlightedTextSegment(ctx, bx, cardTop + 21, dateText, {
      fontSpec: font(15, 800),
      textColor: '#1c1917',
      highlight: match.changedFields.includes('Date'),
      draw: true,
    });
    bx += 8;

    if (match.isNext) {
      bx +=
        drawPill(ctx, bx, cardTop + 12, 'NEXT', {
          bg: '#d94e34',
          textColor: '#ffffff',
          fontSpec: font(9, 800),
          padX: 7,
          height: 18,
          radius: 4,
          draw: true,
        }) + 6;
    }
    if (match.half === 'first') {
      bx +=
        drawPill(ctx, bx, cardTop + 12, '1st Half', {
          bg: '#ecfdf5',
          borderColor: '#a7f3d0',
          textColor: '#065f46',
          fontSpec: font(9.5, 700),
          padX: 7,
          height: 18,
          radius: 4,
          draw: true,
        }) + 6;
    } else if (match.half === 'second') {
      bx +=
        drawPill(
          ctx,
          bx,
          cardTop + 12,
          match.isTentativeMatch ? '2nd Half · Tentative' : '2nd Half',
          {
            bg: match.isTentativeMatch ? '#e5e7eb' : '#fffbeb',
            borderColor: match.isTentativeMatch ? '#d1d5db' : '#fde68a',
            textColor: match.isTentativeMatch ? '#1f2937' : '#78350f',
            fontSpec: font(9.5, 700),
            padX: 7,
            height: 18,
            radius: 4,
            draw: true,
          }
        ) + 6;
    }
    if (match.hasScheduleChange) {
      bx +=
        drawPill(ctx, bx, cardTop + 12, 'Schedule Change', {
          bg: '#fef08a',
          borderColor: '#facc15',
          textColor: '#78350f',
          fontSpec: font(9.5, 700),
          padX: 7,
          height: 18,
          radius: 4,
          draw: true,
        }) + 6;
    }
    if (isHome) {
      bx +=
        drawPill(ctx, bx, cardTop + 12, 'HOME · OUR BALLS', {
          bg: '#ecfdf5',
          borderColor: '#a7f3d0',
          textColor: '#065f46',
          fontSpec: font(9, 700),
          padX: 7,
          height: 18,
          radius: 4,
          draw: true,
        }) + 6;
    } else if (isAway) {
      bx +=
        drawPill(ctx, bx, cardTop + 12, 'AWAY · OPP BALLS', {
          bg: '#f1f5f9',
          borderColor: '#cbd5e1',
          textColor: '#334155',
          fontSpec: font(9, 700),
          padX: 7,
          height: 18,
          radius: 4,
          draw: true,
        }) + 6;
    }

    const oppLabel = match.isBye
      ? 'BYE'
      : match.vsTeam
        ? `vs ${match.vsTeam}`
        : 'Opponent TBD';
    ctx.font = font(14, 700);
    const maxOppW = Math.max(100, cardX + cardW - innerPad - bx - 12);
    const oppClipped = truncateText(ctx, oppLabel, maxOppW);
    const oppW = Math.ceil(ctx.measureText(oppClipped).width);
    const oppChanged = !match.isBye && match.changedFields.includes('Opponent');
    const oppX = cardX + cardW - innerPad - oppW - (oppChanged ? 8 : 0);
    drawHighlightedTextSegment(ctx, oppX, cardTop + 21, oppClipped, {
      fontSpec: font(14, 700),
      textColor: match.isBye ? '#a8a29e' : '#1c1917',
      highlight: oppChanged,
      draw: true,
    });

    if (!match.isBye) {
      let lx = innerX;
      lx += drawHighlightedTextSegment(
        ctx,
        lx,
        cardTop + 47,
        match.time || 'Time TBD',
        {
          fontSpec: font(11.5, 600),
          textColor: '#44403c',
          highlight: match.changedFields.includes('Time'),
          draw: true,
        }
      );
      ctx.font = font(11.5, 600);
      ctx.fillStyle = '#a8a29e';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('  ·  ', lx, cardTop + 47);
      lx += ctx.measureText('  ·  ').width;

      const locMaxW = Math.max(100, innerW - (lx - innerX) - 250);
      const locText = truncateText(ctx, match.location || 'Location TBD', locMaxW);
      drawHighlightedTextSegment(ctx, lx, cardTop + 47, locText, {
        fontSpec: font(11.5, 600),
        textColor: '#44403c',
        highlight: match.changedFields.includes('Location'),
        draw: true,
      });

      const statusText = matchData.hasAssignedLineup
        ? matchData.assignedHasErrors
          ? `Lineup > ${limitLabel} / incomplete`
          : `${matchData.assignedValidCount}/${matchData.requiredLines} lines set`
        : `${Math.min(matchData.maxLegalLines, matchData.requiredLines)}/${matchData.requiredLines} lines ≤ ${limitLabel}`;
      const wText = `W ${matchData.availabilitySummary.womenAvailable}/${matchData.availabilitySummary.womenTotal}`;
      const mText = `M ${matchData.availabilitySummary.menAvailable}/${matchData.availabilitySummary.menTotal}`;

      const statusW = measurePillWidth(ctx, statusText, { fontSpec: font(9.5, 700), padX: 7 });
      const mW = measurePillWidth(ctx, mText, { fontSpec: font(9.5, 700), padX: 7 });
      const wW = measurePillWidth(ctx, wText, { fontSpec: font(9.5, 700), padX: 7 });

      let rx = cardX + cardW - innerPad - statusW;
      drawPill(ctx, rx, cardTop + 38, statusText, {
        bg: hasLineIssue ? '#fef3c7' : '#ecfdf5',
        borderColor: hasLineIssue ? '#fde68a' : '#a7f3d0',
        textColor: hasLineIssue ? '#78350f' : '#047857',
        fontSpec: font(9.5, 700),
        padX: 7,
        height: 18,
        radius: 4,
        draw: true,
      });
      rx -= 6 + mW;
      drawPill(ctx, rx, cardTop + 38, mText, {
        bg: '#f0f9ff',
        borderColor: '#bae6fd',
        textColor: '#075985',
        fontSpec: font(9.5, 700),
        padX: 7,
        height: 18,
        radius: 4,
        draw: true,
      });
      rx -= 6 + wW;
      drawPill(ctx, rx, cardTop + 38, wText, {
        bg: '#fff1f2',
        borderColor: '#fecdd3',
        textColor: '#9f1239',
        fontSpec: font(9.5, 700),
        padX: 7,
        height: 18,
        radius: 4,
        draw: true,
      });
    }
  }

  let cy = cardTop + bannerH + innerPad;

  // Ball usage notice strip
  if (isAway) {
    if (draw) {
      drawRoundedRect(ctx, innerX, cy, innerW, ballBannerH, 6, {
        fill: '#f8fafc',
        stroke: '#cbd5e1',
        lineWidth: 1,
      });
      ctx.font = font(10.5, 700);
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'Away game — opponent provides balls (do not use our balls)',
        innerX + 11,
        cy + ballBannerH / 2
      );
    }
    cy += ballBannerH + 10;
  } else if (showHomeBar) {
    const onlyNeeded =
      ballPlan.providers.length === 0 && ballPlan.courtsNeedingBalls.length > 0;
    if (draw) {
      drawRoundedRect(ctx, innerX, cy, innerW, ballBannerH, 6, {
        fill: onlyNeeded ? '#fffbeb' : '#f7fee7',
        stroke: onlyNeeded ? '#fde68a' : '#bef264',
        lineWidth: 1,
      });
      ctx.font = font(10.5, 600);
      ctx.fillStyle = onlyNeeded ? '#78350f' : '#1a2e05';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const startY = cy + (ballBannerH - homeBarLines.length * 15) / 2 + 1;
      homeBarLines.forEach((line, idx) => {
        ctx.fillText(line, innerX + 11, startY + idx * 15);
      });
    }
    cy += ballBannerH + 10;
  }

  if (hasAnyAssigned) {
    if (matchData.lines.length > 0) {
      if (draw) {
        ctx.font = font(10, 700);
        ctx.fillStyle = '#78716c';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`ASSIGNED LINEUP (≤ ${limitLabel})`, innerX, cy);

        ctx.textAlign = 'right';
        ctx.fillText('RATING', innerX + innerW, cy);
      }
      cy += 18;

      matchData.lines.forEach((line, idx) => {
        const rowH = 40;
        const palette = getLinePalette(line.lineNumber, line.isTentative, line.isValid);
        if (draw) {
          drawRoundedRect(ctx, innerX, cy, innerW, rowH, 8, {
            fill: palette.rowBg,
            stroke: palette.rowBorder,
            lineWidth: 1,
          });
          drawPill(ctx, innerX + 10, cy + 10, line.displayLabel, {
            bg: palette.pillBg,
            textColor: palette.pillText,
            borderColor: palette.pillBorder,
            dash: line.isTentative ? [3, 2] : undefined,
            fontSpec: font(10.5, 700),
            padX: 9,
            height: 20,
            radius: 5,
            draw: true,
          });
        }

        const rightColW = isHome && line.needsBalls ? 148 : 88;
        const playersX = innerX + 86;
        const playersW = innerW - 86 - rightColW - 10;
        const sideW = Math.floor((playersW - 22) / 2);
        const womanIsProvider = Boolean(
          isHome &&
            line.ballProviderId &&
            line.women.some((m) => m.player.id === line.ballProviderId)
        );
        const manIsProvider = Boolean(
          isHome &&
            line.ballProviderId &&
            line.men.some((m) => m.player.id === line.ballProviderId)
        );

        renderPlayerCourtSide(
          ctx,
          playersX,
          cy + rowH / 2,
          sideW,
          line.women,
          'Missing W',
          womanIsProvider,
          draw
        );

        if (draw) {
          ctx.font = font(12, 700);
          ctx.fillStyle = '#a8a29e';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('+', playersX + sideW + 11, cy + rowH / 2);
        }

        renderPlayerCourtSide(
          ctx,
          playersX + sideW + 22,
          cy + rowH / 2,
          sideW,
          line.men,
          'Missing M',
          manIsProvider,
          draw
        );

        if (draw) {
          const ratingText = line.issue
            ? line.issue
            : line.combinedRating !== null
              ? formatRating(line.combinedRating)
              : '';
          if (isHome && line.needsBalls) {
            const needText = 'Needs balls';
            const needW = measurePillWidth(ctx, needText, {
              fontSpec: font(9, 700),
              padX: 6,
            });
            const pillX = innerX + innerW - 10 - needW;
            drawPill(ctx, pillX, cy + 11.5, needText, {
              bg: '#fef3c7',
              borderColor: '#fcd34d',
              textColor: '#78350f',
              fontSpec: font(9, 700),
              padX: 6,
              height: 17,
              radius: 4,
              draw: true,
            });
            ctx.font = font(line.isValid ? 12 : 9.5, 700);
            ctx.fillStyle = line.isValid ? '#1c1917' : '#b91c1c';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(
              truncateText(ctx, ratingText, rightColW - needW - 14),
              pillX - 8,
              cy + rowH / 2
            );
          } else {
            ctx.font = font(line.isValid ? 12 : 9.5, 700);
            ctx.fillStyle = line.isValid ? '#1c1917' : '#b91c1c';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(
              truncateText(ctx, ratingText, rightColW - 10),
              innerX + innerW - 10,
              cy + rowH / 2
            );
          }
        }

        cy += rowH + (idx < matchData.lines.length - 1 ? 6 : 0);
      });
    }

    if (matchData.unbucketedAssigned.length > 0) {
      if (matchData.lines.length > 0) cy += 8;
      matchData.unbucketedAssigned.forEach((entry, idx) => {
        const rowH = 30;
        if (draw) {
          drawRoundedRect(ctx, innerX, cy, innerW, rowH, 6, {
            fill: '#ecfdf5',
            stroke: '#a7f3d0',
            lineWidth: 1,
          });
          const pillW = drawPill(ctx, innerX + 10, cy + 5.5, entry.label, {
            bg: '#059669',
            textColor: '#ffffff',
            fontSpec: font(9.5, 700),
            padX: 8,
            height: 19,
            radius: 5,
            draw: true,
          });
          ctx.font = font(11.5, 600);
          ctx.fillStyle = '#1c1917';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(
            formatMemberNameRank({ player: entry.player, balls: entry.balls }),
            innerX + 18 + pillW,
            cy + rowH / 2
          );
        }
        cy += rowH + (idx < matchData.unbucketedAssigned.length - 1 ? 6 : 0);
      });
    }
  } else {
    const calloutH = matchData.shortfallReason && !match.isBye ? 44 : 28;
    if (draw) {
      drawRoundedRect(ctx, innerX, cy, innerW, calloutH, 8, {
        fill: '#fffbeb',
        stroke: '#fde68a',
        lineWidth: 1,
      });
      ctx.font = font(11.5, 700);
      ctx.fillStyle = '#78350f';
      ctx.textAlign = 'left';
      ctx.textBaseline = matchData.shortfallReason && !match.isBye ? 'top' : 'middle';
      ctx.fillText(
        'Lineup not assigned yet',
        innerX + 12,
        matchData.shortfallReason && !match.isBye ? cy + 7 : cy + calloutH / 2
      );
      if (matchData.shortfallReason && !match.isBye) {
        ctx.font = font(10.5, 500);
        ctx.fillStyle = '#92400e';
        ctx.fillText(matchData.shortfallReason, innerX + 12, cy + 23);
      }
    }
    cy += calloutH;

    if (!match.isBye) {
      cy += 10;
      const colGap = 12;
      const colW = Math.floor((innerW - colGap) / 2);
      const boxH = 24 + unassRowsCount * 22 + 6;
      const groups: {
        title: string;
        headerBg: string;
        headerText: string;
        list: MatchDayPlayerWithBalls[];
      }[] = [
        {
          title: `Available Women (${matchData.availableWomen.length})`,
          headerBg: '#fff1f2',
          headerText: '#881337',
          list: matchData.availableWomen,
        },
        {
          title: `Available Men (${matchData.availableMen.length})`,
          headerBg: '#f0f9ff',
          headerText: '#0c4a6e',
          list: matchData.availableMen,
        },
      ];

      groups.forEach((grp, gIdx) => {
        const gx = innerX + gIdx * (colW + colGap);
        if (draw) {
          drawRoundedRect(ctx, gx, cy, colW, boxH, 8, {
            fill: '#ffffff',
            stroke: '#e7e5e4',
            lineWidth: 1,
          });
          ctx.save();
          traceRoundedRect(ctx, gx + 0.5, cy + 0.5, colW - 1, boxH - 1, 7.5);
          ctx.clip();
          ctx.fillStyle = grp.headerBg;
          ctx.fillRect(gx, cy, colW, 24);
          ctx.restore();

          ctx.font = font(10, 700);
          ctx.fillStyle = grp.headerText;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(grp.title.toUpperCase(), gx + 10, cy + 12);

          if (grp.list.length === 0) {
            ctx.font = font(10.5, 500);
            ctx.fillStyle = '#a8a29e';
            ctx.fillText('None available', gx + 10, cy + 35);
          } else {
            grp.list.forEach((entry, rIdx) => {
              const ry = cy + 24 + rIdx * 22 + 11;
              ctx.font = font(10.5, 600);
              ctx.fillStyle = '#a8a29e';
              ctx.textAlign = 'left';
              ctx.fillText(entry.player.rank || '—', gx + 10, ry);

              ctx.font = font(11, 500);
              ctx.fillStyle = '#1c1917';
              ctx.fillText(
                truncateText(ctx, entry.player.name, colW - 50),
                gx + 40,
                ry
              );
            });
          }
        }
      });

      cy += boxH;
    }
  }

  if (hasFooterNotes) {
    cy += 10;
    if (draw) {
      ctx.strokeStyle = '#f5f5f4';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(innerX, cy);
      ctx.lineTo(innerX + innerW, cy);
      ctx.stroke();
    }
    cy += 10;

    const drawLabeledWrapped = (
      label: string,
      labelColor: string,
      wrappedLines: string[],
      extraGap: number
    ) => {
      if (wrappedLines.length === 0) return;
      ctx.font = font(10.5, 700);
      const labelW = Math.ceil(ctx.measureText(label).width) + 6;
      if (draw) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = labelColor;
        ctx.fillText(label, innerX, cy);
        ctx.font = font(10.5, 400);
        ctx.fillStyle = '#44403c';
        wrappedLines.forEach((line, idx) => {
          ctx.fillText(line, innerX + labelW, cy + idx * 15);
        });
      }
      cy += wrappedLines.length * 15 + extraGap;
    };

    drawLabeledWrapped('Subs / Available:', '#065f46', subsLines, 4);
    drawLabeledWrapped('Questionable (?):', '#92400e', questionableLines, 4);
    drawLabeledWrapped('Unavailable (X):', '#b91c1c', unavailableLines, 2);
  }

  return cardH;
}

function renderBallsLeftSectionCard(
  ctx: CanvasRenderingContext2D,
  section: MatchDayBallSection,
  x: number,
  top: number,
  w: number,
  targetPerPlayer: number,
  isMultiWeek: boolean,
  draw: boolean
): number {
  const headerH = 26;
  const rowH = 28;
  const cardH = headerH + Math.max(1, section.rows.length) * rowH;

  if (draw) {
    drawRoundedRect(ctx, x, top, w, cardH, 10, {
      fill: '#ffffff',
      stroke: '#e7e5e4',
      lineWidth: 1,
    });
    ctx.save();
    traceRoundedRect(ctx, x + 0.5, top + 0.5, w - 1, cardH - 1, 9.5);
    ctx.clip();

    const secColors = getSectionColors(section.group);
    ctx.fillStyle = secColors.bg;
    ctx.fillRect(x, top, w, headerH);
    ctx.font = font(9.5, 700);
    ctx.fillStyle = secColors.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(section.label.toUpperCase(), x + 12, top + headerH / 2);

    ctx.textAlign = 'right';
    ctx.fillText('BALLS LEFT', x + w - 12, top + headerH / 2);

    ctx.strokeStyle = '#e7e5e4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, top + headerH);
    ctx.lineTo(x + w, top + headerH);
    ctx.stroke();

    let ryTop = top + headerH;
    section.rows.forEach((row, idx) => {
      const midY = ryTop + rowH / 2;

      ctx.font = font(9.5, 600);
      ctx.fillStyle = '#a8a29e';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.rank || '—', x + 12, midY);

      const useText =
        row.useBallsDates.length > 0
          ? isMultiWeek
            ? `Use (${row.useBallsDates.join(', ')})`
            : 'Use'
          : '';
      const useW = useText
        ? measurePillWidth(ctx, useText, { fontSpec: font(8.5, 700), padX: 5 })
        : 0;

      const countReservedW = 46;
      const nameX = x + 42;
      const maxNameW = Math.max(
        60,
        w - 42 - countReservedW - (useText ? useW + 8 : 0) - 10
      );
      ctx.font = font(11.5, 500);
      ctx.fillStyle = '#1c1917';
      const clippedName = truncateText(ctx, row.name, maxNameW);
      ctx.fillText(clippedName, nameX, midY);
      const actualNameW = Math.ceil(ctx.measureText(clippedName).width);

      if (useText) {
        drawPill(ctx, nameX + actualNameW + 7, midY - 7.5, useText, {
          bg: '#ecfccb',
          borderColor: '#a3e635',
          textColor: '#365314',
          fontSpec: font(8.5, 700),
          padX: 5,
          height: 15,
          radius: 4,
          draw: true,
        });
      }

      ctx.font = font(12.5, 800);
      ctx.fillStyle = getCountTextColor(row.onHand, targetPerPlayer);
      ctx.textAlign = 'right';
      ctx.fillText(String(row.onHand), x + w - 12, midY);

      if (idx < section.rows.length - 1) {
        ctx.strokeStyle = '#f5f5f4';
        ctx.beginPath();
        ctx.moveTo(x, ryTop + rowH);
        ctx.lineTo(x + w, ryTop + rowH);
        ctx.stroke();
      }
      ryTop += rowH;
    });

    ctx.restore();
  }

  return cardH;
}

function renderLayout(
  ctx: CanvasRenderingContext2D,
  data: MatchDayExportData,
  draw: boolean,
  canvasLogicalHeight: number
): number {
  if (draw) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, canvasLogicalHeight);
  }

  let y = OUTER_PAD;
  const { balls } = data;
  const limitLabel = formatRating(data.maxCombinedRating);
  const isMultiWeek = data.matches.length > 1;

  // 1. Header
  const rightMetaText = `Generated ${data.generatedDateLabel}`;
  ctx.font = font(10, 500);
  const rightMetaW = Math.ceil(ctx.measureText(rightMetaText).width);

  ctx.font = font(19, 800);
  const titleLines = wrapTextLines(ctx, data.title, CONTENT_WIDTH - rightMetaW - 20);
  const titleBlockH = Math.max(1, titleLines.length) * 23;

  if (draw) {
    ctx.fillStyle = '#1c1917';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = font(19, 800);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, OUTER_PAD, y + idx * 23);
    });

    ctx.fillStyle = '#78716c';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.font = font(10, 500);
    ctx.fillText(rightMetaText, OUTER_PAD + CONTENT_WIDTH, y + 4);
  }

  y += titleBlockH;

  if (data.captainName) {
    if (draw) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = font(11, 500);
      ctx.fillStyle = '#57534e';
      const prefix = 'Captain: ';
      ctx.fillText(prefix, OUTER_PAD, y + 2);
      const prefixW = ctx.measureText(prefix).width;
      ctx.font = font(11, 700);
      ctx.fillStyle = '#1c1917';
      ctx.fillText(data.captainName, OUTER_PAD + prefixW, y + 2);
    }
    y += 18;
  }

  y += 10;
  if (draw) {
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(OUTER_PAD, y);
    ctx.lineTo(OUTER_PAD + CONTENT_WIDTH, y);
    ctx.stroke();
  }
  y += 16;

  // 2. Match & Lineup Cards (chronological)
  data.matches.forEach((matchData, idx) => {
    const cardH = renderMatchCard(ctx, matchData, y, limitLabel, draw);
    y += cardH + (idx < data.matches.length - 1 ? 14 : 22);
  });

  // 3. Simplified Team Balls Left Section
  if (draw) {
    ctx.font = font(12, 800);
    ctx.fillStyle = '#1c1917';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('TEAM BALLS LEFT', OUTER_PAD, y);

    if (balls.hasBallsData) {
      ctx.font = font(11, 700);
      ctx.fillStyle = '#44403c';
      ctx.textAlign = 'right';
      ctx.fillText(`Total: ${balls.totalOnHand} left`, OUTER_PAD + CONTENT_WIDTH, y + 1);
    }
  }
  y += 22;

  if (!balls.hasBallsData) {
    const emptyH = 44;
    if (draw) {
      drawRoundedRect(ctx, OUTER_PAD, y, CONTENT_WIDTH, emptyH, 10, {
        fill: '#fafaf9',
        stroke: '#e7e5e4',
        lineWidth: 1,
      });
      ctx.font = font(12, 500);
      ctx.fillStyle = '#57534e';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        balls.hasBallsSheet
          ? 'No ball counts recorded yet.'
          : 'Balls tab is not synced yet.',
        OUTER_PAD + 16,
        y + emptyH / 2
      );
    }
    return y + emptyH + OUTER_PAD;
  }

  if (balls.sections.length >= 2) {
    const colGap = 12;
    const colW = Math.floor((CONTENT_WIDTH - colGap) / 2);
    const leftH = renderBallsLeftSectionCard(
      ctx,
      balls.sections[0],
      OUTER_PAD,
      y,
      colW,
      balls.targetPerPlayer,
      isMultiWeek,
      draw
    );
    const rightH = renderBallsLeftSectionCard(
      ctx,
      balls.sections[1],
      OUTER_PAD + colW + colGap,
      y,
      CONTENT_WIDTH - colW - colGap,
      balls.targetPerPlayer,
      isMultiWeek,
      draw
    );
    y += Math.max(leftH, rightH);

    for (let i = 2; i < balls.sections.length; i++) {
      y += 12;
      y += renderBallsLeftSectionCard(
        ctx,
        balls.sections[i],
        OUTER_PAD,
        y,
        CONTENT_WIDTH,
        balls.targetPerPlayer,
        isMultiWeek,
        draw
      );
    }
  } else {
    y += renderBallsLeftSectionCard(
      ctx,
      balls.sections[0],
      OUTER_PAD,
      y,
      CONTENT_WIDTH,
      balls.targetPerPlayer,
      isMultiWeek,
      draw
    );
  }

  return y + OUTER_PAD;
}

export function renderMatchDayCanvas(data: MatchDayExportData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available.');
  }

  const logicalHeight = renderLayout(ctx, data, false, 0);
  canvas.width = LOGICAL_WIDTH * SCALE;
  canvas.height = Math.ceil(logicalHeight * SCALE);

  ctx.save();
  ctx.scale(SCALE, SCALE);
  renderLayout(ctx, data, true, logicalHeight);
  ctx.restore();

  return canvas;
}

function triggerAnchorDownload(href: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export async function downloadMatchDayPng(
  schedule: ParsedSchedule,
  matchOrMatches: MatchColumn | MatchColumn[],
  generatedDateLabel?: string
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors and fall back to system fonts
    }
  }

  const data = buildMatchDayExportData(schedule, matchOrMatches, generatedDateLabel);
  const canvas = renderMatchDayCanvas(data);
  const filename = buildMatchDayFilename(schedule, matchOrMatches);

  const blob = await new Promise<Blob | null>((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob(resolve, 'image/png');
    } else {
      resolve(null);
    }
  });

  if (blob) {
    const objectUrl = URL.createObjectURL(blob);
    triggerAnchorDownload(objectUrl, filename);
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1000);
    return filename;
  }

  const dataUrl = canvas.toDataURL('image/png');
  triggerAnchorDownload(dataUrl, filename);
  return filename;
}
