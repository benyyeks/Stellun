/**
 * Graph section of the flow lab: presets, custom axes, slope fits and intersections.
 * It is inline in the page and updates live. (The file keeps its name; it no longer opens a dialog.)
 */
import { useMemo, useState } from "react";
import {
  AXIS_META,
  PLOT_PRESETS,
  type PlotAxis,
  type PlotPresetId,
  type PlotSeries,
} from "@/lib/flow/plot-system";
import { crossings, linearFit, slopeAllowed, zeroCrossings, type FitResult } from "@/lib/flow/plot-analysis";
import { PlotChart, type Overlay } from "./plot-chart";
import { NumberStepper } from "./number-stepper";

const AXES: PlotAxis[] = ["alpha", "cl", "cd", "cm", "ld", "re", "cp", "x_c"];
const SHORT: Partial<Record<PlotAxis, string>> = { cl: "Cl", cm: "Cm", cd: "Cd", ld: "L/D", re: "Re" };

type Props = {
  resolveSeries: (x: PlotAxis, y: PlotAxis) => PlotSeries[];
  /** Shown when there is no solved shape yet. */
  idle: boolean;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function PlotBuilder({ resolveSeries, idle }: Props) {
  const [presetId, setPresetId] = useState<PlotPresetId>("lift_curve");
  const [xAxis, setXAxis] = useState<PlotAxis>("alpha");
  const [yAxis, setYAxis] = useState<PlotAxis>("cl");
  const [showSlope, setShowSlope] = useState(false);
  const [showCross, setShowCross] = useState(false);
  const [rangeFrom, setRangeFrom] = useState<number | null>(null);
  const [rangeTo, setRangeTo] = useState<number | null>(null);

  const preset = PLOT_PRESETS.find((p) => p.id === presetId) ?? PLOT_PRESETS[0]!;
  const series = useMemo(() => (idle ? [] : resolveSeries(xAxis, yAxis)), [idle, resolveSeries, xAxis, yAxis]);

  const xs = series.flatMap((s) => s.points.map((p) => p.x));
  const dataMin = xs.length ? Math.min(...xs) : 0;
  const dataMax = xs.length ? Math.max(...xs) : 1;
  const defFrom = xAxis === "alpha" ? clamp(-4, dataMin, dataMax) : dataMin;
  const defTo = xAxis === "alpha" ? clamp(6, dataMin, dataMax) : dataMax;
  const fromV = rangeFrom ?? defFrom;
  const toV = rangeTo ?? defTo;

  const onPickPreset = (id: PlotPresetId) => {
    setPresetId(id);
    const p = PLOT_PRESETS.find((x) => x.id === id);
    if (p && id !== "custom") {
      setXAxis(p.x);
      setYAxis(p.y);
    }
    setRangeFrom(null);
    setRangeTo(null);
  };

  const slopeOk = slopeAllowed(xAxis);
  const overlays: Overlay[] = [];
  const notes: string[] = [];
  const unitName = `d${SHORT[yAxis] ?? AXIS_META[yAxis].label}/d${AXIS_META[xAxis].unit === "°" ? "α" : AXIS_META[xAxis].label}`;

  if (showSlope && slopeOk) {
    series.forEach((s) => {
      const fit: FitResult | null = linearFit(s.points, fromV, toV);
      if (fit) {
        overlays.push({ kind: "fit", seriesId: s.id, fit, color: s.color });
        notes.push(
          `${s.label}: ${unitName} = ${fit.slope.toFixed(4)} per ${AXIS_META[xAxis].unit === "°" ? "degree" : "unit"} ` +
            `from ${fromV.toFixed(1)} to ${toV.toFixed(1)} (R² ${fit.r2.toFixed(4)}, ${fit.n} points).`,
        );
      } else {
        notes.push(`${s.label}: not enough points between ${fromV.toFixed(1)} and ${toV.toFixed(1)} for a slope.`);
      }
    });
  }

  if (showCross) {
    if (yAxis === "cl" || yAxis === "cm") {
      series.forEach((s) => {
        zeroCrossings(s.points).forEach((c) => {
          overlays.push({ kind: "point", x: c.x, y: c.y, tone: "zero" });
          notes.push(`${s.label}: ${SHORT[yAxis] ?? yAxis} = 0 at ${AXIS_META[xAxis].label} ${c.x.toFixed(2)}${AXIS_META[xAxis].unit}.`);
        });
      });
    }
    for (let i = 0; i < series.length; i++) {
      for (let j = i + 1; j < series.length; j++) {
        crossings(series[i]!.points, series[j]!.points).forEach((c) => {
          overlays.push({ kind: "point", x: c.x, y: c.y, tone: "cross" });
          notes.push(
            `${series[i]!.label} and ${series[j]!.label} intersect at ${AXIS_META[xAxis].label} ${c.x.toFixed(2)}${AXIS_META[xAxis].unit}, ` +
              `${SHORT[yAxis] ?? AXIS_META[yAxis].label} ${c.y.toFixed(3)}.`,
          );
        });
      }
    }
    if (overlays.every((o) => o.kind !== "point")) notes.push("No intersections or zero crossings in the plotted range.");
  }

  const title =
    presetId === "custom"
      ? `${AXIS_META[yAxis].label} vs ${AXIS_META[xAxis].label}`
      : preset.label;

  return (
    <div className="flow-plot-builder-wrap">
      <div className="flow-plot-builder">
        <label className="flow-field">
          <span>Preset</span>
          <select value={presetId} onChange={(e) => onPickPreset(e.target.value as PlotPresetId)}>
            {PLOT_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>
        <p className="flow-note flow-note-tight">{preset.description}</p>

        <div className="flow-plot-xy">
          <label className="flow-field">
            <span>X axis</span>
            <select value={xAxis} disabled={presetId !== "custom"} onChange={(e) => setXAxis(e.target.value as PlotAxis)}>
              {AXES.map((a) => (
                <option key={a} value={a}>{AXIS_META[a].label}</option>
              ))}
            </select>
          </label>
          <label className="flow-field">
            <span>Y axis</span>
            <select value={yAxis} disabled={presetId !== "custom"} onChange={(e) => setYAxis(e.target.value as PlotAxis)}>
              {AXES.map((a) => (
                <option key={a} value={a}>{AXIS_META[a].label}</option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className="flow-analysis">
          <legend>Analysis</legend>
          <label className="flow-check">
            <input type="checkbox" checked={showSlope} disabled={!slopeOk} onChange={(e) => setShowSlope(e.target.checked)} />
            <span>Slope fit{slopeOk ? "" : " (only against angle of attack)"}</span>
          </label>
          {showSlope && slopeOk ? (
            <div className="flow-range">
              <NumberStepper
                label="From"
                value={fromV}
                step={0.5}
                decimals={1}
                min={dataMin}
                max={toV}
                onChange={(v) => setRangeFrom(v)}
              />
              <NumberStepper
                label="To"
                value={toV}
                step={0.5}
                decimals={1}
                min={fromV}
                max={dataMax}
                onChange={(v) => setRangeTo(v)}
              />
            </div>
          ) : null}
          <label className="flow-check">
            <input type="checkbox" checked={showCross} onChange={(e) => setShowCross(e.target.checked)} />
            <span>Intersections and zero crossings</span>
          </label>
        </fieldset>
      </div>

      {idle ? (
        <p className="flow-empty">Select a shape to build a graph.</p>
      ) : series.every((s) => s.points.length === 0) ? (
        <p className="flow-empty">{preset.id === "drag_polar" || preset.id === "ld_curve" ? "Drag is not computed for this shape, so this graph has no data." : "No data for this shape and axis pair."}</p>
      ) : (
        <div className="flow-plot-chart">
          <PlotChart title={title} xAxis={xAxis} yAxis={yAxis} series={series} overlays={overlays} />
        </div>
      )}

      {notes.length > 0 ? (
        <ul className="flow-plot-notes" aria-label="Analysis results">
          {notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
