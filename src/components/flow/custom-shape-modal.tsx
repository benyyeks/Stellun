/**
 * Custom shape entry: centered glass modal with two paths —
 * (1) type camber / position / thickness as chord fractions, or (2) upload a .dat file.
 */
import { useEffect, useId, useRef, useState } from "react";
import { EDIT_LIMITS, clampTo, customiseAirfoil } from "@/lib/flow/presets";
import { parseDatCoordinates } from "@/lib/flow/import-dat";
import type { FlowProfile } from "@/lib/flow/types";
import { NumberStepper } from "./number-stepper";

type Props = {
  open: boolean;
  baseProfile: FlowProfile | null;
  chordM: number;
  onClose: () => void;
  onApply: (profile: FlowProfile) => void;
  onChord: (m: number) => void;
};

export function CustomShapeModal({ open, baseProfile, chordM, onClose, onApply, onChord }: Props) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [camber, setCamber] = useState(0);
  const [camberLoc, setCamberLoc] = useState(0.4);
  const [thickness, setThickness] = useState(0.12);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !baseProfile || baseProfile.kind !== "airfoil") return;
    setCamber(Number(baseProfile.params["camber"] ?? 0));
    setCamberLoc(Number(baseProfile.params["camber_loc"] ?? 0.4));
    setThickness(Number(baseProfile.params["thickness"] ?? 0.12));
    setError(null);
  }, [open, baseProfile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const base =
    baseProfile?.kind === "airfoil"
      ? baseProfile
      : null;

  const applyNumbers = () => {
    if (!base) {
      setError("Select an airfoil in the library first, then open Custom to edit it.");
      return;
    }
    const edited = customiseAirfoil(base, {
      camber: clampTo(camber, EDIT_LIMITS.camber),
      camberLoc: clampTo(camberLoc, EDIT_LIMITS.camberLoc),
      thickness: clampTo(thickness, EDIT_LIMITS.thickness),
    });
    onApply(edited);
    onClose();
  };

  const handleFile = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const text = await file.text();
      const profile = parseDatCoordinates(text);
      onApply(profile);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="flow-custom-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="flow-custom-modal glass glass-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="flow-custom-modal-head">
          <div>
            <p className="flow-kicker" style={{ margin: 0 }}>
              Setup
            </p>
            <h2 id={titleId}>Custom shape</h2>
            <p className="flow-note" style={{ margin: "4px 0 0" }}>
              Edit an airfoil with chord-fraction values, or upload a coordinate file.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            Close
          </button>
        </div>

        <div className="flow-custom-grid">
          <section className="flow-custom-card" aria-label="Edit with numbers">
            <div className="flow-custom-card-art" aria-hidden="true">
              <svg viewBox="0 0 220 100" width="100%" height="96">
                <path d="M18 58 L202 58" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" opacity="0.45" />
                <path d="M18 58 L202 58" fill="none" stroke="currentColor" strokeWidth="1.4" />
                <path d="M18 52 L18 64 M202 52 L202 64" fill="none" stroke="currentColor" strokeWidth="1.4" />
                <path d="M18 58 L202 58" fill="none" stroke="currentColor" strokeWidth="1" />
                <path
                  d="M18 58 C38 36 74 22 112 27 C142 30 174 45 202 58 C170 63 142 64 112 61 C74 57 42 56 18 58 Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                />
                <text x="110" y="82" textAnchor="middle" fill="currentColor" fontSize="11" fontFamily="system-ui">Chord c</text>
              </svg>
            </div>
            <h3>Numbers</h3>
            <p className="flow-meta">Preview: NACA 0012</p>
            <p className="flow-note">
              Values are <strong>fractions of chord</strong> (not percent). Example: thickness{" "}
              <span className="mono">0.12</span> = 12% of chord.
            </p>
            {!base ? (
              <p className="flow-banner" role="status">
                Select an airfoil in the library first, then use Custom to edit a copy of it.
              </p>
            ) : (
              <>
                <p className="flow-meta">Base: {base.name}</p>
                <NumberStepper
                  label={<>Chord c ({chordM.toFixed(2)} m)</>}
                  value={chordM}
                  step={EDIT_LIMITS.chordM.step}
                  decimals={2}
                  min={EDIT_LIMITS.chordM.min}
                  max={EDIT_LIMITS.chordM.max}
                  onChange={onChord}
                />
                <NumberStepper
                  label={<>Max camber m (chord fraction, 0–{EDIT_LIMITS.camber.max})</>}
                  value={camber}
                  step={EDIT_LIMITS.camber.step}
                  decimals={3}
                  min={EDIT_LIMITS.camber.min}
                  max={EDIT_LIMITS.camber.max}
                  onChange={setCamber}
                />
                <NumberStepper
                  label={<>Camber position p (chord fraction)</>}
                  value={camberLoc}
                  step={EDIT_LIMITS.camberLoc.step}
                  decimals={2}
                  min={EDIT_LIMITS.camberLoc.min}
                  max={EDIT_LIMITS.camberLoc.max}
                  onChange={setCamberLoc}
                />
                <NumberStepper
                  label={<>Thickness t (chord fraction, {EDIT_LIMITS.thickness.min}–{EDIT_LIMITS.thickness.max})</>}
                  value={thickness}
                  step={EDIT_LIMITS.thickness.step}
                  decimals={3}
                  min={EDIT_LIMITS.thickness.min}
                  max={EDIT_LIMITS.thickness.max}
                  onChange={setThickness}
                />
                <button type="button" className="btn btn-primary" onClick={applyNumbers} style={{ width: "100%", marginTop: 10 }}>
                  Apply edited airfoil
                </button>
              </>
            )}
          </section>

          <section className="flow-custom-card" aria-label="Upload coordinates">
            <h3>Upload</h3>
            <p className="flow-note">
              Selig / Lednicer <span className="mono">.dat</span> or two-column x–y text. Coordinates are
              normalized to unit chord.
            </p>
            <NumberStepper
              label={<>Chord c ({chordM.toFixed(2)} m)</>}
              value={chordM}
              step={EDIT_LIMITS.chordM.step}
              decimals={2}
              min={EDIT_LIMITS.chordM.min}
              max={EDIT_LIMITS.chordM.max}
              onChange={onChord}
            />
            <label className="flow-import-btn" style={{ marginTop: 12 }}>
              <input
                type="file"
                accept=".dat,.txt,.csv,text/plain"
                hidden
                disabled={busy}
                onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
              />
              {busy ? "Reading…" : "Choose .dat file"}
            </label>
          </section>
        </div>

        {error ? (
          <p className="flow-banner" role="alert" style={{ marginTop: 12 }}>
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
