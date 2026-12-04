// Monotone cubic interpolation (Fritsch–Carlson / Fritsch–Butland).
// Smooth through every knot, never overshoots between knots, and holds
// the end values constant outside the knot range.

export type Curve = (x: number) => number;

export function monotoneCubic(xs: number[], ys: number[]): Curve {
  if (xs.length !== ys.length || xs.length === 0) {
    throw new Error('monotoneCubic needs matching, non-empty arrays');
  }
  const order = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]);
  const x = order.map((i) => xs[i]);
  const y = order.map((i) => ys[i]);
  const n = x.length;
  if (n === 1) return () => y[0];

  const h: number[] = [];
  const d: number[] = [];
  for (let k = 0; k < n - 1; k++) {
    h.push(x[k + 1] - x[k]);
    d.push((y[k + 1] - y[k]) / h[k]);
  }

  const m: number[] = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let k = 1; k < n - 1; k++) {
    if (d[k - 1] * d[k] <= 0) {
      m[k] = 0;
    } else {
      const h0 = h[k - 1];
      const h1 = h[k];
      m[k] =
        (3 * (h0 + h1)) /
        ((2 * h1 + h0) / d[k - 1] + (h1 + 2 * h0) / d[k]);
    }
  }
  // Endpoint tangents must not reverse or overshoot the first segment.
  if (n > 2) {
    m[0] = endTangent(h[0], h[1], d[0], d[1]);
    m[n - 1] = endTangent(h[n - 2], h[n - 3], d[n - 2], d[n - 3]);
  }

  return (t: number) => {
    if (t <= x[0]) return y[0];
    if (t >= x[n - 1]) return y[n - 1];
    let k = 0;
    while (t > x[k + 1]) k++;
    const s = (t - x[k]) / h[k];
    const s2 = s * s;
    const s3 = s2 * s;
    return (
      (2 * s3 - 3 * s2 + 1) * y[k] +
      (s3 - 2 * s2 + s) * h[k] * m[k] +
      (-2 * s3 + 3 * s2) * y[k + 1] +
      (s3 - s2) * h[k] * m[k + 1]
    );
  };
}

// Three-point end tangent, limited so the curve stays monotone.
function endTangent(h0: number, h1: number, d0: number, d1: number) {
  let m = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
  if (Math.sign(m) !== Math.sign(d0)) m = 0;
  else if (Math.sign(d0) !== Math.sign(d1) && Math.abs(m) > 3 * Math.abs(d0))
    m = 3 * d0;
  return m;
}
