const LABEL_HEIGHT = 12;
const ZONE_HEIGHT = 16;
const PRICE_BADGE_GAP = 17;

export class RthGexLabels {
  constructor() {
    this.labels = [];
    this.zones = [];
    const renderer = {draw: target => target.useMediaCoordinateSpace(scope => this.draw(scope))};
    this.views = [{zOrder: () => 'top', renderer: () => renderer}];
  }

  attached({series, requestUpdate}) {
    this.series = series;
    this.requestUpdate = requestUpdate;
  }

  detached() {
    this.series = null;
    this.requestUpdate = null;
  }

  priceAxisPaneViews() {
    return this.views;
  }

  setLabels(labels) {
    if (!labels.length && !this.labels.length) return;
    this.labels = labels;
    this.requestUpdate?.();
  }

  setZones(zones) {
    if (!zones.length && !this.zones.length) return;
    this.zones = zones;
    this.requestUpdate?.();
  }

  draw({context: ctx, mediaSize: {width, height}}) {
    const series = this.series;
    if (!series || (!this.labels.length && !this.zones.length) || width < 24 || height < LABEL_HEIGHT) return;

    const lastValue = series.options().lastValueVisible ? series.lastValueData?.(true) : null;
    const lastY = Number.isFinite(lastValue?.price) ? series.priceToCoordinate(lastValue.price) : null;
    const formatter = series.priceFormatter();
    const placed = [];
    const seen = new Set();

    ctx.save();
    ctx.font = '600 9px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const zoneLabels = this.zones.map(zone => {
      const joint = zone.source === 'SPX+SPY';
      const status = zone.status === 'watch' ? '?' : zone.status !== 'broken' ? '' : zone.breakDirection > 0 ? '↑' : '↓';
      const color = zone.status === 'watch' ? '#ffd166' : zone.status === 'broken'
        ? (zone.breakDirection > 0 ? '#36e6ad' : '#ff5263') : zone.kind === 'support' ? '#38d9c0' : '#ff917c';
      const text = (zone.kind === 'support' ? 'HT' : 'KC') + (joint ? '²' : '') + status;
      const a = series.priceToCoordinate(zone.high), b = series.priceToCoordinate(zone.low);
      if (Number.isFinite(a) && Number.isFinite(b) && Math.max(a,b) >= 0 && Math.min(a,b) <= height) {
        const top = Math.max(0, Math.min(height - 7, Math.min(a,b)));
        const bottom = Math.min(height, Math.max(top + 7, Math.max(a,b)));
        ctx.fillStyle = color;
        ctx.fillRect(0, top, joint ? 9 : 6, bottom - top);
      }
      return {price:zone.center,text,color,zone:true};
    });
    for (const label of [...zoneLabels,...this.labels.toReversed()]) {
      const anchorY = series.priceToCoordinate(label.price);
      if (!Number.isFinite(anchorY) || anchorY < 0 || anchorY > height) continue;
      const text = label.text + ' ' + formatter.format(label.price);
      const key = text + label.color;
      if (seen.has(key)) continue;

      const boxHeight = label.zone ? ZONE_HEIGHT : LABEL_HEIGHT;
      const halfHeight = boxHeight / 2;
      const gap = boxHeight + 1;
      const center = Math.min(height - halfHeight, Math.max(halfHeight, Math.round(anchorY)));
      const y = [0,-gap,gap,-2*gap,2*gap].map(offset => center + offset).find(candidate =>
        candidate >= halfHeight && candidate <= height - halfHeight &&
        (lastY === null || Math.abs(candidate - lastY) >= PRICE_BADGE_GAP + (boxHeight-LABEL_HEIGHT)/2) &&
        placed.every(other => Math.abs(candidate - other.y) >= halfHeight + other.halfHeight + 1)
      );
      if (y === undefined) continue;
      placed.push({y,halfHeight});
      seen.add(key);

      ctx.strokeStyle = label.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, anchorY);
      ctx.lineTo(5, y);
      ctx.stroke();

      if (label.zone) {
        const boxWidth = width - 7;
        ctx.fillStyle = label.color;
        ctx.fillRect(5, y - halfHeight, boxWidth, boxHeight);
        ctx.fillStyle = '#08121e';
        ctx.fillText(text, 9, y, boxWidth - 8);
      } else {
        const boxWidth = Math.min(width - 6, Math.ceil(ctx.measureText(text).width) + 6);
        ctx.fillStyle = '#17283c';
        ctx.fillRect(5, y - halfHeight, boxWidth, boxHeight);
        ctx.fillStyle = label.color;
        ctx.fillText(text, 8, y, boxWidth - 6);
      }
    }
    ctx.restore();
  }
}
