/**
 * Slopes, intersections and zero crossings for plotted curves. Pure: no React, no DOM.
 * Every result is computed from the plotted points, so it matches the chart exactly.
 */
import type { PlotAxis } from "./plot-system";

export type Pt = { x: number; y: number };

export type FitResult = { slope: number; intercept: number; r2: number; n: number; x0: number; x1: number };

/** Least-squares line through the points with x in [x0, x1]. Null when there are fewer than two points. */
export function linearFit(points: readonly Pt[], x0: number, x1: number): FitResult | null {
  const lo = Math.min(x0, x1);
  const hi = Math.max(x0, x1);
  const pts = points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= lo && p.x <= hi);
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of pts) {
    sxx += (p.x - mx) * (p.x - mx);
    sxy += (p.x - mx) * (p.y - my);
    syy += (p.y - my) * (p.y - my);
  }
  if (!(sxx > 1e-14)) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const ssRes = pts.reduce((s, p) => {
    const e = p.y - (intercept + slope * p.x);
    return s + e * e;
  }, 0);
  const r2 = syy > 1e-14 ? 1 - ssRes / syy : 1;
  return { slope, intercept, r2, n, x0: lo, x1: hi };
}

/** Linear interpolation of a curve at x. NaN outside its range. */
export function interp(sorted: readonly Pt[], x: number): number {
  if (sorted.length === 0) return Number.NaN;
  if (x < sorted[0]!.x || x > sorted[sorted.length - 1]!.x) return Number.NaN;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i]!;
    const b = sorted[i + 1]!;
    if (x >= a.x && x <= b.x) {
      if (b.x - a.x < 1e-14) return a.y;
      return a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
    }
  }
  return Number.NaN;
}

export type Crossing = { x: number; y: number };

/** Points where two curves cross, found on the union of their sample angles and refined by interpolation. */
export function crossings(a: readonly Pt[], b: readonly Pt[]): Crossing[] {
  const sa = a.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)).slice().sort((p, q) => p.x - q.x);
  const sb = b.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)).slice().sort((p, q) => p.x - q.x);
  if (sa.length < 2 || sb.length < 2) return [];
  const lo = Math.max(sa[0]!.x, sb[0]!.x);
  const hi = Math.min(sa[sa.length - 1]!.x, sb[sb.length - 1]!.x);
  if (!(hi > lo)) return [];
  const xs = Array.from(new Set([...sa.map((p) => p.x), ...sb.map((p) => p.x)]))
    .filter((x) => x >= lo && x <= hi)
    .sort((p, q) => p - q);
  const out: Crossing[] = [];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]!;
    const d = interp(sa, x) - interp(sb, x);
    if (!Number.isFinite(d)) continue;
    if (Math.abs(d) < 1e-12) {
      out.push({ x, y: interp(sa, x) });
      continue;
    }
    if (i === xs.length - 1) break;
    const x2 = xs[i + 1]!;
    const d2 = interp(sa, x2) - interp(sb, x2);
    if (!Number.isFinite(d2)) continue;
    if (d * d2 < 0) {
      const xc = x - (d * (x2 - x)) / (d2 - d);
      out.push({ x: xc, y: interp(sa, xc) });
    }
  }
  return out;
}

/** Points where one curve crosses y = 0 (for example the zero-lift angle on a Cl–α curve). */
export function zeroCrossings(points: readonly Pt[]): Crossing[] {
  const sorted = points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)).slice().sort((p, q) => p.x - q.x);
  if (sorted.length < 2) return [];
  const zero = sorted.map((p) => ({ x: p.x, y: 0 }));
  return crossings(sorted, zero);
}

/** A slope is a standard value only against angle of attack (dCl/dα, dCm/dα, d(L/D)/dα). */
export function slopeAllowed(xAxis: PlotAxis): boolean {
  return xAxis === "alpha";
}
