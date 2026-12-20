const LABEL_HEIGHT = 12;
const LABEL_GAP = LABEL_HEIGHT + 1;
const PRICE_BADGE_GAP = 17;
const LABEL_OFFSETS = [0, -LABEL_GAP, LABEL_GAP, -2 * LABEL_GAP, 2 * LABEL_GAP];

export class RthGexLabels {
  constructor() {
    this.labels = [];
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

  draw({context: ctx, mediaSize: {width, height}}) {
    const series = this.series;
    if (!series || !this.labels.length || width < 24 || height < LABEL_HEIGHT) return;

    const lastValue = series.options().lastValueVisible ? series.lastValueData?.(true) : null;
    const lastY = Number.isFinite(lastValue?.price) ? series.priceToCoordinate(lastValue.price) : null;
    const formatter = series.priceFormatter();
    const placed = [];
    const seen = new Set();
    const halfHeight = LABEL_HEIGHT / 2;

    ctx.save();
    ctx.font = '600 9px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    for (let index = this.labels.length - 1; index >= 0; index--) {
      const label = this.labels[index];
      const anchorY = series.priceToCoordinate(label.price);
      if (!Number.isFinite(anchorY) || anchorY < 0 || anchorY > height) continue;
      const text = label.text + ' ' + formatter.format(label.price);
      const key = text + label.color;
      if (seen.has(key)) continue;

      const center = Math.min(height - halfHeight, Math.max(halfHeight, Math.round(anchorY)));
      const y = LABEL_OFFSETS.map(offset => center + offset).find(candidate =>
        candidate >= halfHeight && candidate <= height - halfHeight &&
        (lastY === null || Math.abs(candidate - lastY) >= PRICE_BADGE_GAP) &&
        placed.every(otherY => Math.abs(candidate - otherY) >= LABEL_GAP)
      );
      if (y === undefined) continue;
      placed.push(y);
      seen.add(key);

      ctx.strokeStyle = label.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, anchorY);
      ctx.lineTo(5, y);
      ctx.stroke();

      const boxWidth = Math.min(width - 6, Math.ceil(ctx.measureText(text).width) + 6);
      ctx.fillStyle = '#17283c';
      ctx.fillRect(5, y - halfHeight, boxWidth, LABEL_HEIGHT);
      ctx.fillStyle = label.color;
      ctx.fillText(text, 8, y, boxWidth - 6);
    }
    ctx.restore();
  }
}
