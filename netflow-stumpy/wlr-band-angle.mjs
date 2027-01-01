import {SpectrumPrimitive} from './spectrum-primitive.mjs?v=20261104-oi-smooth1';

export const WLR_ANGLE_MODE = 'angle3';
export const WLR_RENKO_DAYS = 14;
const LOOKBACK_MS = WLR_RENKO_DAYS * 24 * 60 * 60 * 1000;
const DAY_MS = 86400000;
const WEEK_MS = 7 * DAY_MS;
const MONDAY = Date.UTC(1970, 0, 5);

function weekStart(time) {
  return MONDAY + Math.floor((time - MONDAY) / WEEK_MS) * WEEK_MS;
}

// Include the WLR's 50 preceding closes and the ATR warm-up before the first anchor.
export function renkoHistoryStart(now, days, step) {
  const first = Math.floor(now / step) * step - Math.min(days, WLR_RENKO_DAYS) * DAY_MS;
  return weekStart(first) - 50 * step;
}

const MAX_GROUP_SEGMENTS = 3;
const STANDARD_GROUPING = {maxBars:24, minSegmentBars:3, confirmationBars:2, flatBars:5};
const STABLE_SPY_GROUPING = {maxBars:48, minSegmentBars:5, confirmationBars:3, flatBars:8};
export const RENKO_BRICK_ATR = Object.freeze({min:.10, max:3, step:.05, default:.50});
const AUTO_LOOKBACK = 12;
const AUTO_MIN = .35;
const AUTO_MAX = .85;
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
function renkoDirections(points, closed, atrByTime, brickMode, manualAtr, flatBars, smoothSize) {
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
      const targetAtr = multiplierAt(i);
      const targetSize = brickSize(row, atrByTime, targetAtr);
      size = smoothSize ? (size + targetSize) / 2 : targetSize;
      multiplier = targetAtr * (size / targetSize);
    }
    directions.push(i - latestBrick >= flatBars ? 0 : previousBrickDirection);
  }
  return {directions, multiplier};
}

function classifySegments(points, directions, closed, last, step, {minSegmentBars, confirmationBars}) {
  const confirmed = [];
  let start = 0, direction = null, pending = null, directionSince = null;
  for (let i = minSegmentBars; i < closed; i++) {
    const next = directions[i];
    if (next === direction) {
      pending = null;
      continue;
    }
    if (pending?.direction !== next) pending = {direction: next, first: i};
    if (i - pending.first + 1 < confirmationBars) continue;
    if (direction === null) {
      direction = next;
      directionSince = points[i].t + step;
      pending = null;
      continue;
    }

    const pivot = Math.max(start + minSegmentBars, pending.first - 1);
    if (pivot >= i) continue;
    const confirmedAt = points[i].t + step;
    confirmed.push({start, end: pivot, direction, confirmedAt, directionSince});
    start = pivot;
    direction = next;
    directionSince = confirmedAt;
    pending = null;
  }
  return {confirmed, tail: {start, end: last, direction: direction ?? directions.at(-1) ?? 0,
    confirmedAt: null, directionSince}};
}

// Limit each candle envelope to a short Renko group.
function groupForDisplay(points, segments, {closed, minimumIndex, step, candlesByTime, grouping, stable}) {
  const {maxBars, confirmationBars} = grouping;
  const groups = [];
  let group = [];
  function emit() {
    if (!group.length) return;
    const first = group[0].start;
    // Both rails share one fit. Even a flat leg can move until the last leg is final.
    const {end: last, confirmedAt} = group.at(-1);
    if (last > minimumIndex) {
      const model = {
        points: points.slice(first, last + 1),
        closed: Math.min(closed, last + 1) - first,
        visibleStart: Math.max(0, minimumIndex - first),
        segments: group.map(segment => ({...segment, confirmedAt, start: segment.start - first, end: segment.end - first}))
      };
      const fit = stable ? fitStableAngleGroup : fitAngleGroup;
      // Retain the closed-candle wicks so the visual rails can be refitted
      // in screen pixels without re-running the Renko classifier on zoom.
      const wickSamples = model.points.slice(0, model.closed).map((row,index) => {
        const candle = candlesByTime.get(row.t);
        return {index, high: candle?.h, low: candle?.l};
      });
      groups.push({...model, wickSamples, stable, geometry: fit(model, candlesByTime)});
    }
    group = [];
  }
  for (const segment of segments) {
    // Assign whole groups before clipping their first visible segment.
    let start = segment.start;
    while (start < segment.end) {
      const groupStart = group[0]?.start ?? start;
      const end = Math.min(segment.end, groupStart + maxBars);
      let confirmedAt = segment.confirmedAt;
      // A turn waiting for confirmation may still put its pivot BEFORE the cut.
      // Once even the earliest future pivot is >= end, this prefix is immutable.
      if (end - groupStart === maxBars && segment.directionSince !== null && end + confirmationBars <= closed) {
        const safeAt = Math.max(segment.directionSince, points[end].t + confirmationBars * step);
        confirmedAt = Math.min(confirmedAt ?? Infinity, safeAt);
      }
      group.push({start, end, direction: segment.direction, confirmedAt});
      if (group.length >= MAX_GROUP_SEGMENTS || end - groupStart >= maxBars) emit();
      start = end;
    }
  }
  emit();
  return groups;
}

export function angleBandSegments(bands, {step, now, candles = [], atrByTime = new Map(), brickMode = 'manual', brickAtr = RENKO_BRICK_ATR.default, stableSpy = false, visibleFrom = -Infinity}) {
  if (!finite(step) || step <= 0 || !finite(now)) return [];
  const stable = stableSpy && brickMode === 'auto';
  const grouping = stable ? STABLE_SPY_GROUPING : STANDARD_GROUPING;
  const latest = bands.findLast(row => finite(row?.t) && row.t <= now);
  if (!latest) return [];
  const endTime = Math.min(Math.floor(now / step) * step, latest.t + step);
  const cutoff = Math.max(visibleFrom, endTime - LOOKBACK_MS);
  const candlesByTime = new Map();
  const candleCutoff = cutoff - grouping.maxBars * step;
  for (const candle of candles) {
    if (candle.t >= candleCutoff && candle.t + step <= now) candlesByTime.set(candle.t, candle);
  }
  const groups = [];
  const manualAtr = normalizeRenkoBrickAtr(brickAtr);
  let points = [];
  function emitRun(weekBoundary = false) {
    if (!points.length) return;
    const run = points;
    points = [];
    const windowStart = run.findIndex(row => row.t >= cutoff);
    if (windowStart < 0) return;
    const firstOpen = run.findIndex(row => row.t + step > now);
    const closed = weekBoundary ? run.length - 1 : firstOpen < 0 ? run.length : firstOpen;
    if (closed < grouping.minSegmentBars + 1) return;
    const last = Math.min(closed, run.length - 1);
    const {directions, multiplier} = renkoDirections(run, closed, atrByTime, brickMode, manualAtr, grouping.flatBars, stable);
    const {confirmed, tail} = classifySegments(run, directions, closed, last, step, grouping);
    if (weekBoundary) {
      tail.confirmedAt = run[last].t;
    } else if (run[last].t < latest.t && last < closed && tail.directionSince !== null) {
      tail.confirmedAt = Math.max(tail.directionSince, run[last].t + step);
    }
    const display = groupForDisplay(run, [...confirmed, tail], {
      closed, minimumIndex: windowStart, step, candlesByTime, grouping, stable
    });
    if (display.length && run[last].t === latest.t) display.at(-1).brickAtr = multiplier;
    groups.push(...display);
  }

  for (const row of bands) {
    if (finite(row?.t) && row.t > now) break;
    const previous = points.at(-1);
    if (!isBand(row) || (previous && row.t - previous.t !== step)) emitRun();
    else if (previous && weekStart(previous.t) !== weekStart(row.t)) {
      // End the previous rail at the boundary without fitting the new week's candle.
      points.push(row);
      emitRun(true);
    }
    if (isBand(row)) points.push(row);
  }
  emitRun();
  return groups;
}

function wlrSlope({points, closed, segments}) {
  const rates = [];
  for (const segment of segments) {
    const end = Math.min(segment.end, closed - 1);
    if (!segment.direction || end <= segment.start) continue;
    const rate = segment.direction * (midpoint(points[end]) - midpoint(points[segment.start])) / (end - segment.start);
    if (rate > 0) rates.push(rate);
  }
  return rates.length ? median(rates) : null;
}

// Fit the original rails to the full range of candle wicks.
function fitAngleGroup(model, candlesByTime) {
  const {points, closed, segments} = model;
  const pricePerBar = wlrSlope(model) ??
    median(points.slice(0, closed).map(row => (row.upper - row.lower) / 2)) / STANDARD_GROUPING.maxBars;
  let relativePrice = midpoint(points[0]);
  let resistanceOffset = -Infinity, supportOffset = Infinity;
  const relativeSegments = [];
  for (const segment of segments) {
    const from = relativePrice;
    const slope = segment.direction * pricePerBar;
    relativePrice += slope * (segment.end - segment.start);
    for (let index = segment.start; index <= segment.end && index < closed; index++) {
      const candle = candlesByTime.get(points[index].t);
      if (!finite(candle?.h) || !finite(candle?.l) || candle.h < candle.l) return null;
      const baseline = from + slope * (index - segment.start);
      resistanceOffset = Math.max(resistanceOffset, candle.h - baseline);
      supportOffset = Math.min(supportOffset, candle.l - baseline);
    }
    relativeSegments.push({...segment, from, to: relativePrice});
  }
  return {
    segments: relativeSegments.map(({from, to, ...segment}) => ({
      ...segment,
      resistanceFrom: from + resistanceOffset,
      resistanceTo: to + resistanceOffset,
      supportFrom: from + supportOffset,
      supportTo: to + supportOffset
    }))
  };
}

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const rank = (sorted.length - 1) * p;
  const base = Math.floor(rank);
  return sorted[base] + (sorted[Math.ceil(rank)] - sorted[base]) * (rank - base);
}

// Keep Renko turns, estimate their slope from candle bodies, then fit the wick percentiles.
function fitStableAngleGroup(model, candlesByTime) {
  const {points, closed, segments} = model;
  const samples = [];
  let position = 0;
  const relativeSegments = [];
  for (const segment of segments) {
    const from = position;
    position += segment.direction * (segment.end - segment.start);
    for (let index = segment.start; index <= segment.end && index < closed; index++) {
      if (index > 0 && index === segment.start) continue;
      const candle = candlesByTime.get(points[index].t);
      if (!candle || ![candle.o, candle.c, candle.h, candle.l].every(finite) || candle.h < candle.l) return null;
      samples.push({
        position: from + segment.direction * (index - segment.start),
        bodyCenter: (candle.o + candle.c) / 2,
        high: candle.h,
        low: candle.l
      });
    }
    relativeSegments.push({...segment, from, to: position});
  }
  if (!samples.length) return null;

  const slopes = [];
  for (let first = 0; first < samples.length; first++) {
    for (let last = first + 1; last < samples.length; last++) {
      const a = samples[first], b = samples[last], distance = b.position - a.position;
      if (Math.abs(distance) >= 4) slopes.push((b.bodyCenter - a.bodyCenter) / distance);
    }
  }
  const slope = slopes.length ? Math.max(0, median(slopes)) : wlrSlope(model) ?? 0;
  const tail = samples.length >= 20 ? .05 : 0;
  const resistance = percentile(samples.map(row => row.high - row.position * slope), 1 - tail);
  const support = percentile(samples.map(row => row.low - row.position * slope), tail);
  return {
    segments: relativeSegments.map(({from, to, ...segment}) => ({
      ...segment,
      resistanceFrom: from * slope + resistance,
      resistanceTo: to * slope + resistance,
      supportFrom: from * slope + support,
      supportTo: to * slope + support
    }))
  };
}

// Lock DISPLAY angles, not price/time slopes. The chart's media space is
// measured in CSS pixels, so +/-45 degrees means |dy| = |dx| on each leg.
// Refit the same closed-wick envelope on every native pane paint.
export function projectAngleBands(model, timeToX, priceToY) {
  if (!model?.geometry || !model.points?.length) return [];
  const visibleStart = model.visibleStart ?? 0;
  const x = model.points.map(row => timeToX(row.t / 1000));
  // Pre-display WLR warmup can precede the chart's first time point.
  // Groups contain contiguous bars, so extend their actual bar spacing.
  const first = x.findIndex(finite), last = x.findLastIndex(finite);
  if (first < 0 || last <= first) return [];
  const spacing = (x[last] - x[first]) / (last - first);
  if (!(spacing > 0)) return [];
  for (let i = 0; i < x.length; i++) if (!finite(x[i])) x[i] = x[first] + (i - first) * spacing;

  const relative = new Array(x.length);
  let y = 0;
  const legs = [];
  for (const segment of model.geometry.segments) {
    const {start,end,direction} = segment;
    if (!(x[end] > x[start]) || ![-1,0,1].includes(direction)) return [];
    const y1 = y;
    for (let i = start; i <= end; i++) relative[i] = y1 - direction * (x[i] - x[start]);
    y = relative[end];
    legs.push({...segment, y1, y2:y});
  }
  const upperResiduals = [], lowerResiduals = [];
  for (const sample of model.wickSamples ?? []) {
    const baseline = relative[sample.index];
    const high = priceToY(sample.high), low = priceToY(sample.low);
    if (![baseline,high,low].every(finite)) continue;
    upperResiduals.push(Math.min(high,low) - baseline);
    lowerResiduals.push(Math.max(high,low) - baseline);
  }
  // Compatibility for geometry-only callers: anchor to the old fitted rails.
  if (!upperResiduals.length) {
    for (const leg of legs) {
      for (const [index,up,down] of [[leg.start,leg.resistanceFrom,leg.supportFrom],[leg.end,leg.resistanceTo,leg.supportTo]]) {
        const a = priceToY(up), b = priceToY(down);
        if (![a,b,relative[index]].every(finite)) continue;
        upperResiduals.push(Math.min(a,b) - relative[index]);
        lowerResiduals.push(Math.max(a,b) - relative[index]);
      }
    }
  }
  if (!upperResiduals.length) return [];
  // Match the existing regular full-wick fit and SPY M15 robust percentile fit.
  const tail = model.stable && upperResiduals.length >= 20 ? .05 : 0;
  const upperOffset = tail ? percentile(upperResiduals, tail) : Math.min(...upperResiduals);
  const lowerOffset = tail ? percentile(lowerResiduals, 1 - tail) : Math.max(...lowerResiduals);
  if (![upperOffset,lowerOffset].every(finite)) return [];
  return legs.flatMap(segment => {
    const start = Math.max(segment.start, visibleStart);
    if (start >= segment.end) return [];
    const x1 = x[start], x2 = x[segment.end];
    const y1 = relative[start], y2 = relative[segment.end];
    return [{...segment,x1,x2,upper:{y1:y1+upperOffset,y2:y2+upperOffset},
      lower:{y1:y1+lowerOffset,y2:y2+lowerOffset}}];
  });
}


// Fixed-price projection: interpolate the original, fitted prices. No pixel
// refit, so autoscale, zoom and pan cannot change a historical rail's price.
export function projectPriceBands(model,timeToX,priceToY) {
  if (!model?.geometry||!model.points?.length) return [];
  const x=model.points.map(row=>timeToX(row.t/1000));
  const first=x.findIndex(finite),last=x.findLastIndex(finite);
  if (first<0||last<=first) return [];
  const spacing=(x[last]-x[first])/(last-first);
  if (!(spacing>0)) return [];
  for(let i=0;i<x.length;i++) if(!finite(x[i]))x[i]=x[first]+(i-first)*spacing;
  return model.geometry.segments.flatMap(s=>{
    const start=Math.max(s.start,model.visibleStart??0),end=s.end;
    if(start>=end)return [];
    const f=(start-s.start)/(end-s.start);
    const u1=priceToY(s.resistanceFrom+(s.resistanceTo-s.resistanceFrom)*f),u2=priceToY(s.resistanceTo);
    const l1=priceToY(s.supportFrom+(s.supportTo-s.supportFrom)*f),l2=priceToY(s.supportTo);
    if(![u1,u2,l1,l2,x[start],x[end]].every(finite))return [];
    return [{...s,start,x1:x[start],x2:x[end],upper:{y1:u1,y2:u2},lower:{y1:l1,y2:l2}}];
  });
}

export function mountWlrAngleBands({chart, price, host}) {
  let groups = [], bandColor = null, lockPrice = false;
  const primitive = new SpectrumPrimitive(({context, mediaSize}) => {
    const dataset = host?.dataset;
    if (dataset) {
      dataset.wlrAngleRenderMode = lockPrice ? 'fixed-price' : 'screen-45';
      dataset.wlrAngleMeasuredLegs = '0';
      dataset.wlrAngleMaxError = '';
    }
    if (!groups.length) return;
    let measured = 0, maxError = 0;
    const scale = chart.timeScale();
    const timeToX = time => scale.timeToCoordinate(time);
    const priceToY = value => price.priceToCoordinate(value);

    context.beginPath();
    context.rect(0, 0, mediaSize.width, mediaSize.height);
    context.clip();
    context.lineWidth = 2;
    context.lineCap = 'round';
    for (const model of groups) {
      const left = timeToX(model.points[model.visibleStart ?? 0].t / 1000), right = timeToX(model.points.at(-1).t / 1000);
      if (!finite(left) || !finite(right) || left > mediaSize.width || right < 0) continue;
      for (const segment of (lockPrice ? projectPriceBands : projectAngleBands)(model, timeToX, priceToY)) {
        context.setLineDash(segment.confirmedAt === null ? [5, 4] : []);
        const row = model.points[Math.min(segment.end, model.closed - 1)];
        for (const field of ['upper', 'lower']) {
          const {y1, y2} = segment[field];
          context.strokeStyle = bandColor(field, row);
          context.beginPath();
          context.moveTo(segment.x1, y1);
          context.lineTo(segment.x2, y2);
          context.stroke();
          if (segment.x2 > segment.x1 && segment.x2 >= 0 && segment.x1 <= mediaSize.width &&
              Math.max(y1,y2) >= 0 && Math.min(y1,y2) <= mediaSize.height) {
            const actual = Math.atan2(y1-y2,segment.x2-segment.x1)*180/Math.PI;
            maxError = Math.max(maxError,Math.abs(actual-segment.direction*45));
            measured++;
          }
        }
      }
    }
    if (dataset) {
      dataset.wlrAngleMeasuredLegs = String(measured);
      dataset.wlrAngleMaxError = measured ? maxError.toFixed(8) : '';
    }
  });
  price.attachPrimitive(primitive);
  return {
    update(next, color, fixedPrice=false) {
      const changed = lockPrice !== fixedPrice;
      lockPrice = fixedPrice;
      if (!next.length && !groups.length && !changed) return;
      groups = next;
      bandColor = color;
      primitive.redraw();
    }
  };
}
