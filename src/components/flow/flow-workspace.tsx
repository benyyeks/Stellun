/**
 * 2D wind tunnel page. Four sections, in reading order:
 *   1 Setup     shape library, import, shape parameters
 *   2 Control   angle, speed, air, run
 *   3 Results   tunnel view, telemetry, saved-run comparison
 *   4 Graphs    presets, custom axes, slopes, intersections
 * On wide screens sections 1–2 sit in one column and 3–4 in the other. On phones they stack in this order.
 */
import { useEffect, useMemo, useState } from "react";
import { loadFlowProfiles, localFlowFallbacks } from "@/lib/flow/profiles";
import { clampTo, customiseAirfoil, customiseEllipse, EDIT_LIMITS } from "@/lib/flow/presets";
import { solveFlow } from "@/lib/flow/panel-solver";
import {
  DEFAULT_CONDITIONS,
  reynolds,
  type FlowKind,
  type FlowProfile,
  type SolverOutput,
  type TunnelConditions,
} from "@/lib/flow/types";
import { LibraryPanel } from "./library-panel";
import { EditorPanel } from "./editor-panel";
import { ShapeEditor, type ShapeOverride } from "./shape-editor";
import { RunCompare } from "./run-compare";
import { addRun, makeRunRecord, type AirSettings, type RunRecord } from "@/lib/flow/compare";
import { ImportPanel } from "./import-panel";
import { CustomShapeModal } from "./custom-shape-modal";
import { TunnelCanvas } from "./tunnel-canvas";
import { PlotBuilder } from "./plot-dialog";
import {
  buildCpSeries,
  buildMultiRunCpSeries,
  buildRunCompareSeries,
  buildSweepSeries,
  type PlotAxis,
  type PlotSeries,
  type SweepPoint,
} from "@/lib/flow/plot-system";

type Sweep = { a: number; cl: number; cd: number; cm: number; ld: number; re: number; separated: boolean };

/** Standard grid −8° to 16° in 2° steps. The current angle is added so the marked point is exact. */
const BASE_ALPHAS = Array.from({ length: 13 }, (_, i) => -8 + 2 * i);

function alphaGrid(current: number): number[] {
  const set = new Set<number>(BASE_ALPHAS);
  if (Number.isFinite(current)) set.add(Number(current.toFixed(3)));
  return Array.from(set).sort((a, b) => a - b);
}

/** Coefficients across the angle grid for one shape. Runs after the page has painted. */
function runSweep(profile: FlowProfile, base: TunnelConditions, alphas: number[]): Sweep[] {
  return alphas.map((a) => {
    const o = solveFlow(profile, { ...base, alphaDeg: a }, { withField: false });
    return {
      a,
      cl: o.panel.cl,
      cd: o.panel.cdEstimate,
      cm: o.panel.cm,
      ld: o.panel.ld,
      re: reynolds({ ...base, alphaDeg: a }),
      separated: o.panel.separated,
    };
  });
}

function toSweepPoints(s: Sweep[]): SweepPoint[] {
  return s.map((p) => ({ alpha: p.a, cl: p.cl, cd: p.cd, cm: p.cm, ld: p.ld, re: p.re, separated: p.separated }));
}

const num = (x: number, digits: number) => (Number.isFinite(x) ? x.toFixed(digits) : "—");

export function FlowWorkspace() {
  const [profiles, setProfiles] = useState<FlowProfile[]>([]);
  const [catalogSource, setCatalogSource] = useState<"catalog" | "local">("local");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FlowKind | "all">("all");
  const [selected, setSelected] = useState<FlowProfile | null>(null);
  const [compare, setCompare] = useState<FlowProfile | null>(null);
  const [overrides, setOverrides] = useState<Record<string, ShapeOverride>>({});
  const [conditions, setConditions] = useState<TunnelConditions>(DEFAULT_CONDITIONS);
  const [solution, setSolution] = useState<SolverOutput | null>(null);
  const [solving, setSolving] = useState(false);
  const [solveError, setSolveError] = useState<string | null>(null);
  const [showStreamlines, setShowStreamlines] = useState(false);
  const [visualization, setVisualization] = useState<"smoke" | "particles">("smoke");
  const [zoom, setZoom] = useState(1);
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [air, setAir] = useState<AirSettings>({ altitudeFt: 0, tempC: 15, humidityPct: 0 });
  const [sweepA, setSweepA] = useState<Sweep[]>([]);
  const [sweepB, setSweepB] = useState<Sweep[]>([]);
  const [customOpen, setCustomOpen] = useState(false);

  /** The shape the tunnel uses: the default preset, or its edited copy. The default is never changed. */
  const activeProfile = useMemo<FlowProfile | null>(() => {
    if (!selected) return null;
    const o = overrides[selected.id];
    if (!o) return selected;
    if (o.kind === "airfoil" && selected.kind === "airfoil") return customiseAirfoil(selected, o);
    if (o.kind === "ellipse" && selected.kind === "ellipse") return customiseEllipse(selected, o.axisRatio);
    return selected;
  }, [selected, overrides]);

  const onRun = (next: TunnelConditions, nextAir: AirSettings) => {
    setConditions(next);
    setAir(nextAir);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    window.requestAnimationFrame(() => {
      document.getElementById("flow-tunnel-view")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
  };

  const saveRun = () => {
    if (!activeProfile || !solution) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    // Capture the full α-sweep now so later graphs draw a complete curve for this run
    // (even after the user changes shape, speed, or angle).
    const sweepPoints = toSweepPoints(sweepA);
    setRuns((prev) =>
      addRun(prev, {
        ...makeRunRecord({
          id,
          label: "",
          profileName: activeProfile.name,
          conditions: solution.conditions,
          air,
          solution,
          sweep: sweepPoints,
        }),
        label: `Run ${prev.length + 1}`,
      }),
    );
  };

  useEffect(() => {
    let alive = true;
    void (async () => {
      setLoading(true);
      const res = await loadFlowProfiles();
      if (!alive) return;
      setProfiles(res.profiles);
      setCatalogSource(res.source);
      setLoadError(res.error ?? null);
      setSelected((prev) => prev ?? res.profiles[0] ?? localFlowFallbacks()[0] ?? null);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!activeProfile) {
      setSolution(null);
      return;
    }
    let cancelled = false;
    setSolving(true);
    setSolveError(null);
    const timer = window.setTimeout(() => {
      try {
        const out = solveFlow(activeProfile, conditions);
        if (!cancelled) {
          setSolution(out);
          setSolving(false);
        }
      } catch (e) {
        if (!cancelled) {
          setSolveError(e instanceof Error ? e.message : "Solve failed");
          setSolving(false);
        }
      }
    }, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeProfile, conditions]);

  const re = useMemo(() => reynolds(conditions), [conditions]);
  const sweepAlphas = useMemo(() => alphaGrid(conditions.alphaDeg), [conditions.alphaDeg]);

  // Sweeps solve the panel model many times. They run after paint and are debounced, so controls stay responsive.
  useEffect(() => {
    if (!activeProfile) {
      setSweepA([]);
      return;
    }
    const id = window.setTimeout(() => setSweepA(runSweep(activeProfile, conditions, sweepAlphas)), 250);
    return () => window.clearTimeout(id);
  }, [activeProfile, conditions, sweepAlphas]);

  useEffect(() => {
    if (!compare) {
      setSweepB([]);
      return;
    }
    const id = window.setTimeout(() => setSweepB(runSweep(compare, conditions, sweepAlphas)), 250);
    return () => window.clearTimeout(id);
  }, [compare, conditions, sweepAlphas]);

  const onImport = (p: FlowProfile) => {
    setProfiles((prev) => [p, ...prev.filter((x) => x.id !== p.id)]);
    setSelected(p);
  };

  const resolveSeries = (x: PlotAxis, y: PlotAxis): PlotSeries[] => {
    if (x === "x_c" || y === "x_c" || x === "cp" || y === "cp") {
      // Multi-run pressure: upper + lower for every saved run that stored Cp.
      if (runs.length > 0) {
        const multi = buildMultiRunCpSeries(runs);
        if (multi.length) {
          if (x === "cp" && y === "x_c") {
            return multi.map((s) => ({ ...s, points: s.points.map((p) => ({ x: p.y, y: p.x })) }));
          }
          return multi;
        }
      }
      if (!solution || !activeProfile) return [];
      const series = buildCpSeries(solution.panel.midpoints, solution.panel.cp, activeProfile.name);
      if (x === "cp" && y === "x_c") {
        return series.map((s) => ({ ...s, points: s.points.map((p) => ({ x: p.y, y: p.x })) }));
      }
      return series;
    }
    // Saved runs → one full curve each (Cl–α, polar, …).
    if (runs.length > 0) {
      return buildRunCompareSeries(runs, x, y, 0);
    }
    const sweeps: { id: string; label: string; points: SweepPoint[] }[] = [];
    if (activeProfile && sweepA.length) sweeps.push({ id: "a", label: activeProfile.name, points: toSweepPoints(sweepA) });
    if (compare && sweepB.length) sweeps.push({ id: "b", label: compare.name, points: toSweepPoints(sweepB) });
    return buildSweepSeries(sweeps, x, y, conditions.alphaDeg);
  };

  const setOverride = (o: ShapeOverride) => {
    if (!selected) return;
    setOverrides((prev) => ({ ...prev, [selected.id]: o }));
  };
  const resetOverride = () => {
    if (!selected) return;
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[selected.id];
      return next;
    });
  };
  const setChord = (m: number) => setConditions((prev) => ({ ...prev, chordM: clampTo(m, EDIT_LIMITS.chordM) }));

  const cdReported = !!solution && Number.isFinite(solution.panel.cdEstimate);
  const alphaL0Reported = !!solution && Number.isFinite(solution.panel.alphaL0Deg);


  /** Open Stellun AI with a structured brief of the saved runs for explanation. */
  const analyzeExperiment = () => {
    if (runs.length === 0) return;
    const lines: string[] = [
      "Please analyse this 2D flow-tunnel experiment from STELLUN and write a clear experiment brief.",
      "",
      "Explain what was set up, what changed between runs, what the coefficients show, and what a student should take away. Use plain language first, then the numbers.",
      "",
      `Saved runs: ${runs.length}`,
    ];
    runs.forEach((r, i) => {
      lines.push(
        "",
        `${r.label} — ${r.profileName}`,
        `  α = ${r.alphaDeg.toFixed(1)}°, V∞ = ${r.freestreamMs} m/s, chord = ${r.chordM.toFixed(2)} m`,
        `  Air: ${Math.round(r.air.altitudeFt)} ft, ${r.air.tempC} °C, RH ${r.air.humidityPct}% → ρ = ${r.densityKgM3.toFixed(4)} kg/m³`,
        `  Re = ${r.re > 0 ? r.re.toExponential(3) : "—"}`,
        `  Cl = ${r.cl.toFixed(4)}, Cd = ${Number.isFinite(r.cd) ? r.cd.toFixed(5) : "—"}, L/D = ${Number.isFinite(r.ld) ? r.ld.toFixed(1) : "—"}, Cm(c/4) = ${r.cm.toFixed(4)}`,
        `  Separation flag: ${r.separated ? "Yes (post-stall flow not fully modelled)" : "No"}`,
      );
      if (i > 0) {
        const b = runs[0]!;
        const dCl = r.cl - b.cl;
        const dCd = r.cd - b.cd;
        const dLd = r.ld - b.ld;
        lines.push(
          `  Δ vs ${b.label}: ΔCl = ${dCl >= 0 ? "+" : ""}${dCl.toFixed(4)}, ΔCd = ${dCd >= 0 ? "+" : ""}${dCd.toFixed(5)}, ΔL/D = ${dLd >= 0 ? "+" : ""}${dLd.toFixed(1)}`,
        );
      }
    });
    lines.push(
      "",
      "Write a thorough teaching-style experiment brief. Use ONLY the numbers above — do not invent coefficients, Reynolds numbers, or percentages that are not listed.",
      "Cover all of the following clearly:",
      "1) Setup — shape(s), α, V∞, chord, air properties for each run.",
      "2) What changed between runs — name each change and its effect direction (e.g. higher α → higher Cl until near stall).",
      "3) Per-run readout — for each run state what worked well (e.g. attached flow, high L/D) and what is weaker or concerning (low L/D, separation flag, large |Cm|).",
      "4) Comparison — which run is best for lift, for efficiency (L/D), and for mild pitching moment; say why using the table values.",
      "5) Physical interpretation — boundary layer / pressure / stall intuition appropriate to a 2D panel + Squire–Young educational model.",
      "6) Caveats — inviscid panel limits, post-stall not fully modelled, Cd is an estimate, 2D section vs 3D wing.",
      "Write in clear paragraphs a student can follow. Prefer precision over filler; do not fabricate data.",
    );
    const prompt = lines.join("\n");
    window.dispatchEvent(new CustomEvent("stellun:ask-prefill", { detail: { prompt, open: true } }));
  };

  const scrollToGraphs = () => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    document.getElementById("flow-graphs")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="flow-workspace">
      <header className="flow-hero flow-hero-banner">
        <p className="flow-kicker">Engineering lab</p>
        <h1>2D Flow Tunnel</h1>
        <p className="flow-lead">Set up the shape, control the flow, then read the results and graphs. Each run updates the flow, the boundary layer and the wake.</p>
      </header>

      {loadError ? (
        <p className="flow-banner" role="status">Catalog read failed ({loadError}). Showing local shapes instead.</p>
      ) : null}
      {solveError ? (
        <p className="flow-banner" role="alert">Solver error: {solveError}</p>
      ) : null}

      <div className="flow-layout">
        <div className="flow-col flow-col-controls">
          <section className="flow-section" aria-labelledby="flow-s-setup">
            <div className="flow-section-head">
              <span className="flow-step" aria-hidden="true">1</span>
              <h2 id="flow-s-setup">Setup</h2>
            </div>
            {loading ? (
              <div className="flow-panel"><p className="flow-empty">Loading library…</p></div>
            ) : (
              <LibraryPanel
                profiles={profiles}
                selectedId={selected?.id ?? null}
                compareId={compare?.id ?? null}
                filter={filter}
                catalogSource={catalogSource}
                onFilter={setFilter}
                onSelect={setSelected}
                onCompare={setCompare}
                onCustomOpen={() => setCustomOpen(true)}
              />
            )}
            <ImportPanel onImport={onImport} />
            {selected ? (
              <div className="flow-panel">
                <ShapeEditor
                  profile={selected}
                  override={overrides[selected.id] ?? null}
                  chordM={conditions.chordM}
                  onChord={setChord}
                  onOverride={setOverride}
                  onReset={resetOverride}
                  onOpenCustom={() => setCustomOpen(true)}
                />
              </div>
            ) : null}
          </section>

          <section className="flow-section" aria-labelledby="flow-s-control">
            <div className="flow-section-head">
              <span className="flow-step" aria-hidden="true">2</span>
              <h2 id="flow-s-control">Control</h2>
            </div>
            <EditorPanel
              conditions={conditions}
              onRun={onRun}
              solving={solving}
              hasShape={!!activeProfile}
              visualization={visualization}
              onVisualization={setVisualization}
              showStreamlines={showStreamlines}
              onShowStreamlines={setShowStreamlines}
            />
          </section>
        </div>

        <div className="flow-col flow-col-results">
          <section className="flow-section" aria-labelledby="flow-s-results">
            <div className="flow-section-head">
              <span className="flow-step" aria-hidden="true">3</span>
              <h2 id="flow-s-results">Results</h2>
              <button type="button" className="btn btn-sm flow-section-jump" onClick={scrollToGraphs}>Go to graphs</button>
            </div>

            <div className="flow-main">
              <TunnelCanvas
                solution={solution}
                kind={activeProfile?.kind ?? "airfoil"}
                profileName={activeProfile?.name ?? ""}
                visualization={visualization}
                showStreamlines={showStreamlines}
                zoom={zoom}
                solving={solving}
                caption={
                  activeProfile
                    ? `${activeProfile.name} · α ${conditions.alphaDeg >= 0 ? "+" : ""}${conditions.alphaDeg.toFixed(1)}° · V∞ ${conditions.freestreamMs} m/s${solution?.panel.separated ? " · post-stall flow not modelled" : ""}`
                    : ""
                }
              />
              <div className="flow-zoom">
                <label htmlFor="flow-zoom-range">Zoom <span className="flow-zoom-value">{zoom.toFixed(2)}×</span></label>
                <input id="flow-zoom-range" type="range" min={0.7} max={2.2} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
              </div>

              <div className="flow-telemetry glass glass-card">
                <div className="flow-telemetry-bar">
                  <h3 className="flow-telemetry-title">Aerodynamic telemetry</h3>
                </div>
                {activeProfile && solution ? (
                  <>
                    <dl className="flow-readout flow-readout-kpi">
                      <div>
                        <dt>Cl</dt>
                        <dd className={solution.panel.separated ? "flow-kpi-danger" : "flow-kpi-value"}>{num(solution.panel.cl, 3)}</dd>
                      </div>
                      <div>
                        <dt>Cd</dt>
                        <dd className="flow-kpi-value">{cdReported ? num(solution.panel.cdEstimate, 4) : "not computed"}</dd>
                      </div>
                      <div>
                        <dt>L/D</dt>
                        <dd className="flow-kpi-value">{cdReported ? num(solution.panel.ld, 1) : "—"}</dd>
                      </div>
                      <div>
                        <dt>Cm (c/4)</dt>
                        <dd className="flow-kpi-value">{num(solution.panel.cm, 3)}</dd>
                      </div>
                      <div>
                        <dt>Re</dt>
                        <dd className="flow-kpi-value">{re > 0 ? re.toExponential(2) : "—"}</dd>
                      </div>
                      <div>
                        <dt>α_L0</dt>
                        <dd className="flow-kpi-value">{alphaL0Reported ? `${solution.panel.alphaL0Deg.toFixed(1)}°` : "—"}</dd>
                      </div>
                    </dl>
                    <p className="flow-note">
                      Use <strong>Go to graphs</strong> for Cl–α, the drag polar, Cp, slopes and intersections
                      {compare ? ", including the A/B comparison." : "."}
                    </p>
                    {solution.panel.cdMethod ? <p className="flow-cd-method">{solution.panel.cdMethod}</p> : null}
                  </>
                ) : (
                  <p className="flow-empty">{solving ? "Solving…" : "Select a shape to run the tunnel."}</p>
                )}
              </div>

              <RunCompare
                runs={runs}
                canSave={!!activeProfile && !!solution && !solving}
                onSave={saveRun}
                onRemove={(id) => setRuns((prev) => prev.filter((r) => r.id !== id))}
                onClear={() => setRuns([])}
                onPlot={scrollToGraphs}
                onAnalyze={analyzeExperiment}
              />
            </div>
          </section>

          <section id="flow-graphs" className="flow-section" aria-labelledby="flow-s-graphs">
            <div className="flow-section-head">
              <span className="flow-step" aria-hidden="true">4</span>
              <h2 id="flow-s-graphs">Graphs</h2>
            </div>
            <PlotBuilder resolveSeries={resolveSeries} idle={!activeProfile} />
          </section>
        </div>
      </div>
      <CustomShapeModal
        open={customOpen}
        baseProfile={selected}
        onClose={() => setCustomOpen(false)}
        onApply={(p) => {
          onImport(p);
          if (p.id.endsWith("~edited") && selected) {
            // override already baked into the profile copy
            setOverrides((prev) => {
              const next = { ...prev };
              delete next[selected.id];
              return next;
            });
          }
        }}
      />
    </div>
  );
}
