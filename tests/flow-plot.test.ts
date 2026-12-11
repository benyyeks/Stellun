/**
 * Checks for the flow lab graphs: styles, surface splitting, ticks, slopes, crossings and the current-angle marker.
 * Run from the repo root:
 *   npx esbuild tests/flow-plot.test.ts --bundle --platform=node --format=esm --outfile=/tmp/flow-plot.mjs && node /tmp/flow-plot.mjs
 */
import {
  AXIS_META,
  buildCpSeries,
  buildSweepSeries,
  decimalsForStep,
  niceTicks,
  splitSurfaces,
  styleForIndex,
  SERIES_STYLES,
  type SweepPoint,
} from "../src/lib/flow/plot-system";
import { crossings, interp, linearFit, slopeAllowed, zeroCrossings } from "../src/lib/flow/plot-analysis";
import { naca4Points } from "../src/lib/flow/geometry";
import { buildPanels, normaliseChord, openPoly, orientCcw, solveCirculation } from "../src/lib/flow/panel-solver";
import { rotatePolyline } from "../src/lib/flow/geometry";

let failures = 0;
let passes = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passes++;
  else failures++;
  console.log((ok ? "PASS  " : "FAIL  ") + name + (detail ? "  [" + detail + "]" : ""));
}
const near = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol;

// ---------------------------------------------------------------- styles: every line is distinct
{
  const keys = SERIES_STYLES.map((s) => `${s.color}|${s.dash}|${s.marker}`);
  check("series styles: every style is unique (colour, dash and marker)", new Set(keys).size === keys.length);
  const colours = new Set(SERIES_STYLES.map((s) => s.color));
  check("series styles: the first four colours are all different", new Set(SERIES_STYLES.slice(0, 4).map((s) => s.color)).size === 4);
  check("series styles: index wraps around without error", styleForIndex(SERIES_STYLES.length).color === styleForIndex(0).color && colours.size > 0);
  const fixed = [0, 1, 2, 3].map((i) => styleForIndex(i));
  check("two adjacent lines never share a colour and a dash", fixed.every((s, i) => i === 0 || s.color !== fixed[i - 1]!.color || s.dash !== fixed[i - 1]!.dash));
}

// ---------------------------------------------------------------- Cp: upper and lower surfaces are separate, ordered and differently styled
{
  const nodes = naca4Points("2412", 200);
  const surface = rotatePolyline(orientCcw(openPoly(normaliseChord(nodes))), 4, { x: 0.25, y: 0 });
  const panels = buildPanels(surface);
  const gamma = solveCirculation(panels, true);
  const cp = gamma.map((g) => 1 - g * g);
  const mids = panels.map((p) => ({ x: p.mx, y: p.my }));
  const { upper, lower } = splitSurfaces(mids, cp);
  check("Cp split: every panel lands on exactly one surface", upper.length + lower.length === panels.length, `${upper.length}+${lower.length} vs ${panels.length}`);
  // The y values here are pressure coefficients. At positive angle the upper surface carries the suction (lower Cp).
  const meanCp = (pts: { x: number; y: number }[]) => pts.reduce((s, p) => s + p.y, 0) / pts.length;
  check("Cp split: upper surface carries the suction at +4 degrees (mean Cp lower than the lower surface)", meanCp(upper) < meanCp(lower), `${meanCp(upper).toFixed(4)} vs ${meanCp(lower).toFixed(4)}`);
  const up = upper.map((p) => p.x);
  const lo = lower.map((p) => p.x);
  check("Cp split: each surface is sorted by x/c", up.every((x, i) => i === 0 || x >= up[i - 1]!) && lo.every((x, i) => i === 0 || x >= lo[i - 1]!));
  const series = buildCpSeries(mids, cp, "NACA 2412");
  check("Cp: two separate series", series.length === 2);
  check("Cp: the two series have different colours and marker shapes", series[0]!.color !== series[1]!.color && series[0]!.marker !== series[1]!.marker);
  check("Cp: the labels say which surface each line is", series[0]!.label.includes("upper") && series[1]!.label.includes("lower"));
}

// ---------------------------------------------------------------- sweeps: current angle is a point, bad points are dropped
{
  const sweeps: SweepPoint[] = [-2, 0, 2, 4, 6].map((a) => ({ alpha: a, cl: 0.1 * a, cd: a === 4 ? Number.NaN : 0.01, cm: 0, ld: 1, re: 1e6, separated: false }));
  const s = buildSweepSeries([{ id: "a", label: "A", points: sweeps }], "cd", "cl");
  check("sweeps: non-finite points (for example bluff drag) are dropped", s[0]!.points.length === 4);
  const lift = buildSweepSeries([{ id: "a", label: "A", points: sweeps }], "alpha", "cl", 4.3);
  check("sweeps: the current angle is attached to the series", lift[0]!.highlightX === 4.3);
  check("sweeps: an α plot marks the current angle", lift[0]!.highlightX !== undefined);
  check("sweeps: a non-α plot does not mark an angle", buildSweepSeries([{ id: "a", label: "A", points: sweeps }], "cd", "cl", 4.3)[0]!.highlightX === undefined);
}

// ---------------------------------------------------------------- ticks: round numbers covering the data
{
  const cases: [number, number][] = [[0.37, 9.6], [-9.44, 17.4], [-1.14, 1.55], [0, 1], [1e5, 3.2e5]];
  for (const [a, b] of cases) {
    const t = niceTicks(a, b, 5);
    const step = t.step;
    const mantissa = step / Math.pow(10, Math.floor(Math.log10(step)));
    const niceStep = [1, 2, 5, 10].some((m) => near(mantissa, m, 1e-9));
    check(`ticks ${a}..${b}: step is 1, 2 or 5 times a power of ten`, niceStep, String(step));
    check(`ticks ${a}..${b}: range covers the data`, t.lo <= a + 1e-12 && t.hi >= b - 1e-12, `${t.lo}..${t.hi}`);
    check(`ticks ${a}..${b}: every tick is a multiple of the step`, t.ticks.every((v) => near(v / step, Math.round(v / step), 1e-7)));
  }
  check("ticks: 0.37..9.6 gives 0,2,4,6,8,10 at a step of 2", JSON.stringify(niceTicks(0.37, 9.6, 5).ticks) === JSON.stringify([0, 2, 4, 6, 8, 10]), JSON.stringify(niceTicks(0.37, 9.6, 5).ticks));
  check("ticks: decimals follow the step (step 0.5 gives one decimal)", decimalsForStep(0.5) === 1);
}

// ---------------------------------------------------------------- slope fit: exact on a line, honest on noise
{
  const line = [0, 1, 2, 3, 4].map((x) => ({ x, y: 2 * x + 1 }));
  const f = linearFit(line, 0, 4);
  check("slope: exact on a straight line (slope 2)", f !== null && near(f.slope, 2, 1e-12), String(f?.slope));
  check("slope: exact intercept (1)", f !== null && near(f.intercept, 1, 1e-12));
  check("slope: R² is 1 on a straight line", f !== null && near(f.r2, 1, 1e-12));
  const sub = linearFit(line, 1, 3);
  check("slope: respects the requested range", sub !== null && sub.n === 3 && near(sub.slope, 2, 1e-12));
  check("slope: returns null with fewer than two points", linearFit(line, 10, 20) === null);
  check("slope: is offered only against angle of attack", slopeAllowed("alpha") && !slopeAllowed("cp") && !slopeAllowed("cd") && !slopeAllowed("x_c"));
  const noisy = [0, 1, 2, 3].map((x) => ({ x, y: x + (x % 2 === 0 ? 0.3 : -0.3) }));
  const nf = linearFit(noisy, 0, 3);
  check("slope: R² falls below 1 on noisy data", nf !== null && nf.r2 < 1);
}

// ---------------------------------------------------------------- intersections and zero crossings: exact on straight lines
{
  const up = [0, 1, 2, 3].map((x) => ({ x, y: x }));
  const down = [0, 1, 2, 3].map((x) => ({ x, y: 3 - x }));
  const hit = crossings(up, down);
  check("intersection: y = x and y = 3 - x cross at x = 1.5", hit.length === 1 && near(hit[0]!.x, 1.5, 1e-12), JSON.stringify(hit));
  check("intersection: the crossing height is y = 1.5", hit.length === 1 && near(hit[0]!.y, 1.5, 1e-12));
  const parallel = [0, 1, 2].map((x) => ({ x, y: x + 1 }));
  const none = [0, 1, 2].map((x) => ({ x, y: x + 5 }));
  check("intersection: parallel curves give none", crossings(parallel, none).length === 0);
  const z = zeroCrossings([0, 1, 2, 3].map((x) => ({ x, y: x - 2 })));
  check("zero crossing: y = x - 2 crosses zero at x = 2", z.length === 1 && near(z[0]!.x, 2, 1e-12), JSON.stringify(z));
  check("interpolation: exact at a sample and between samples", near(interp(up, 2), 2) && near(interp(up, 1.25), 1.25));
  check("interpolation: NaN outside the curve", Number.isNaN(interp(up, 9)));
}

console.log("\n" + passes + " passed, " + failures + " failed");
if (failures > 0) process.exitCode = 1;
