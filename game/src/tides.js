export function tideHeightAt(time) {
  return (Math.sin(time / 42 - 1.2) + 1) / 2;
}

export function secondsUntilTideTurns(time, threshold = 0.6) {
  const fullCircle = Math.PI * 2;
  const phase = ((time / 42 - 1.2) % fullCircle + fullCircle) % fullCircle;
  const rising = (Math.asin(threshold * 2 - 1) + fullCircle) % fullCircle;
  const falling = (Math.PI - Math.asin(threshold * 2 - 1) + fullCircle) % fullCircle;
  const nextTurn = tideHeightAt(time) > threshold ? falling : rising;
  const turnAngle = (nextTurn - phase + fullCircle) % fullCircle;
  return turnAngle > fullCircle - 0.000000001 ? 0 : Math.ceil(turnAngle * 42);
}
