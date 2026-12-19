// Experimental, closed-candle-only SPY price / SPY V / OI signal study.
// Signals are chart annotations for review; they do not submit orders.
const finite = Number.isFinite;
const quantile = (values, p) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const h = (sorted.length - 1) * p, lo = Math.floor(h), hi = Math.ceil(h);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (h - lo);
};

function atrAt(bars, i, window) {
  const values = [];
  for (let j = Math.max(1, i - window + 1); j <= i; j++) {
    const b = bars[j], prev = bars[j - 1];
    const tr = Math.max(b.h - b.l, Math.abs(b.h - prev.c), Math.abs(b.l - prev.c));
    if (finite(tr) && tr >= 0) values.push(tr);
  }
  return values.length >= Math.ceil(window * .7)
    ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

export function cBodyOiSignals({
  bars = [], spyVRows = [], oiByTime = new Map(), step, now,
  lookback = 12, bodyWindow = 8, oiWindow = 10, oiPercentile = .62,
  breakoutAtr = .1, stopAtr = .2, bodyThreshold = 1.25
} = {}) {
  const empty = { markers: [], position: null, events: [], ready: false, reason: 'history' };
  if (!(step > 0) || !finite(now) || !Array.isArray(bars) || bars.length < lookback + 2) return empty;
  const vByTime = new Map(spyVRows.map(x => [x.t, x.value]));
  const closed = bars.filter(x => finite(x.t) && finite(x.end) && x.end < now &&
    [x.o, x.h, x.l, x.c].every(finite) && x.h >= Math.max(x.o, x.c) && x.l <= Math.min(x.o, x.c));
  if (closed.length < lookback + 2) return empty;

  // Build only causal, closed-candle features. C resets at NY-day boundary or a missing candle.
  const features = [];
  let cSum = 0, priorDay = null, priorTime = null, oiHistory = [];
  for (let i = 0; i < closed.length; i++) {
    const b = closed[i], day = b.day ?? new Date(b.t).toISOString().slice(0, 10);
    if (priorTime !== null && b.t - priorTime !== step) { cSum = 0; oiHistory = []; }
    if (priorDay !== null && day !== priorDay) { cSum = 0; oiHistory = []; }
    const atr = atrAt(closed, i, 14), spyV = vByTime.get(b.t);
    const bodySign = finite(spyV) ? Math.sign(spyV) : 0;
    const body = finite(atr) && atr > 0 && bodySign ? bodySign * Math.abs(b.c - b.o) / atr : 0;
    cSum += body;
    const oldOi = oiByTime.get(b.t - step)?.oi, newOi = oiByTime.get(b.t)?.oi;
    const oiPct = finite(oldOi) && oldOi > 0 && finite(newOi) ? (newOi - oldOi) / oldOi : null;
    const oiThreshold = oiHistory.length >= oiWindow ? quantile(oiHistory, oiPercentile) : null;
    const oiReady = finite(oiPct) && finite(oiThreshold);
    const oiBuild = oiReady && oiPct > 0 && oiPct >= oiThreshold;
    // Baseline for this bar uses earlier changes only.
    if (finite(oiPct)) oiHistory.push(Math.abs(oiPct));
    if (oiHistory.length > oiWindow) oiHistory.shift();

    const prior = closed.slice(Math.max(0, i - lookback), i);
    const enoughPrior = prior.length === lookback && prior.every((x, j) => j === 0 || x.t - prior[j - 1].t === step);
    const resistance = enoughPrior ? Math.max(...prior.map(x => x.h)) : null;
    const support = enoughPrior ? Math.min(...prior.map(x => x.l)) : null;
    const vConfirm = (direction) => closed.slice(Math.max(0, i - 2), i + 1)
      .filter(x => Math.sign(vByTime.get(x.t) ?? 0) === direction).length >= 2;
    const longSetup = enoughPrior && finite(atr) && finite(spyV) && spyV > 0 &&
      b.c > resistance + breakoutAtr * atr && cSum >= bodyThreshold && vConfirm(1) && oiBuild;
    const shortSetup = enoughPrior && finite(atr) && finite(spyV) && spyV < 0 &&
      b.c < support - breakoutAtr * atr && cSum <= -bodyThreshold && vConfirm(-1) && oiBuild;
    features.push({ b, atr, cSum, oiPct, oiThreshold, oiReady, resistance, support, longSetup, shortSetup });
    priorDay = day; priorTime = b.t;
  }

  const events = [], markers = [];
  let position = null;
  for (let i = 1; i < features.length; i++) {
    const f = features[i], b = f.b;
    if (position) {
      const stopHit = position.side === 'LONG' ? b.l <= position.stop : b.h >= position.stop;
      if (stopHit) {
        const event = { type: 'CLOSE_' + position.side, reason: 'STOP', time: b.t, price: position.stop, side: position.side };
        events.push(event);
        markers.push({ time: b.t / 1000, position: position.side === 'LONG' ? 'aboveBar' : 'belowBar', color: '#ffb454', shape: 'circle', text: 'SL ' + (position.side === 'LONG' ? 'L' : 'S'), size: 1 });
        position = null;
        continue;
      }
      const opposite = position.side === 'LONG'
        ? f.cSum <= -.35 && b.c < Math.min(...closed.slice(Math.max(0, i - 3), i).map(x => x.l))
        : f.cSum >= .35 && b.c > Math.max(...closed.slice(Math.max(0, i - 3), i).map(x => x.h));
      if (opposite) {
        const next = features[i + 1]?.b;
        const event = { type: 'CLOSE_' + position.side, reason: 'REVERSAL', time: next?.t ?? b.t, price: next?.o ?? b.c, side: position.side };
        events.push(event);
        markers.push({ time: event.time / 1000, position: position.side === 'LONG' ? 'aboveBar' : 'belowBar', color: '#d5deeb', shape: 'square', text: 'ĐÓNG ' + (position.side === 'LONG' ? 'L' : 'S'), size: 1 });
        position = null;
        continue;
      }
    }
    const formingNext = bars.find(x => x.t === b.t + step && finite(x.o));
    if (!position && (i + 1 < features.length || formingNext)) {
      const side = f.longSetup ? 'LONG' : f.shortSetup ? 'SHORT' : null;
      if (!side) continue;
      const next = features[i + 1]?.b ?? formingNext;
      if ((next.day ?? b.day) !== (b.day ?? next.day)) continue;
      const entry = next.o, stop = side === 'LONG' ? b.l - f.atr * stopAtr : b.h + f.atr * stopAtr;
      position = { side, entry, stop, entryTime: next.t, zoneLow: side === 'LONG' ? f.resistance - .1 * f.atr : f.support - .1 * f.atr,
        zoneHigh: side === 'LONG' ? f.resistance + .1 * f.atr : f.support + .1 * f.atr, triggerTime: b.t };
      events.push({ type: 'OPEN_' + side, time: next.t, price: entry, stop, zoneLow: position.zoneLow, zoneHigh: position.zoneHigh, side });
      markers.push({ time: next.t / 1000, position: side === 'LONG' ? 'belowBar' : 'aboveBar',
        color: side === 'LONG' ? '#1ae0a3' : '#ff4d70', shape: side === 'LONG' ? 'arrowUp' : 'arrowDown',
        text: side === 'LONG' ? 'MỞ LONG' : 'MỞ SHORT', size: 2 });
    }
  }
  return { markers, position, events, ready: true, reason: 'ready',
    cSum: features.at(-1)?.cSum ?? null, oiPct: features.at(-1)?.oiPct ?? null,
    oiThreshold: features.at(-1)?.oiThreshold ?? null };
}
