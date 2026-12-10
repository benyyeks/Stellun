// Live STELLUN context and catalogue lookups for Stellun AI. Server only.
// Reads cached feeds and the STELLUN store. Never calls external APIs
// directly, so answers cost no extra API quota.

import { readCachedOnly } from "@/lib/api-cache.server";

/** Current telemetry block, built from cached feeds and the STELLUN store. */
export async function liveContext(): Promise<string> {
  // Supabase and cached feeds only. No live calls from Ask.
  const today = isoDateUTC();
  const weekAgo = new Date();
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);
  const startDonki = isoDateUTC(weekAgo);
  const nowMs = Date.now();

  const emptyLaunch = {
    count: 0,
    next: null,
    previous: null,
    results: [] as {
      name?: string;
      net?: string;
      pad?: { name?: string };
    }[],
  };

  const [iss, kp, launchesCache, xray, neo, mars2020, donki] = await Promise.all([
    readCachedOnly<Record<string, unknown>>("iss-position", { id: "25544" }, 60, {}),
    readCachedOnly<unknown[]>("kp-index", {}, 300, []),
    readCachedOnly<typeof emptyLaunch>("launches", {}, 7200, emptyLaunch),
    readCachedOnly<unknown[]>("xray-flux", {}, 300, []),
    readCachedOnly<{ element_count?: number }>("neo", { start: today }, 43200, {}),
    readCachedOnly<{ images?: { sol?: number; date_taken?: string }[] }>(
      "mars-imagery",
      { mission: "mars2020" },
      7200,
      { images: [] },
    ),
    readCachedOnly<unknown[]>("donki", { start: startDonki }, 14400, []),
  ]);

  let launchResults: { name?: string; net?: string; pad?: { name?: string } }[] = [];
  let launchNote = "";
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("launches")
      .select("raw, net")
      .eq("kind", "upcoming")
      .order("net", { ascending: true })
      .limit(12);
    if (!error && data && data.length > 0) {
      launchResults = data
        .map((r) => r.raw as { name?: string; net?: string; pad?: { name?: string } })
        .filter((raw) => raw && typeof raw.name === "string" && raw.net);
      launchNote = "from STELLUN launches table";
    }
  } catch {
    /* use cache below */
  }
  if (launchResults.length === 0 && Array.isArray(launchesCache.data?.results)) {
    launchResults = launchesCache.data.results;
    launchNote =
      "from STELLUN launch cache" + (launchesCache.isStale ? ", stale" : "");
  }
  launchResults = launchResults.filter((L) => {
    const t = Date.parse(String(L.net ?? ""));
    return Number.isFinite(t) && t + 2 * 3600 * 1000 >= nowMs;
  });

  const newsLines: string[] = [];
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cutoff = new Date(Date.now() - 14 * 86400000).toISOString();
    const { data: newsRows } = await supabaseAdmin
      .from("space_news")
      .select("title,news_site,published_at")
      .gte("published_at", cutoff)
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(5);
    if (Array.isArray(newsRows) && newsRows.length > 0) {
      newsLines.push("Recent space news headlines (from STELLUN store):");
      for (const n of newsRows) {
        if (n?.title) {
          newsLines.push(
            "- " +
              n.title +
              (n.news_site ? " (" + n.news_site + ")" : "") +
              (n.published_at ? " · " + n.published_at : ""),
          );
        }
      }
    }
  } catch {
    /* optional */
  }

  const lines: string[] = [
    "Current UTC time: " + new Date().toISOString(),
    "Live STELLUN telemetry for this answer (from STELLUN store only). Prefer these figures over training memory.",
  ];

  const d = iss.data as {
    latitude?: number;
    longitude?: number;
    altitude?: number;
    velocity?: number;
  };
  if (typeof d?.latitude === "number" && typeof d?.longitude === "number") {
    lines.push(
      "ISS (NORAD 25544)" +
        (iss.isStale ? " [stale cache]" : "") +
        ": latitude " +
        d.latitude.toFixed(2) +
        ", longitude " +
        d.longitude.toFixed(2) +
        (typeof d.altitude === "number" ? ", altitude " + d.altitude.toFixed(0) + " km" : "") +
        (typeof d.velocity === "number" ? ", speed " + d.velocity.toFixed(2) + " km/s" : ""),
    );
  }

  if (Array.isArray(kp.data) && kp.data.length > 1) {
    const rows = (kp.data as unknown[][]).slice(1);
    const last = rows[rows.length - 1];
    if (Array.isArray(last) && last.length >= 2) {
      lines.push(
        "Latest NOAA planetary Kp index (cached): " +
          last[1] +
          " (observed " +
          last[0] +
          ")" +
          (kp.isStale ? " [stale]" : ""),
      );
    }
  }

  if (launchResults.length > 0) {
    lines.push("Next orbital launches (" + launchNote + "):");
    for (const L of launchResults.slice(0, 5)) {
      if (L?.name && L?.net) {
        const pad =
          typeof L.pad === "object" && L.pad && L.pad.name ? String(L.pad.name) : "";
        lines.push("- " + L.name + " at " + L.net + " UTC" + (pad ? " from " + pad : ""));
      }
    }
  } else {
    lines.push(
      "Next orbital launches: none in STELLUN store right now (table/cache empty or all past NET).",
    );
  }

  if (Array.isArray(xray.data) && xray.data.length > 0) {
    const list = xray.data as { flux?: string | number; energy?: string; time_tag?: string }[];
    const last = list[list.length - 1];
    lines.push(
      "GOES X-ray flux (cached, last point): " +
        (last?.flux != null ? String(last.flux) : "n/a") +
        (last?.time_tag ? " at " + last.time_tag : "") +
        (xray.isStale ? " [stale]" : ""),
    );
  }

  if (Array.isArray(donki.data) && donki.data.length > 0) {
    lines.push(
      "Space weather alerts/notifications in cache: " +
        donki.data.length +
        " item(s)" +
        (donki.isStale ? " [stale]" : "") +
        ".",
    );
  }

  const marsImgs = mars2020.data?.images;
  const marsImg = Array.isArray(marsImgs) ? marsImgs[0] : undefined;
  if (marsImg && typeof marsImg.sol === "number") {
    lines.push(
      "Perseverance (Mars 2020) latest cached raw frame: sol " +
        marsImg.sol +
        (marsImg.date_taken ? " · " + marsImg.date_taken : "") +
        " · Jezero Crater",
    );
  }

  if (typeof neo.data?.element_count === "number") {
    lines.push(
      "NASA NEO feed (cached): " +
        neo.data.element_count +
        " close-approach objects in the window starting " +
        today +
        ".",
    );
  }

  lines.push(...newsLines);
  return lines.join("\n");
}

function isoDateUTC(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

/** Facts about one catalogue object from Supabase only (never CelesTrak). */
export async function objectContextFromNorad(noradId: string): Promise<string> {
  const norad = String(noradId).replace(/^0+/, "") || noradId;
  if (!/^\d{1,6}$/.test(norad)) return "";

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const matchId = (r: any) => {
      const id = String(r?.NORAD_CAT_ID ?? r?.OBJECT_ID ?? r?.noradId ?? "").replace(/^0+/, "");
      return id === norad;
    };

    let hit: any = null;
    let fetchedAt = "";

    const { data: cacheRow } = await supabaseAdmin
      .from("api_cache")
      .select("payload, fetched_at")
      .eq("cache_key", `satellite:${norad}`)
      .maybeSingle();

    if (cacheRow?.payload) {
      const p = cacheRow.payload;
      hit = Array.isArray(p) ? p[0] : p;
      fetchedAt = cacheRow.fetched_at ?? "";
    }

    if (!hit) {
      const { data: blobs } = await supabaseAdmin
        .from("satellite_catalog_blob")
        .select("payload, fetched_at");
      for (const blob of blobs ?? []) {
        const rows = Array.isArray(blob.payload) ? blob.payload : [];
        const found = rows.find(matchId);
        if (found) {
          hit = found;
          fetchedAt = blob.fetched_at ?? "";
          break;
        }
      }
    }

    if (!hit) {
      const { data: groupCaches } = await supabaseAdmin
        .from("api_cache")
        .select("payload, fetched_at")
        .in("endpoint", ["satellites", "satellites-sso"]);
      for (const row of groupCaches ?? []) {
        const rows = Array.isArray(row.payload) ? row.payload : [];
        const found = rows.find(matchId);
        if (found) {
          hit = found;
          fetchedAt = row.fetched_at ?? "";
          break;
        }
      }
    }

    // Optional SatNOGS community record (may be empty)
    let satnogsLine = "";
    const snRow = await readCachedOnly<any>("satnogs-satellite", { id: norad }, 21600, null);
    if (snRow.data && typeof snRow.data === "object") {
      const s = snRow.data as {
        name?: string;
        names?: string;
        operator?: string;
        countries?: string;
        launched?: string;
        status?: string;
        website?: string;
      };
      const bits = [
        s.name || s.names,
        s.operator ? "operator " + s.operator : "",
        s.countries ? "countries " + s.countries : "",
        s.launched ? "launched " + s.launched : "",
        s.status ? "status " + s.status : "",
      ].filter(Boolean);
      if (bits.length) satnogsLine = "SatNOGS community record: " + bits.join("; ") + ".";
    }

    if (!hit) {
      return [
        "Object under discussion: NORAD " + norad + ".",
        "No orbital element set for this catalog number is stored in STELLUN yet.",
        satnogsLine,
        "Do not invent TLE numbers. You may still give general public background if you know it, and say what is missing from STELLUN storage.",
      ]
        .filter(Boolean)
        .join("\n");
    }

    const name = String(hit.OBJECT_NAME ?? hit.name ?? hit.SATNAME ?? "Unknown");
    const line = (k: string, alt?: string) => {
      const v = hit[k] ?? (alt ? hit[alt] : undefined);
      return v != null && v !== "" ? String(v) : null;
    };

    const facts = [
      "Object under discussion (from STELLUN catalog store, not a live CelesTrak call):",
      "- Name: " + name,
      "- NORAD catalog: " + norad,
      line("OBJECT_TYPE", "objectType") && "- Type: " + line("OBJECT_TYPE", "objectType"),
      line("OBJECT_ID") && "- Object ID: " + line("OBJECT_ID"),
      line("EPOCH", "epoch") && "- Element epoch: " + line("EPOCH", "epoch"),
      line("MEAN_MOTION", "meanMotion") &&
        "- Mean motion (rev/day): " + line("MEAN_MOTION", "meanMotion"),
      line("ECCENTRICITY", "eccentricity") &&
        "- Eccentricity: " + line("ECCENTRICITY", "eccentricity"),
      line("INCLINATION", "inclination") &&
        "- Inclination (deg): " + line("INCLINATION", "inclination"),
      line("RA_OF_ASC_NODE", "raan") && "- RAAN (deg): " + line("RA_OF_ASC_NODE", "raan"),
      line("ARG_OF_PERICENTER", "argPerigee") &&
        "- Arg of perigee (deg): " + line("ARG_OF_PERICENTER", "argPerigee"),
      line("MEAN_ANOMALY", "meanAnomaly") &&
        "- Mean anomaly (deg): " + line("MEAN_ANOMALY", "meanAnomaly"),
      line("BSTAR") && "- BSTAR: " + line("BSTAR"),
      fetchedAt ? "- Catalog row fetched_at: " + fetchedAt : "",
      satnogsLine,
      "Prefer these numbers over training memory for this object. If mission history is not in STELLUN storage, say so clearly.",
    ].filter(Boolean);

    return facts.join("\n");
  } catch (err) {
    console.error("objectContextFromNorad failed:", err);
    return (
      "Object under discussion: NORAD " +
      norad +
      ". STELLUN could not read catalog storage for this id right now."
    );
  }
}
