function bezier(a, b, c, d, u) {
  const v = 1 - u;
  return v ** 3 * a + 3 * v ** 2 * u * b + 3 * v * u ** 2 * c + u ** 3 * d;
}

// Weighted handles can make the time cubic nonmonotonic. Unreal selects the last in-range root.
function parameterAtTime(x0, x1, x2, x3, time) {
  const a = 3 * (-x0 + 3*x1 - 3*x2 + x3);
  const b = 6 * (x0 - 2*x1 + x2);
  const c = 3 * (x1 - x0);
  const discriminant = b*b - 4*a*c;
  let roots = [];
  if (Math.abs(a) < 1e-12) {
    if (b) roots = [-c / b];
  } else if (discriminant >= 0) {
    roots = [(-b - Math.sqrt(discriminant)) / (2*a), (-b + Math.sqrt(discriminant)) / (2*a)];
  }
  const ends = [0, ...roots.filter(u => u > 0 && u < 1).sort((x, y) => x - y), 1];
  for (let i = ends.length - 2; i >= 0; i--) {
    let left = ends[i], right = ends[i+1];
    const start = bezier(x0, x1, x2, x3, left), end = bezier(x0, x1, x2, x3, right);
    if (time < Math.min(start,end) || time > Math.max(start,end)) continue;
    for (let n = 0; n < 55; n++) {
      const mid = (left + right) / 2;
      if ((end > start) === (bezier(x0, x1, x2, x3, mid) < time)) left = mid;
      else right = mid;
    }
    return (left + right) / 2;
  }
  throw new Error('Unable to invert a weighted curve segment');
}

export function evaluateCurve(keys, time) {
  const i = keys.findIndex(key => key.Time >= time);
  if (i === -1) return keys.at(-1).Value;
  const next = keys[i];
  if (i === 0 || time === next.Time) return next.Value;
  const prev = keys[i-1], span = next.Time - prev.Time;
  if (prev.InterpMode === 'RCIM_Constant') return prev.Value;
  if (prev.InterpMode === 'RCIM_Linear') return prev.Value + (next.Value - prev.Value) * (time - prev.Time) / span;
  if (prev.InterpMode !== 'RCIM_Cubic') throw new Error('Unsupported interpolation ' + prev.InterpMode);
  const leave = /WeightedBoth|WeightedLeave/.test(prev.TangentWeightMode)
    ? prev.LeaveTangentWeight / Math.hypot(1, prev.LeaveTangent) : span / 3;
  const arrive = /WeightedBoth|WeightedArrive/.test(next.TangentWeightMode)
    ? next.ArriveTangentWeight / Math.hypot(1, next.ArriveTangent) : span / 3;
  const u = parameterAtTime(prev.Time, prev.Time + leave, next.Time - arrive, next.Time, time);
  return bezier(prev.Value, prev.Value + leave*prev.LeaveTangent, next.Value - arrive*next.ArriveTangent, next.Value, u);
}
