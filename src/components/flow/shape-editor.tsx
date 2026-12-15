/**
 * Shape editor: chord / diameter and ellipse ratio.
 * Airfoil camber / thickness edits live in the Custom shape modal (fractions of chord or .dat upload).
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
  onOpenCustom?: () => void;
};

export function ShapeEditor({ profile, override, chordM, onChord, onOverride, onReset, onOpenCustom }: Props) {
  const isAirfoil = profile.kind === "airfoil";
  const isEllipse = profile.kind === "ellipse";
  const isBluff = profile.kind === "cylinder" || profile.kind === "bluff";
  const body = isAirfoil ? "Chord c" : "Diameter D";
  const ellipseRatio =
    override && override.kind === "ellipse" ? override.axisRatio : Number(profile.params["axis_ratio"] ?? 2);

  const hint = isAirfoil
    ? "Set chord here. Open Custom to edit camber, thickness, or upload a .dat file."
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
      {isAirfoil && onOpenCustom ? (
        <button type="button" className="btn btn-sm" onClick={onOpenCustom} style={{ marginTop: 8 }}>
          Custom airfoil…
        </button>
      ) : null}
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
