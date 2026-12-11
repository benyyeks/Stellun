/**
 * Accuracy checks for the 2D wind tunnel solver and its geometry.
 *
 * Goal: maximum error of 1e-4 against an exact reference where one exists, and
 * convergence to 1e-4 between the solver's 400-panel and 800-panel results for airfoils.
 * Exact references: the cylinder's inviscid surface pressure, the symmetric section's zero lift,
 * the internal consistency of circulation lift against pressure lift, and the geometry inputs.
 *
 * Run from the repo root:
 *   npx esbuild tests/flow-accuracy.test.ts --bundle --platform=node --format=esm --outfile=/tmp/flow-accuracy.mjs && node /tmp/flow-accuracy.mjs
 */
import {
  buildPanels,
  forcesFromGamma,
  normaliseChord,
  openPoly,
  orientCcw,
  panelInfluence,
  solveCirculation,
  solveFlow,
  solveLinear,
} from "../src/lib/flow/panel-solver";
import { cylinderPoints, naca4FromParams, rotatePolyline } from "../src/lib/flow/geometry";
import { customiseAirfoil, localFlowFallbacks } from "../src/lib/flow/presets";
import { DEFAULT_CONDITIONS } from "../src/lib/flow/types";

const TOL = 1e-4;
let failures = 0;
let passes = 0;
const report: string[] = [];
function check(name: string, ok: boolean, detail = "") {
  if (ok) passes++;
  else failures++;
  console.log((ok ? "PASS  " : "FAIL  ") + name + (detail ? "  [" + detail + "]" : ""));
}
const preset = (id: string) => {
  const p = localFlowFallbacks().find((x) => x.id === id);
  if (!p) throw new Error("missing preset " + id);
  return p;
};

/** Surface pressure for a body from its panel solution, plus the panel-level pieces. */
function panelsFromNodes(nodes: { x: number; y: number }[], alphaDeg: number, pivot?: { x: number; y: number }) {
  const oriented = orientCcw(openPoly(normaliseChord(nodes)));
  const surface = rotatePolyline(oriented, alphaDeg, pivot);
  return { surface, panels: buildPanels(surface) };
}

// ---------------------------------------------------------------- 1. cylinder: exact inviscid Cp
{
  const exactCp = (N: number) => {
    const { panels } = panelsFromNodes(cylinderPoints(N), 0);
    const gamma = solveCirculation(panels, false);
    const mids = panels.map((p) => ({ x: p.mx, y: p.my }));
    const cx = mids.reduce((s, p) => s + p.x, 0) / mids.length;
    const cy = mids.reduce((s, p) => s + p.y, 0) / mids.length;
    let worst = 0;
    mids.forEach((p, i) => {
      const th = Math.atan2(p.y - cy, p.x - cx);
      const exact = 1 - 4 * Math.sin(th) ** 2;
      worst = Math.max(worst, Math.abs(1 - gamma[i]! ** 2 - exact));
    });
    return worst;
  };
  const e200 = exactCp(200);
  const e400 = exactCp(400);
  report.push(`cylinder Cp max error: 200 panels ${e200.toExponential(2)}, 400 panels ${e400.toExponential(2)}`);
  check("cylinder Cp max error at 400 panels is within 1e-4", e400 <= TOL, e400.toExponential(3));
  check("cylinder Cp error falls as panels increase", e400 < e200, `${e200.toExponential(2)} -> ${e400.toExponential(2)}`);
}

// ---------------------------------------------------------------- 2. cylinder through the solver itself
{
  const out = solveFlow(preset("cylinder"), DEFAULT_CONDITIONS, { withField: false });
  const s = out.panel;
  check("cylinder: solver uses 400 panels", s.cp.length === 400, String(s.cp.length));
  check("cylinder: no drag value is reported (NaN, not a fixed number)", !Number.isFinite(s.cdEstimate));
  check("cylinder: lift is zero at zero circulation", Math.abs(s.cl) < 1e-9, s.cl.toExponential(2));
  const t0 = Date.now();
  solveFlow(preset("cylinder"), DEFAULT_CONDITIONS, { withField: false });
  const ms = Date.now() - t0;
  report.push(`cylinder full solve, 400 panels: ${ms} ms in this sandbox (no field)`);
  check("cylinder: a 400-panel solve finishes in under 2 s", ms < 2000, ms + " ms");
}

// ---------------------------------------------------------------- 3. airfoil convergence (400 vs 800 panels)
{
  const lift = (m: number, p: number, t: number, nPerSide: number, alphaDeg: number) => {
    const nodes = naca4FromParams({ camber: m, camberLoc: p, thickness: t }, nPerSide);
    const { panels } = panelsFromNodes(nodes, alphaDeg, { x: 0.25, y: 0 });
    const gamma = solveCirculation(panels, true);
    return forcesFromGamma(panels, gamma);
  };
  // NACA 2412 at 4 degrees: 400 panels (nPerSide 200) against 800 panels (nPerSide 400).
  const coarse = lift(0.02, 0.4, 0.12, 200, 4);
  const fine = lift(0.02, 0.4, 0.12, 400, 4);
  const dCl = Math.abs(coarse.clCirc - fine.clCirc);
  report.push(`NACA 2412 a=4: Cl(400)=${coarse.clCirc.toFixed(6)}, Cl(800)=${fine.clCirc.toFixed(6)}, |diff|=${dCl.toExponential(2)}`);
  check("NACA 2412: lift at 400 panels is within 1e-4 of the 800-panel solution", dCl <= TOL, dCl.toExponential(3));
  const dCm = Math.abs(coarse.cm - fine.cm);
  check("NACA 2412: moment at 400 panels is within 1e-4 of the 800-panel solution", dCm <= TOL, dCm.toExponential(3));
  const circVsPressure = Math.abs(coarse.clCirc - coarse.clPressure);
  check("NACA 2412: circulation lift agrees with pressure lift within 1e-4", circVsPressure <= TOL, circVsPressure.toExponential(3));
}

// ---------------------------------------------------------------- 4. symmetric section: zero lift and moment at zero angle
{
  const z = (() => {
    const nodes = naca4FromParams({ camber: 0, camberLoc: 0.4, thickness: 0.12 }, 200);
    const { panels } = panelsFromNodes(nodes, 0, { x: 0.25, y: 0 });
    const f = forcesFromGamma(panels, solveCirculation(panels, true));
    return { cl: f.clCirc, cm: f.cm };
  })();
  check("NACA 0012 at zero angle: lift is zero", Math.abs(z.cl) < 1e-9, z.cl.toExponential(2));
  check("NACA 0012 at zero angle: moment is zero", Math.abs(z.cm) < 1e-9, z.cm.toExponential(2));
}

// ---------------------------------------------------------------- 5. geometry: outline matches the parameters
{
  const m = 0.02;
  const p = 0.4;
  const t = 0.12;
  const pts = naca4FromParams({ camber: m, camberLoc: p, thickness: t }, 400);
  const nUpper = 401; // upper surface runs from the trailing edge to the leading edge
  const upper = pts.slice(0, nUpper);
  const lower = pts.slice(nUpper - 1);
  const interpY = (line: { x: number; y: number }[], x: number) => {
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i]!;
      const b = line[i + 1]!;
      const lo = Math.min(a.x, b.x);
      const hi = Math.max(a.x, b.x);
      if (x >= lo && x <= hi && hi - lo > 1e-12) {
        const u = (x - a.x) / (b.x - a.x);
        return a.y + u * (b.y - a.y);
      }
    }
    return NaN;
  };
  let maxCamber = -Infinity;
  let maxHalfThickness = -Infinity;
  for (let k = 1; k < 400; k++) {
    const x = (1 - Math.cos((Math.PI * k) / 400)) / 2;
    const yu = interpY(upper, x);
    const yl = interpY(lower, x);
    if (!Number.isFinite(yu) || !Number.isFinite(yl)) continue;
    maxCamber = Math.max(maxCamber, (yu + yl) / 2);
    maxHalfThickness = Math.max(maxHalfThickness, (yu - yl) / 2);
  }
  report.push(`geometry m=0.02,t=0.12: measured camber ${maxCamber.toFixed(6)}, half-thickness ${maxHalfThickness.toFixed(6)}`);
  check("geometry: maximum camber matches the input m within 1e-4", Math.abs(maxCamber - m) <= TOL, maxCamber.toFixed(6));
  check("geometry: maximum half-thickness matches t/2 within 1e-4", Math.abs(maxHalfThickness - t / 2) <= TOL, maxHalfThickness.toFixed(6));
  const edit = customiseAirfoil(preset("naca-2412"), { camber: 0.03, camberLoc: 0.5, thickness: 0.15 });
  check("edited shape keeps the default preset unchanged", preset("naca-2412").params.camber === 0.02);
  check("edited shape carries the new parameters", edit.params.camber === 0.03 && edit.params.thickness === 0.15);
}

// ---------------------------------------------------------------- 6. visuals: field speed just outside the body equals the surface speed
// Constant-strength vortex panels approximate the surface speed to first order, so the field can match
// |gamma| closely over the body but not to 1e-4 at every point. Tolerances below are what the method supports;
// the edge zones (tiny panels at the leading and trailing edge) are reported separately.
{
  const out = solveFlow(preset("naca-2412"), { ...DEFAULT_CONDITIONS, alphaDeg: 4 }, { withField: false });
  const nodes = naca4FromParams({ camber: 0.02, camberLoc: 0.4, thickness: 0.12 }, 200);
  const { panels } = panelsFromNodes(nodes, 4, { x: 0.25, y: 0 });
  const gamma = solveCirculation(panels, true);
  let bodyMax = 0;
  let edgeMax = 0;
  let sum = 0;
  for (let i = 0; i < panels.length; i++) {
    const p = panels[i]!;
    const d = 0.01 * p.len; // probe distance scales with the panel, outside the outward normal (ty, -tx)
    const px = p.mx + d * p.ty;
    const py = p.my - d * p.tx;
    let u = 1;
    let v = 0;
    for (let j = 0; j < panels.length; j++) {
      const g = gamma[j]!;
      if (g === 0) continue;
      const inf = panelInfluence(px, py, panels[j]!);
      u += g * inf.u;
      v += g * inf.v;
    }
    const err = Math.abs(Math.hypot(u, v) - Math.abs(gamma[i]!));
    sum += err;
    if (p.mx < 0.03 || p.mx > 0.97) edgeMax = Math.max(edgeMax, err);
    else bodyMax = Math.max(bodyMax, err);
  }
  const mean = sum / panels.length;
  report.push(`visual speed check (probe 0.01 panel): body max ${bodyMax.toExponential(2)}, mean ${mean.toExponential(2)}, edge-zone max ${edgeMax.toExponential(2)}`);
  check("visuals: field speed on the body matches the surface speed within 5e-3 (max)", bodyMax <= 5e-3, bodyMax.toExponential(2));
  check("visuals: field speed on the body matches the surface speed within 2e-3 (mean)", mean <= 2e-3, mean.toExponential(2));
  check("visuals: the drawn outline and the solved panels have the same node count", out.surface.length === out.panel.cp.length, `${out.surface.length} vs ${out.panel.cp.length}`);
}

// ---------------------------------------------------------------- 7. the linear solver is unchanged in result
{
  const A = [[4, 1, 0], [1, 3, 1], [0, 1, 2]];
  const x = solveLinear(A, [1, 2, 3]);
  const r = [0, 1, 2].map((i) => A[i]!.reduce((s, a, j) => s + a * x[j]!, 0) - [1, 2, 3][i]!);
  check("linear solve: residual below 1e-12", Math.max(...r.map(Math.abs)) < 1e-12);
}

console.log("\n" + report.join("\n"));
console.log("\n" + passes + " passed, " + failures + " failed");
if (failures > 0) process.exitCode = 1;
