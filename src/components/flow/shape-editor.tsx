/**
 * Shape editor: changes the body of the selected default shape. The default preset is never edited;
 * the change is kept as an override, and "Restore default shape" removes it.
 */
import type { FlowProfile } from "@/lib/flow/types";
import { EDIT_LIMITS } from "@/lib/flow/presets";
import { NumberStepper } from "./number-stepper";

export type ShapeOverride =
  | { kind: "airfoil"; camber: number; camberLoc: number; thickness: number }
  | { kind: "ellipse"; axisRatio: number };

type Props = {
  profile: FlowProfile;
  override: ShapeOverride | null;
  chordM: number;
  onChord: (m: number) => void;
  onOverride: (o: ShapeOverride) => void;
  onReset: () => void;
};

const pct = (v: number) => Math.round(v * 1000) / 10;

/** Values the editor shows: the override when present, otherwise the default preset's values. */
export function airfoilValues(profile: FlowProfile, override: ShapeOverride | null) {
  if (override && override.kind === "airfoil") return override;
  return {
    kind: "airfoil" as const,
    camber: Number(profile.params["camber"] ?? 0),
    camberLoc: Number(profile.params["camber_loc"] ?? 0.4),
    thickness: Number(profile.params["thickness"] ?? 0.12),
  };
}

export function ShapeEditor({ profile, override, chordM, onChord, onOverride, onReset }: Props) {
  const isAirfoil = profile.kind === "airfoil";
  const isEllipse = profile.kind === "ellipse";
  const isBluff = profile.kind === "cylinder" || profile.kind === "bluff";
  const body = isAirfoil ? "Chord c" : "Diameter D";
  const air = airfoilValues(profile, override);
  const ellipseRatio =
    override && override.kind === "ellipse" ? override.axisRatio : Number(profile.params["axis_ratio"] ?? 2);

  const hint = isAirfoil
    ? "Change the camber, its position, the thickness and the chord."
    : isEllipse
      ? "Change the axis ratio and the diameter."
      : isBluff
        ? "Change the diameter. Drag is not reported for bluff bodies."
        : "Change the size of this shape.";

  return (
    <div className="flow-shape-editor">
      <div className="flow-panel-head">
        <h3>Shape</h3>
        {override ? <span className="flow-badge">Modified</span> : null}
      </div>
      <p className="flow-note flow-note-tight">{hint}</p>
      <div className="flow-fields">
        <NumberStepper
          label={<>{body} ({chordM.toFixed(2)} m)</>}
          value={chordM}
          step={EDIT_LIMITS.chordM.step}
          decimals={2}
          min={EDIT_LIMITS.chordM.min}
          max={EDIT_LIMITS.chordM.max}
          onChange={onChord}
        />
        {isAirfoil ? (
          <>
            <NumberStepper
              label={<>Max camber m ({pct(air.camber).toFixed(1)}%)</>}
              value={pct(air.camber)}
              step={0.5}
              decimals={1}
              min={0}
              max={9}
              onChange={(v) => onOverride({ kind: "airfoil", camber: v / 100, camberLoc: air.camberLoc, thickness: air.thickness })}
            />
            <NumberStepper
              label={<>Camber position p ({pct(air.camberLoc).toFixed(0)}% c)</>}
              value={pct(air.camberLoc)}
              step={5}
              decimals={0}
              min={10}
              max={90}
              onChange={(v) => onOverride({ kind: "airfoil", camber: air.camber, camberLoc: v / 100, thickness: air.thickness })}
            />
            <NumberStepper
              label={<>Thickness t ({pct(air.thickness).toFixed(1)}% c)</>}
              value={pct(air.thickness)}
              step={0.5}
              decimals={1}
              min={4}
              max={30}
              onChange={(v) => onOverride({ kind: "airfoil", camber: air.camber, camberLoc: air.camberLoc, thickness: v / 100 })}
            />
          </>
        ) : null}
        {isEllipse ? (
          <NumberStepper
            label={<>Axis ratio ({ellipseRatio.toFixed(1)}:1)</>}
            value={ellipseRatio}
            step={EDIT_LIMITS.axisRatio.step}
            decimals={1}
            min={EDIT_LIMITS.axisRatio.min}
            max={EDIT_LIMITS.axisRatio.max}
            onChange={(v) => onOverride({ kind: "ellipse", axisRatio: v })}
          />
        ) : null}
      </div>
      {override ? (
        <button type="button" className="btn btn-sm flow-reset" onClick={onReset}>
          Restore default shape
        </button>
      ) : null}
      <p className="flow-note flow-note-tight">
        The default shape is kept. Changes apply at once to the tunnel, the solver and the graphs.
      </p>
    </div>
  );
}
