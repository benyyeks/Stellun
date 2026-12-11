/**
 * Flow profile catalog: Supabase public.flow_profiles, with local fallbacks
 * so the lab works before the table is filled or if the network fails.
 */
import { supabase } from "@/integrations/supabase/client";
import type { FlowKind, FlowProfile, Point2 } from "./types";
import { LOCAL_FALLBACKS, localFlowFallbacks } from "./presets";

export { localFlowFallbacks };



type DbRow = {
  id: string;
  slug: string;
  name: string;
  kind: string;
  family: string | null;
  description: string | null;
  params: Record<string, number | string> | null;
  points: Point2[] | null;
  default_chord_m: number | null;
  tags: string[] | null;
};

function rowToProfile(row: DbRow): FlowProfile | null {
  const kind = row.kind as FlowKind;
  if (!["airfoil", "cylinder", "ellipse", "bluff", "custom"].includes(kind)) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    kind,
    family: row.family,
    description: row.description,
    params: row.params ?? {},
    points: Array.isArray(row.points) ? row.points : null,
    defaultChordM: Number(row.default_chord_m ?? 1) || 1,
    tags: Array.isArray(row.tags) ? row.tags : [],
    source: "catalog",
  };
}

/**
 * Load published catalog rows. On any failure, returns local fallbacks
 * so the workspace still opens.
 */
export async function loadFlowProfiles(): Promise<{
  profiles: FlowProfile[];
  source: "catalog" | "local";
  error?: string;
}> {
  try {
    const query = supabase
      .from("flow_profiles")
      .select(
        "id, slug, name, kind, family, description, params, points, default_chord_m, tags",
      )
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    // Never leave the library on "Loading": after 2.5 seconds, show the built-in shapes instead.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Catalog request timed out")), 2500);
    });
    let result;
    try {
      result = await Promise.race([query, timeout]);
    } finally {
      clearTimeout(timer);
    }
    const { data, error } = result;

    if (error) {
      return {
        profiles: localFlowFallbacks(),
        source: "local",
        error: error.message,
      };
    }
    const rows = (data ?? [])
      .map((r) => rowToProfile(r as DbRow))
      .filter((p): p is FlowProfile => p !== null);

    if (rows.length === 0) {
      return { profiles: localFlowFallbacks(), source: "local" };
    }
    return { profiles: rows, source: "catalog" };
  } catch (e) {
    return {
      profiles: localFlowFallbacks(),
      source: "local",
      error: e instanceof Error ? e.message : "Catalog unavailable",
    };
  }
}


