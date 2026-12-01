export function snapBarsFor(snap) {
  return ({ "1/4": 0.25, "1/8": 0.125, "1/16": 0.0625, "1/32": 0.03125, OFF: 0 })[snap] ?? 0.0625;
}

export function snapBarFor(value, snap) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  const step = snapBarsFor(snap);
  return step ? Math.max(0, Math.round(numeric / step) * step) : Math.max(0, numeric);
}

// getBoundingClientRect() already includes the scroll offset. Adding scrollLeft
// again would count the horizontal scroll twice and place clips too far right.
export function laneBarFromPointer(clientX, laneRectLeft, barWidth, zoom) {
  if (![clientX, laneRectLeft, barWidth, zoom].every(Number.isFinite) || barWidth <= 0 || zoom <= 0) {
    throw new RangeError("Invalid Playlist pointer geometry");
  }
  return Math.max(0, (clientX - laneRectLeft) / (barWidth * zoom));
}
