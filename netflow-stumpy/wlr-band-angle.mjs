import {SpectrumPrimitive} from './spectrum-primitive.mjs?v=20261104-oi-smooth1';

export const WLR_ANGLE_MODE = 'angle3';
const LOOKBACK_MS = 48 * 60 * 60 * 1000;
const MAX_GROUP_BARS = 24;
const MAX_GROUP_SEGMENTS = 3;
const MIN_SEGMENT_BARS = 3;
const CONFIRMATION_BARS = 2;
export const RENKO_BRICK_ATR = Object.freeze({min:.10, max:3, step:.05, default:.50});
const AUTO_LOOKBACK = 12;
const AUTO_MIN = .35;
const AUTO_MAX = .85;
const FLAT_BARS = 5;
const finite = Number.isFinite;

function isBand(row) {
  return finite(row?.t) && finite(row.upper) && finite(row.lower) && row.upper >= row.lower;
}

function midpoint(row) {
  return (row.upper + row.lower) / 2;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function normalizeRenkoBrickAtr(value) {
  const {min, max, step, default: defaultValue} = RENKO_BRICK_ATR;
  if (value == null || String(value).trim() === '') return defaultValue;
  const parsed = Number(value);
  if (!finite(parsed)) return defaultValue;
  const bounded = Math.min(max, Math.max(min, parsed));
  return Number((Math.round(bounded / step) * step).toFixed(2));
}

function autoBrickAtr(points, index) {
  if (index < AUTO_LOOKBACK) return RENKO_BRICK_ATR.default;
  const first = index - AUTO_LOOKBACK;
  let travelled = 0;
  for (let i = first + 1; i <= index; i++) {
    travelled += Math.abs(midpoint(points[i]) - midpoint(points[i - 1]));
  }
  if (travelled < 1e-9) return RENKO_BRICK_ATR.default;
  const efficiency = Math.min(1, Math.abs(midpoint(points[index]) - midpoint(points[first])) / travelled);
  return normalizeRenkoBrickAtr(AUTO_MAX - (AUTO_MAX - AUTO_MIN) * efficiency);
}

function brickSize(row, atrByTime, multiplier) {
  const atr = atrByTime.get(row.t);
  const scale = finite(atr) && atr > 0 ? atr : (row.upper - row.lower) / 2;
  return Math.max(scale * multiplier, 1e-9);
}

// Only closed WLR midpoints advance the anchor or set the next brick size.
function renkoDirections(points, closed, atrByTime, brickMode, manualAtr) {
  const multiplierAt = index => brickMode === 'auto' ? autoBrickAtr(points, index) : manualAtr;
  let anchor = midpoint(points[0]);
  let multiplier = multiplierAt(0), size = brickSize(points[0], atrByTime, multiplier);
  let previousBrickDirection = 0, latestBrick = 0;
  const directions = [0];
  for (let i = 1; i < closed; i++) {
    const row = points[i];
    const change = midpoint(row) - anchor;
    const sign = Math.sign(change);
    const bricks = Math.floor(Math.abs(change) / size + 1e-9);
    const reversal = previousBrickDirection !== 0 && sign !== previousBrickDirection;
    if (bricks >= (reversal ? 2 : 1)) {
      anchor += sign * bricks * size;
      previousBrickDirection = sign;
      latestBrick = i;
      multiplier = multiplierAt(i);
      size = brickSize(row, atrByTime, multiplier);
    }
    directions.push(i - latestBrick >= FLAT_BARS ? 0 : previousBrickDirection);
  }
  return {directions, multiplier};
}

function classifySegments(points, directions, closed, last, step) {
  const confirmed = [];
  let start = 0, direction = null, pending = null, directionSince = null;
  for (let i = MIN_SEGMENT_BARS; i < closed; i++) {
    const next = directions[i];
    if (next === direction) {
      pending = null;
      continue;
    }
    if (pending?.direction !== next) pending = {direction: next, first: i};
    if (i - pending.first + 1 < CONFIRMATION_BARS) continue;
    if (direction === null) {
      direction = next;
      directionSince = points[i].t + step;
      pending = null;
      continue;
    }

    const pivot = Math.max(start + MIN_SEGMENT_BARS, pending.first - 1);
    if (pivot >= i) continue;
    const confirmedAt = points[i].t + step;
    confirmed.push({start, end: pivot, direction, confirmedAt});
    start = pivot;
    direction = next;
    directionSince = confirmedAt;
    pending = null;
  }
  return {confirmed, tail: {start, end: last, direction: direction ?? directions.at(-1) ?? 0,
    confirmedAt: null}, directionSince};
}

// Each group gets its own screen offset and width, limiting how far exact
// 45-degree lines can drift away from the underlying WLR on a wide zoom.
function groupForDisplay(points, segments, closed, minimumIndex, directionSince, step) {
  const groups = [];
  let group = [];
  function emit() {
    if (!group.length) return;
    const first = group[0].start;
    const last = group.at(-1).end;
    groups.push({
      points: points.slice(first, last + 1),
      closed: Math.min(closed, last + 1) - first,
      segments: group.map(segment => ({...segment, start: segment.start - first, end: segment.end - first}))
    });
    group = [];
  }
  for (const segment of segments) {
    let start = Math.max(segment.start, minimumIndex);
    while (start < segment.end) {
      const groupStart = group[0]?.start ?? start;
      const end = Math.min(segment.end, groupStart + MAX_GROUP_BARS);
      const confirmedAt = segment.confirmedAt ??
        (directionSince !== null && end < closed && end < segment.end
          ? Math.max(directionSince, points[end].t + step) : null);
      group.push({start, end, direction: segment.direction, confirmedAt});
      if (group.length >= MAX_GROUP_SEGMENTS || end - groupStart >= MAX_GROUP_BARS) emit();
      start = end;
    }
  }
  emit();
  return groups;
}

export function angleBandSegments(bands, {step, now, atrByTime = new Map(), brickMode = 'manual', brickAtr = RENKO_BRICK_ATR.default}) {
  if (!finite(step) || step <= 0 || !finite(now)) return [];
  const latest = bands.findLast(row => finite(row?.t) && row.t <= now);
  if (!latest) return [];
  const endTime = Math.min(now, latest.t + step);
  const cutoff = endTime - LOOKBACK_MS;
  const groups = [];
  const manualAtr = normalizeRenkoBrickAtr(brickAtr);
  let points = [];
  function emitRun() {
    if (!points.length) return;
    const run = points;
    points = [];
    const windowStart = run.findIndex(row => row.t >= cutoff);
    if (windowStart < 0) return;
    const firstOpen = run.findIndex(row => row.t + step > now);
    const closed = firstOpen < 0 ? run.length : firstOpen;
    if (closed < MIN_SEGMENT_BARS + 1) return;
    const last = Math.min(closed, run.length - 1);
    const {directions, multiplier} = renkoDirections(run, closed, atrByTime, brickMode, manualAtr);
    const {confirmed, tail, directionSince} = classifySegments(run, directions, closed, last, step);
    if (run[last].t < latest.t && last < closed && directionSince !== null) {
      tail.confirmedAt = Math.max(directionSince, run[last].t + step);
    }
    const display = groupForDisplay(run, [...confirmed, tail], closed, windowStart, directionSince, step);
    if (display.length && run[last].t === latest.t) display.at(-1).brickAtr = multiplier;
    groups.push(...display);
  }

  for (const row of bands) {
    if (finite(row?.t) && row.t > now) break;
    if (!isBand(row) || (points.length && row.t - points.at(-1).t !== step)) emitRun();
    if (isBand(row)) points.push(row);
  }
  emitRun();
  return groups;
}

export function projectAngleBands(model, timeToX, priceToY) {
  if (!model) return null;
  const xs = model.points.map(row => timeToX(row.t / 1000));
  if (xs.some((x, i) => !finite(x) || (i > 0 && x <= xs[i - 1]))) return null;

  let relativeY = 0;
  const offsets = [], halfWidths = [];
  const segments = model.segments.map(segment => {
    const x1 = xs[segment.start], x2 = xs[segment.end];
    const y1 = relativeY;
    const y2 = (relativeY -= segment.direction * (x2 - x1));
    for (let i = segment.start; i <= segment.end && i < model.closed; i++) {
      if (i !== 0 && i === segment.start) continue;
      const row = model.points[i];
      const mid = priceToY(midpoint(row)), upper = priceToY(row.upper), lower = priceToY(row.lower);
      if (!finite(mid) || !finite(upper) || !finite(lower)) continue;
      offsets.push(mid - (y1 - segment.direction * (xs[i] - x1)));
      halfWidths.push(Math.abs(lower - upper) / 2);
    }
    return {...segment, x1, y1, x2, y2};
  });
  if (!offsets.length) return null;
  const offset = median(offsets);
  return {
    halfWidth: median(halfWidths),
    segments: segments.map(segment => ({...segment, y1: segment.y1 + offset, y2: segment.y2 + offset}))
  };
}

export function mountWlrAngleBands({chart, price}) {
  let groups = [], bandColor = null;
  const primitive = new SpectrumPrimitive(({context, mediaSize}) => {
    if (!groups.length) return;
    const scale = chart.timeScale();
    const timeToX = time => scale.timeToCoordinate(time);
    const priceToY = value => price.priceToCoordinate(value);

    context.beginPath();
    context.rect(0, 0, mediaSize.width, mediaSize.height);
    context.clip();
    context.lineWidth = 2;
    context.lineCap = 'round';
    for (const model of groups) {
      const left = timeToX(model.points[0].t / 1000), right = timeToX(model.points.at(-1).t / 1000);
      if (!finite(left) || !finite(right) || left > mediaSize.width || right < 0) continue;
      const plot = projectAngleBands(model, timeToX, priceToY);
      if (!plot) continue;
      for (const segment of plot.segments) {
        context.setLineDash(segment.confirmedAt === null ? [5, 4] : []);
        const row = model.points[Math.min(segment.end, model.closed - 1)];
        for (const [field, sign] of [['upper', -1], ['lower', 1]]) {
          const shift = plot.halfWidth * sign;
          context.strokeStyle = bandColor(field, row);
          context.beginPath();
          context.moveTo(segment.x1, segment.y1 + shift);
          context.lineTo(segment.x2, segment.y2 + shift);
          context.stroke();
        }
      }
    }
  });
  price.attachPrimitive(primitive);
  return {
    update(next, color) {
      if (!next.length && !groups.length) return;
      groups = next;
      bandColor = color;
      primitive.redraw();
    }
  };
}
