/**
 * Built-in shapes: the reference (default) presets.
 * They are frozen. Edits never change these objects; they create a separate copy (customiseAirfoil).
 * Pure module: no database client, so tests can import it.
 */
import type { FlowProfile } from "./types";

const RAW_PRESETS: FlowProfile[] = [
  {
    id: "naca-0012",
    slug: "naca-0012",
    name: "NACA 0012",
    kind: "airfoil",
    family: "NACA 4-digit",
    description: "Symmetric 12% thick airfoil. Good baseline for linear Cl–α checks.",
    params: { naca: "0012", thickness: 0.12, camber: 0, camber_loc: 0 },
    defaultChordM: 1,
    tags: ["airfoil", "naca", "symmetric"],
    source: "local",
  },
  {
    id: "naca-2412",
    slug: "naca-2412",
    name: "NACA 2412",
    kind: "airfoil",
    family: "NACA 4-digit",
    description: "Cambered 12% thick section. Common training airfoil.",
    params: { naca: "2412", thickness: 0.12, camber: 0.02, camber_loc: 0.4 },
    defaultChordM: 1,
    tags: ["airfoil", "naca", "cambered"],
    source: "local",
  },
  {
    id: "naca-4412",
    slug: "naca-4412",
    name: "NACA 4412",
    kind: "airfoil",
    family: "NACA 4-digit",
    description: "Higher camber 12% section for stronger lift at moderate α.",
    params: { naca: "4412", thickness: 0.12, camber: 0.04, camber_loc: 0.4 },
    defaultChordM: 1,
    tags: ["airfoil", "naca", "cambered"],
    source: "local",
  },
  {
    id: "naca-0009",
    slug: "naca-0009",
    name: "NACA 0009",
    kind: "airfoil",
    family: "NACA 4-digit",
    description: "Thin symmetric section. Early stall, low thickness drag.",
    params: { naca: "0009", thickness: 0.09, camber: 0, camber_loc: 0 },
    defaultChordM: 1,
    tags: ["airfoil", "naca", "symmetric"],
    source: "local",
  },
  {
    id: "naca-0015",
    slug: "naca-0015",
    name: "NACA 0015",
    kind: "airfoil",
    family: "NACA 4-digit",
    description: "Thicker symmetric section used on control surfaces and fins.",
    params: { naca: "0015", thickness: 0.15, camber: 0, camber_loc: 0 },
    defaultChordM: 1,
    tags: ["airfoil", "naca", "symmetric"],
    source: "local",
  },
  {
    id: "naca-2415",
    slug: "naca-2415",
    name: "NACA 2415",
    kind: "airfoil",
    family: "NACA 4-digit",
    description: "Cambered 15% section — training contrast to 2412.",
    params: { naca: "2415", thickness: 0.15, camber: 0.02, camber_loc: 0.4 },
    defaultChordM: 1,
    tags: ["airfoil", "naca", "cambered"],
    source: "local",
  },
  {
    id: "naca-6409",
    slug: "naca-6409",
    name: "NACA 6409",
    kind: "airfoil",
    family: "NACA 4-digit",
    description: "High-camber thin section (historical light aircraft).",
    params: { naca: "6409", thickness: 0.09, camber: 0.06, camber_loc: 0.4 },
    defaultChordM: 1,
    tags: ["airfoil", "naca", "cambered"],
    source: "local",
  },
  {
    id: "cylinder",
    slug: "cylinder",
    name: "Circular cylinder",
    kind: "cylinder",
    family: "Canonical",
    description: "Bluff body reference. Expect a large separated wake in real flow.",
    params: { radius_ratio: 0.5 },
    defaultChordM: 1,
    tags: ["bluff", "cylinder"],
    source: "local",
  },
  {
    id: "ellipse-2-1",
    slug: "ellipse-2-1",
    name: "Ellipse 2:1",
    kind: "ellipse",
    family: "Canonical",
    description: "Smooth elongated section. Useful contrast to a circular cylinder.",
    params: { axis_ratio: 2.0 },
    defaultChordM: 1,
    tags: ["ellipse", "smooth"],
    source: "local",
  },
];

function freezePreset(p: FlowProfile): Readonly<FlowProfile> {
  Object.freeze(p.params);
  Object.freeze(p.tags);
  return Object.freeze(p);
}

export const LOCAL_FALLBACKS: readonly Readonly<FlowProfile>[] = RAW_PRESETS.map(freezePreset);

/** A deep copy of a preset, so callers can never mutate the frozen default. */
export function copyPreset(p: FlowProfile): FlowProfile {
  return {
    ...p,
    params: { ...p.params },
    tags: [...p.tags],
    points: p.points ? p.points.map((q) => ({ x: q.x, y: q.y })) : null,
  };
}

/** All built-in shapes as copies. Callers get fresh objects, never the frozen defaults. */
export function localFlowFallbacks(): FlowProfile[] {
  return LOCAL_FALLBACKS.map(copyPreset);
}

/** Allowed ranges for the shape editor. Values outside these are clamped. */
export const EDIT_LIMITS = {
  camber: { min: 0, max: 0.09, step: 0.005 }, // m: maximum camber, fraction of chord (0–9 %)
  camberLoc: { min: 0.1, max: 0.9, step: 0.05 }, // p: position of maximum camber, fraction of chord
  thickness: { min: 0.04, max: 0.3, step: 0.005 }, // t: maximum thickness, fraction of chord (4–30 %)
  chordM: { min: 0.05, max: 10, step: 0.05 }, // chord (airfoil) or diameter (bluff bodies), metres
  axisRatio: { min: 1, max: 4, step: 0.1 }, // ellipse axis ratio
} as const;

export function clampTo(v: number, lim: { min: number; max: number }): number {
  if (!Number.isFinite(v)) return lim.min;
  return Math.min(lim.max, Math.max(lim.min, v));
}

export type AirfoilEdit = { camber: number; camberLoc: number; thickness: number };

/**
 * An edited copy of an airfoil preset. The id ends in "~edited" so the workspace can tell it apart.
 * The default preset object is untouched.
 */
export function customiseAirfoil(base: FlowProfile, edit: AirfoilEdit): FlowProfile {
  const camber = clampTo(edit.camber, EDIT_LIMITS.camber);
  const camberLoc = clampTo(edit.camberLoc, EDIT_LIMITS.camberLoc);
  const thickness = clampTo(edit.thickness, EDIT_LIMITS.thickness);
  return {
    ...copyPreset(base),
    id: `${base.id}~edited`,
    slug: `${base.slug}-edited`,
    name: `${base.name} (edited)`,
    description: "Edited copy of the default shape. The default preset is unchanged.",
    source: "manual",
    params: { ...base.params, naca: "custom", camber, camber_loc: camberLoc, thickness },
  };
}

/** The same for an ellipse, whose only shape parameter is the axis ratio. */
export function customiseEllipse(base: FlowProfile, axisRatio: number): FlowProfile {
  const ratio = clampTo(axisRatio, EDIT_LIMITS.axisRatio);
  return {
    ...copyPreset(base),
    id: `${base.id}~edited`,
    slug: `${base.slug}-edited`,
    name: `${base.name} (edited)`,
    description: "Edited copy of the default shape. The default preset is unchanged.",
    source: "manual",
    params: { ...base.params, axis_ratio: ratio },
  };
}

export function isEditedShape(p: FlowProfile): boolean {
  return p.id.endsWith("~edited");
}
