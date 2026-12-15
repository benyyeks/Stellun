/**
 * SVG chart for the flow lab: styled series, markers, nice ticks, the current-angle marker,
 * slope fits and intersections. Drawn at the container's real width so text stays legible on phones.
 * Export embeds the same colours, so PNG and screen match.
 */
import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import {
  AXIS_META,
  decimalsForStep,
  niceTicks,
  type DashStyle,
  type MarkerShape,
  type PlotAxis,
  type PlotSeries,
} from "@/lib/flow/plot-system";
import type { FitResult } from "@/lib/flow/plot-analysis";

export type Overlay =
  | { kind: "fit"; seriesId: string; fit: FitResult; color: string }
  | { kind: "point"; x: number; y: number; tone: "cross" | "zero" };

type Props = {
  title: string;
  xAxis: PlotAxis;
  yAxis: PlotAxis;
  series: PlotSeries[];
  overlays?: Overlay[];
};

const PAPER = "#fbfaf6";
const GRID = "#dcd6c8";
const FRAME = "#8a8475";
const TEXT = "#2a2822";
const MUTED = "#5f5a4d";
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const MIN_W = 300;
const MAX_W = 1100;

const DASH: Record<DashStyle, string | undefined> = {
  solid: undefined,
  dash: "7 5",
  dot: "2 4",
  dashdot: "9 4 2 4",
  longdash: "14 6",
};

function clampWidth(w: number): number {
  if (!Number.isFinite(w) || w <= 0) return 640;
  return Math.round(Math.max(MIN_W, Math.min(MAX_W, w)));
}

function formatTick(v: number, decimals: number): string {
  if (Math.abs(v) >= 100000) return v.toExponential(1);
  const s = v.toFixed(decimals);
  return s === "-0" || s === "-0.0" ? "0" : s;
}

function Marker({ shape, x, y, r, color, fill }: { shape: MarkerShape; x: number; y: number; r: number; color: string; fill: string }) {
  const common = { stroke: color, strokeWidth: 1.6, fill };
  switch (shape) {
    case "square":
      return <rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={1} {...common} />;
    case "triangle":
      return <polygon points={`${x},${y - r * 1.2} ${x + r * 1.1},${y + r * 0.75} ${x - r * 1.1},${y + r * 0.75}`} {...common} />;
    case "diamond":
      return <polygon points={`${x},${y - r * 1.25} ${x + r * 1.25},${y} ${x},${y + r * 1.25} ${x - r * 1.25},${y}`} {...common} />;
    case "cross":
      return <path d={`M ${x - r} ${y - r} L ${x + r} ${y + r} M ${x + r} ${y - r} L ${x - r} ${y + r}`} stroke={color} strokeWidth={2} fill="none" />;
    default:
      return <circle cx={x} cy={y} r={r} {...common} />;
  }
}

export function PlotChart({ title, xAxis, yAxis, series, overlays = [] }: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(640);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const inner = () => {
      const cs = window.getComputedStyle(el);
      return el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    };
    setWidth(clampWidth(inner()));
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setWidth(clampWidth(inner())));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const legendItems = series.map((s) => ({ key: s.id, label: s.label, color: s.color, dash: s.dash, marker: s.marker }));
  const padBase = { l: width < 420 ? 62 : 74, r: 18, b: 58 };
  const plotW = width - padBase.l - padBase.r;
  let legendX = padBase.l + 12;
  let legendRow = 0;
  const legendWidths: { key: string; x: number; y: number; label: string; color: string; dash: DashStyle; marker: MarkerShape }[] = [];
  for (const it of legendItems) {
    const w = 44 + it.label.length * 6.9 + 18;
    if (legendX + w > padBase.l + plotW - 12 && legendX > padBase.l + 12) {
      legendRow += 1;
      legendX = padBase.l + 12;
    }
    legendWidths.push({ key: it.key, x: legendX, y: 18 + legendRow * 22, label: it.label, color: it.color, dash: it.dash, marker: it.marker });
    legendX += w;
  }
  const legendHeight = legendItems.length > 0 ? 28 + (legendRow + 1) * 22 : 16;
  const pad = { ...padBase, t: legendHeight + 16 };
  const h = Math.round(Math.max(320, Math.min(620, width * 0.66 + legendHeight)));
  const plotH = h - pad.t - pad.b;

  const layout = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const s of series) for (const p of s.points) { xs.push(p.x); ys.push(p.y); }
    for (const o of overlays) if (o.kind === "point") { xs.push(o.x); ys.push(o.y); }
    const minX = xs.length ? Math.min(...xs) : 0;
    const maxX = xs.length ? Math.max(...xs) : 1;
    const minY = ys.length ? Math.min(...ys) : 0;
    const maxY = ys.length ? Math.max(...ys) : 1;
    const xt = niceTicks(minX, maxX, width < 420 ? 4 : 6);
    const yt = niceTicks(minY, maxY, 5);
    const invertY = AXIS_META[yAxis].invertY === true;
    const xTo = (x: number) => pad.l + ((x - xt.lo) / (xt.hi - xt.lo || 1)) * plotW;
    const yTo = (y: number) => {
      const f = (y - yt.lo) / (yt.hi - yt.lo || 1);
      return invertY ? pad.t + f * plotH : pad.t + (1 - f) * plotH;
    };
    return { xt, yt, xTo, yTo, empty: xs.length === 0 };
  }, [series, overlays, yAxis, width, plotW, plotH, pad.l, pad.t]);

  const exportPng = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("width", String(width));
    clone.setAttribute("height", String(h));
    clone.setAttribute("viewBox", `0 0 ${width} ${h}`);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const xml = new XMLSerializer().serializeToString(clone);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const a = document.createElement("a");
      a.download = `${title.replace(/\s+/g, "_").toLowerCase()}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const exportCsv = () => {
    const rows = ["series,x,y"];
    for (const s of series) for (const p of s.points) rows.push(`"${s.label}",${p.x},${p.y}`);
    const a = document.createElement("a");
    a.download = `${title.replace(/\s+/g, "_").toLowerCase()}.csv`;
    a.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    a.click();
  };

  const { xt, yt, xTo, yTo, empty } = layout;
  const xDec = decimalsForStep(xt.step);
  const yDec = decimalsForStep(yt.step);
  const usable = series.filter((s) => s.points.length > 0);

  const legend = legendWidths;

  const drawn: ReactElement[] = [];
  const maxMarkers = 40;
  usable.forEach((s) => {
    const d = s.points.map((p, i) => `${i === 0 ? "M" : "L"} ${xTo(p.x).toFixed(2)} ${yTo(p.y).toFixed(2)}`).join(" ");
    drawn.push(
      <path key={`line-${s.id}`} d={d} fill="none" stroke={s.color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={DASH[s.dash]} />,
    );
    const step = Math.max(1, Math.ceil(s.points.length / maxMarkers));
    s.points.forEach((p, i) => {
      if (i % step !== 0) return;
      drawn.push(<Marker key={`m-${s.id}-${i}`} shape={s.marker} x={xTo(p.x)} y={yTo(p.y)} r={3.2} color={s.color} fill={PAPER} />);
    });
  });

  const highlights: ReactElement[] = [];
  const guides: ReactElement[] = [];
  series.forEach((s) => {
    if (s.highlightX === undefined || s.points.length === 0) return;
    const hx = s.highlightX;
    if (hx < xt.lo || hx > xt.hi) return;
    const nearest = s.points.reduce((best, p) => (Math.abs(p.x - hx) < Math.abs(best.x - hx) ? p : best), s.points[0]!);
    highlights.push(
      <g key={`hl-${s.id}`}>
        <circle cx={xTo(nearest.x)} cy={yTo(nearest.y)} r={8} fill={s.color} stroke="#ffffff" strokeWidth={2.5} />
      </g>,
    );
  });
  const firstHighlight = series.find((s) => s.highlightX !== undefined && s.points.length > 0);
  if (firstHighlight && firstHighlight.highlightX !== undefined) {
    const hx = firstHighlight.highlightX;
    if (hx >= xt.lo && hx <= xt.hi) {
      guides.push(
        <g key="guide">
          <line x1={xTo(hx)} x2={xTo(hx)} y1={pad.t} y2={pad.t + plotH} stroke={MUTED} strokeWidth={1.2} strokeDasharray="3 4" />
          <text x={xTo(hx) + 6} y={pad.t + 14} fill={TEXT} fontSize={12} fontFamily={FONT} fontWeight={600}>
            α {hx >= 0 ? "+" : ""}{hx.toFixed(1)}°
          </text>
        </g>,
      );
    }
  }

  const fitLines: ReactElement[] = [];
  overlays.forEach((o, i) => {
    if (o.kind !== "fit") return;
    const { fit } = o;
    const x0 = Math.max(fit.x0, xt.lo);
    const x1 = Math.min(fit.x1, xt.hi);
    if (!(x1 > x0)) return;
    fitLines.push(
      <line key={`fit-${i}`} x1={xTo(x0)} x2={xTo(x1)} y1={yTo(fit.slope * x0 + fit.intercept)} y2={yTo(fit.slope * x1 + fit.intercept)} stroke={o.color} strokeWidth={1.6} strokeDasharray="2 3" />,
    );
  });
  const points: ReactElement[] = [];
  overlays.forEach((o, i) => {
    if (o.kind !== "point") return;
    const cx = xTo(o.x);
    const cy = yTo(o.y);
    if (o.tone === "cross") {
      points.push(
        <polygon key={`pt-${i}`} points={`${cx},${cy - 7} ${cx + 7},${cy} ${cx},${cy + 7} ${cx - 7},${cy}`} fill="#ffffff" stroke={TEXT} strokeWidth={2} />,
      );
    } else {
      points.push(<circle key={`pt-${i}`} cx={cx} cy={cy} r={5} fill="#ffffff" stroke={TEXT} strokeWidth={2} />);
    }
  });

  return (
    <div className="flow-plot-chart" ref={wrapRef}>
      <div className="flow-plot-toolbar">
        <span className="flow-plot-title">{title}</span>
        <div className="flow-plot-export">
          <button type="button" className="btn btn-sm" onClick={exportPng}>Export PNG</button>
          <button type="button" className="btn btn-sm" onClick={exportCsv}>Export CSV</button>
        </div>
      </div>
      <svg ref={svgRef} className="flow-plot-svg" width={width} height={h} viewBox={`0 0 ${width} ${h}`} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
        <rect x={0} y={0} width={width} height={h} fill={PAPER} rx={10} />
        {legend.length > 0 ? (
          <rect
            x={pad.l}
            y={8}
            width={plotW}
            height={legendHeight - 10}
            rx={8}
            fill="#ffffff"
            fillOpacity={0.72}
            stroke={FRAME}
            strokeWidth={1}
          />
        ) : null}
        {!empty &&
          xt.ticks.map((v) => (
            <g key={`xg${v}`}>
              <line x1={xTo(v)} x2={xTo(v)} y1={pad.t} y2={pad.t + plotH} stroke={GRID} strokeWidth={1} />
              <text x={xTo(v)} y={pad.t + plotH + 16} textAnchor="middle" fill={MUTED} fontSize={12} fontFamily={FONT}>
                {formatTick(v, xDec)}
              </text>
            </g>
          ))}
        {!empty &&
          yt.ticks.map((v) => (
            <g key={`yg${v}`}>
              <line x1={pad.l} x2={pad.l + plotW} y1={yTo(v)} y2={yTo(v)} stroke={GRID} strokeWidth={1} />
              <text x={pad.l - 8} y={yTo(v) + 4} textAnchor="end" fill={MUTED} fontSize={12} fontFamily={FONT}>
                {formatTick(v, yDec)}
              </text>
            </g>
          ))}
        <rect x={pad.l} y={pad.t} width={plotW} height={plotH} fill="none" stroke={FRAME} strokeWidth={1.2} />
        <text x={pad.l + plotW / 2} y={h - 8} textAnchor="middle" fill={TEXT} fontSize={13} fontFamily={FONT}>
          {AXIS_META[xAxis].label}
          {AXIS_META[xAxis].unit ? ` (${AXIS_META[xAxis].unit})` : ""}
        </text>
        <text x={16} y={pad.t + plotH / 2} textAnchor="middle" fill={TEXT} fontSize={13} fontFamily={FONT} transform={`rotate(-90 16 ${pad.t + plotH / 2})`}>
          {AXIS_META[yAxis].label}
        </text>
        {guides}
        {drawn}
        {fitLines}
        {highlights}
        {points}
        {legend.map((it) => (
          <g key={`leg-${it.key}`} transform={`translate(${it.x}, ${it.y})`}>
            <line x1={0} x2={28} y1={0} y2={0} stroke={it.color} strokeWidth={2.4} strokeDasharray={DASH[it.dash]} />
            <Marker shape={it.marker} x={14} y={0} r={3} color={it.color} fill={PAPER} />
            <text x={36} y={4} fill={TEXT} fontSize={12.5} fontFamily={FONT}>{it.label}</text>
          </g>
        ))}
        {empty || usable.length === 0 ? (
          <text x={pad.l + plotW / 2} y={pad.t + plotH / 2} textAnchor="middle" fill={MUTED} fontSize={13} fontFamily={FONT}>
            No data to plot for this shape and axis pair.
          </text>
        ) : null}
      </svg>
    </div>
  );
}
