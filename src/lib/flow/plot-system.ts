/**
 * Plot builder for the flow lab: presets, axes, series styling, surface splitting and tick placement.
 * Pure: no React, no DOM.
 */

export type PlotAxis = "alpha" | "cl" | "cd" | "cm" | "ld" | "re" | "cp" | "x_c";

export type DashStyle = "solid" | "dash" | "dot" | "dashdot" | "longdash";
export type MarkerShape = "circle" | "square" | "triangle" | "diamond" | "cross";

export type SeriesStyle = { color: string; dash: DashStyle; marker: MarkerShape };

export type PlotSeries = {
  id: string;
  label: string;
  color: string;
  dash: DashStyle;
  marker: MarkerShape;
  points: { x: number; y: number }[];
  /** Angle to emphasise (the current angle of attack). The nearest sample is drawn larger. */
  highlightX?: number | undefined;
};

export type PlotSpec = {
  title: string;
  xAxis: PlotAxis;
  yAxis: PlotAxis;
  xLabel: string;
  yLabel: string;
  series: PlotSeries[];
};

export type PlotPresetId =
  | "lift_curve"
  | "drag_polar"
  | "moment_curve"
  | "ld_curve"
  | "cp_distribution"
  | "custom";

export type PlotPreset = {
  id: PlotPresetId;
  label: string;
  description: string;
  x: PlotAxis;
  y: PlotAxis;
};

export const PLOT_PRESETS: PlotPreset[] = [
  { id: "lift_curve", label: "Lift curve (Cl vs α)", description: "Section lift against angle of attack", x: "alpha", y: "cl" },
  { id: "drag_polar", label: "Drag polar (Cd vs Cl)", description: "Profile drag against lift. Not available for bluff bodies.", x: "cd", y: "cl" },
  { id: "moment_curve", label: "Moment curve (Cm vs α)", description: "Quarter-chord pitching moment", x: "alpha", y: "cm" },
  { id: "ld_curve", label: "L/D vs α", description: "Lift-to-drag efficiency. Not available for bluff bodies.", x: "alpha", y: "ld" },
  { id: "cp_distribution", label: "Pressure (Cp vs x/c)", description: "Upper and lower surface pressure at the current angle", x: "x_c", y: "cp" },
  { id: "custom", label: "Custom…", description: "Choose X and Y yourself", x: "alpha", y: "cl" },
];

export const AXIS_META: Record<PlotAxis, { label: string; unit: string; invertY?: boolean }> = {
  alpha: { label: "Angle of attack α", unit: "°" },
  cl: { label: "Lift coefficient Cl", unit: "" },
  cd: { label: "Drag coefficient Cd", unit: "" },
  cm: { label: "Moment Cm (c/4)", unit: "" },
  ld: { label: "Lift-to-drag L/D", unit: "" },
  re: { label: "Reynolds number", unit: "" },
  cp: { label: "Pressure coefficient Cp", unit: "", invertY: true },
  x_c: { label: "Chord fraction x/c", unit: "" },
};

/**
 * Each line gets its own colour, dash and marker. Colours are the Okabe–Ito colour-blind-safe set,
 * so lines stay distinct for common colour-vision differences. Two lines never share all three.
 */
export const SERIES_STYLES: SeriesStyle[] = [
  { color: "#0072B2", dash: "solid", marker: "circle" },
  { color: "#D55E00", dash: "dash", marker: "square" },
  { color: "#009E73", dash: "dot", marker: "triangle" },
  { color: "#CC79A7", dash: "dashdot", marker: "diamond" },
  { color: "#E69F00", dash: "longdash", marker: "cross" },
  { color: "#56B4E9", dash: "solid", marker: "square" },
];

export function styleForIndex(i: number): SeriesStyle {
  return SERIES_STYLES[i % SERIES_STYLES.length]!;
}

export type SweepPoint = {
  alpha: number;
  cl: number;
  cd: number;
  cm: number;
  ld: number;
  re: number;
  separated: boolean;
};

export function axisValue(p: SweepPoint, axis: PlotAxis): number {
  switch (axis) {
    case "alpha":
      return p.alpha;
    case "cl":
      return p.cl;
    case "cd":
      return p.cd;
    case "cm":
      return p.cm;
    case "ld":
      return p.ld;
    case "re":
      return p.re;
    default:
      return Number.NaN;
  }
}

const isFinitePt = (p: { x: number; y: number }) => Number.isFinite(p.x) && Number.isFinite(p.y);

/** One series per sweep (for example the primary shape and the comparison shape). Non-finite points are dropped. */
export function buildSweepSeries(
  sweeps: { id: string; label: string; points: SweepPoint[] }[],
  x: PlotAxis,
  y: PlotAxis,
  currentAlpha?: number,
): PlotSeries[] {
  return sweeps.map((s, i) => {
    const st = styleForIndex(i);
    const points = s.points
      .map((p) => ({ x: axisValue(p, x), y: axisValue(p, y) }))
      .filter(isFinitePt)
      .sort((a, b) => a.x - b.x);
    return {
      id: s.id,
      label: s.label,
      color: st.color,
      dash: st.dash,
      marker: st.marker,
      points,
      highlightX: x === "alpha" && currentAlpha !== undefined ? currentAlpha : undefined,
    };
  });
}

/** Map a saved run's scalar results onto a plot axis. Cp / x_c are not available from a run record. */
export function runAxisValue(
  r: { alphaDeg: number; cl: number; cd: number; cm: number; ld: number; re: number },
  axis: PlotAxis,
): number {
  switch (axis) {
    case "alpha":
      return r.alphaDeg;
    case "cl":
      return r.cl;
    case "cd":
      return r.cd;
    case "cm":
      return r.cm;
    case "ld":
      return r.ld;
    case "re":
      return r.re;
    default:
      return Number.NaN;
  }
}

/**
 * One full curve per saved run (legend + distinct colour).
 * Prefers the sweep captured at save time so each run is a real Cl–α / polar, not a single marker.
 * Falls back to a single point for legacy records without a sweep.
 */
export function buildRunCompareSeries(
  runs: {
    id: string;
    label: string;
    profileName: string;
    alphaDeg: number;
    cl: number;
    cd: number;
    cm: number;
    ld: number;
    re: number;
    sweep?: {
      alpha: number;
      cl: number;
      cd: number;
      cm: number;
      ld: number;
      re: number;
      separated: boolean;
    }[];
  }[],
  x: PlotAxis,
  y: PlotAxis,
  /** Offset into SERIES_STYLES so run colours stay distinct from any live overlay. */
  styleOffset = 0,
): PlotSeries[] {
  if (x === "cp" || y === "cp" || x === "x_c" || y === "x_c") return [];
  return runs.map((r, i) => {
    const st = styleForIndex(i + styleOffset);
    let points: { x: number; y: number }[];
    if (r.sweep && r.sweep.length > 1) {
      points = r.sweep
        .map((p) => ({ x: axisValue(p, x), y: axisValue(p, y) }))
        .filter(isFinitePt)
        .sort((a, b) => a.x - b.x);
    } else {
      const pt = { x: runAxisValue(r, x), y: runAxisValue(r, y) };
      points = isFinitePt(pt) ? [pt] : [];
    }
    return {
      id: `run-${r.id}`,
      label: `${r.label} · ${r.profileName}`,
      color: st.color,
      dash: st.dash,
      marker: st.marker,
      points,
      highlightX: x === "alpha" ? r.alphaDeg : undefined,
    };
  });
}

/**
 * Splits a closed surface into its two arcs, upper and lower, each sorted by x.
 * Works for airfoils (split at the leading edge) and closed bodies (split at the leftmost and rightmost points).
 */
export function splitSurfaces(
  midpoints: { x: number; y: number }[],
  cp: number[],
): { upper: { x: number; y: number }[]; lower: { x: number; y: number }[] } {
  const n = Math.min(midpoints.length, cp.length);
  if (n < 4) return { upper: [], lower: [] };
  let iMin = 0;
  let iMax = 0;
  for (let i = 1; i < n; i++) {
    if (midpoints[i]!.x < midpoints[iMin]!.x) iMin = i;
    if (midpoints[i]!.x > midpoints[iMax]!.x) iMax = i;
  }
  // Arc A runs forward from iMin to iMax (inclusive). Arc B runs forward from iMax to iMin (both ends excluded).
  const arcA: number[] = [];
  for (let i = iMin; ; i = (i + 1) % n) {
    arcA.push(i);
    if (i === iMax) break;
  }
  const arcB: number[] = [];
  for (let i = (iMax + 1) % n; i !== iMin; i = (i + 1) % n) arcB.push(i);

  const toPts = (idx: number[]) =>
    idx.map((k) => ({ x: midpoints[k]!.x, y: cp[k]! })).sort((p, q) => p.x - q.x);
  const meanY = (idx: number[]) => idx.reduce((s, k) => s + midpoints[k]!.y, 0) / Math.max(1, idx.length);
  const aIsUpper = meanY(arcA) >= meanY(arcB);
  return aIsUpper
    ? { upper: toPts(arcA), lower: toPts(arcB) }
    : { upper: toPts(arcB), lower: toPts(arcA) };
}

/** Upper and lower surface pressure as two separate, styled series. */
export function buildCpSeries(
  midpoints: { x: number; y: number }[],
  cp: number[],
  label: string,
  /** Offset into SERIES_STYLES so multiple runs keep distinct colours. */
  styleOffset = 0,
  idPrefix = "cp",
): PlotSeries[] {
  const { upper, lower } = splitSurfaces(midpoints, cp);
  const up = styleForIndex(styleOffset);
  const lo = styleForIndex(styleOffset + 1);
  return [
    { id: `${idPrefix}-upper`, label: `${label}: upper`, color: up.color, dash: up.dash, marker: up.marker, points: upper },
    { id: `${idPrefix}-lower`, label: `${label}: lower`, color: lo.color, dash: lo.dash, marker: lo.marker, points: lower },
  ];
}

/** Pressure plots for several saved runs — upper + lower for each run. */
export function buildMultiRunCpSeries(
  runs: {
    id: string;
    label: string;
    profileName: string;
    cp?: { midpoints: { x: number; y: number }[]; values: number[] };
  }[],
): PlotSeries[] {
  const out: PlotSeries[] = [];
  let style = 0;
  for (const r of runs) {
    if (!r.cp || r.cp.midpoints.length < 4 || r.cp.values.length < 4) continue;
    const label = `${r.label} · ${r.profileName}`;
    const series = buildCpSeries(r.cp.midpoints, r.cp.values, label, style, `run-${r.id}`);
    out.push(...series);
    style += 2;
  }
  return out;
}

/**
 * "Nice" tick values (1, 2, 5 × 10ⁿ) covering [min, max]. The axis range is widened to the ticks,
 * so gridlines fall on round numbers rather than on the data extent.
 */
export function niceTicks(min: number, max: number, target = 5): { ticks: number[]; lo: number; hi: number; step: number } {
  let a = Number.isFinite(min) ? min : 0;
  let b = Number.isFinite(max) ? max : 1;
  if (!(b > a)) {
    const pad = Math.abs(a) > 1e-9 ? Math.abs(a) * 0.1 : 1;
    a -= pad;
    b += pad;
  }
  const raw = (b - a) / Math.max(1, target);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const lo = Math.floor(a / step + 1e-9) * step;
  const hi = Math.ceil(b / step - 1e-9) * step;
  const ticks: number[] = [];
  const count = Math.round((hi - lo) / step);
  for (let k = 0; k <= count; k++) ticks.push(Number((lo + k * step).toPrecision(12)));
  return { ticks, lo: ticks[0]!, hi: ticks[ticks.length - 1]!, step };
}

/** Decimal places that a tick step needs, for labels. */
export function decimalsForStep(step: number): number {
  if (!(step > 0)) return 0;
  return Math.min(4, Math.max(0, Math.ceil(-Math.log10(step) - 1e-9)));
}
