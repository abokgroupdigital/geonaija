export function mean(x: number[]): number {
  if (!x.length) throw new Error("Empty sample");
  return x.reduce((a, b) => a + b, 0) / x.length;
}
export function median(x: number[]): number {
  if (!x.length) throw new Error("Empty sample");
  const s = [...x].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export function variance(x: number[]): number {
  if (x.length < 2) throw new Error("Need at least 2 values");
  const m = mean(x);
  return x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1);
}
export const stdev = (x: number[]) => Math.sqrt(variance(x));

export function describe(x: number[]) {
  const s = [...x].sort((a, b) => a - b);
  const q = (p: number) => {
    const idx = (s.length - 1) * p;
    const lo = Math.floor(idx), hi = Math.ceil(idx);
    return s[lo] + (s[hi] - s[lo]) * (idx - lo);
  };
  return {
    n: x.length, mean: mean(x), median: median(x), sd: x.length > 1 ? stdev(x) : NaN,
    min: s[0], q1: q(0.25), q3: q(0.75), max: s[s.length - 1],
  };
}

export function pearson(x: number[], y: number[]): number {
  if (x.length !== y.length || x.length < 3) throw new Error("Need two equal-length samples of at least 3");
  const mx = mean(x), my = mean(y);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < x.length; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  if (sxx === 0 || syy === 0) throw new Error("Zero variance");
  return sxy / Math.sqrt(sxx * syy);
}

export function linearRegression(x: number[], y: number[]) {
  const r = pearson(x, y);
  const slope = r * (stdev(y) / stdev(x));
  const intercept = mean(y) - slope * mean(x);
  return { slope, intercept, r, r2: r * r };
}

// Regularised incomplete beta via continued fraction — enough for Student-t p-values.
function lgamma(z: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = z, tmp = z + 5.5;
  tmp -= (z + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const cj of c) ser += cj / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / z);
}
function betacf(a: number, b: number, x: number): number {
  const MAXIT = 200, EPS = 3e-12, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1; let c = 1, d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
function ibeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}
/** Two-sided p-value for a t statistic. */
export function tTwoSidedP(t: number, df: number): number {
  return ibeta(df / 2, 0.5, df / (df + t * t));
}

/** Welch's two-sample t-test. */
export function welchT(a: number[], b: number[]) {
  const va = variance(a) / a.length, vb = variance(b) / b.length;
  const t = (mean(a) - mean(b)) / Math.sqrt(va + vb);
  const df = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
  return { t, df, p: tTwoSidedP(t, df), meanA: mean(a), meanB: mean(b) };
}
