function bezier(a, b, c, d, u) {
  const v = 1 - u;
  return v ** 3 * a + 3 * v ** 2 * u * b + 3 * v * u ** 2 * c + u ** 3 * d;
}

function turningPoints(x0, x1, x2, x3) {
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
  return roots.filter(u => u > 0 && u < 1).sort((x, y) => x - y);
}

// Weighted handles can make the time cubic nonmonotonic. Unreal selects the last in-range root.
function parameterAtTime(x0, x1, x2, x3, time) {
  const ends = [0, ...turningPoints(x0, x1, x2, x3), 1];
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

function cubicControls(prev, next) {
  const span = next.Time - prev.Time;
  const leave = /WeightedBoth|WeightedLeave/.test(prev.TangentWeightMode)
    ? prev.LeaveTangentWeight / Math.hypot(1, prev.LeaveTangent) : span / 3;
  const arrive = /WeightedBoth|WeightedArrive/.test(next.TangentWeightMode)
    ? next.ArriveTangentWeight / Math.hypot(1, next.ArriveTangent) : span / 3;
  return {
    times: [prev.Time, prev.Time + leave, next.Time - arrive, next.Time],
    values: [prev.Value, prev.Value + leave*prev.LeaveTangent, next.Value - arrive*next.ArriveTangent, next.Value],
  };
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
  const {times, values} = cubicControls(prev, next);
  return bezier(...values, parameterAtTime(...times, time));
}

// A Prime stat can peak between keyframes, including at fractional growth.
export function curveMaximum(keys, start, end) {
  let peak = Math.max(evaluateCurve(keys, start), evaluateCurve(keys, end));
  for (const [i, key] of keys.entries()) {
    if (key.Time >= start && key.Time <= end) peak = Math.max(peak, key.Value);
    const next = keys[i + 1];
    if (!next || key.Time >= end || next.Time <= start || key.InterpMode !== 'RCIM_Cubic') continue;
    const {times, values} = cubicControls(key, next);
    for (const u of turningPoints(...values)) {
      const time = bezier(...times, u);
      if (time > start && time < end) peak = Math.max(peak, evaluateCurve(keys, time));
    }
  }
  return peak;
}
