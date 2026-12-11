export type LaunchStream = {
  /** External https link. Used whenever the stream cannot play inside STELLUN. */
  url: string;
  /** YouTube embed URL, used inside STELLUN when one exists. */
  embedUrl: string | null;
};

function youtubeEmbed(href: string): string | null {
  try {
    const u = new URL(href);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = u.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}?rel=0`;
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts[0] === "live" || parts[0] === "embed" || parts[0] === "watch") {
        const id2 = parts[1];
        if (id2) return `https://www.youtube.com/embed/${id2}?rel=0`;
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * The stream to show for a launch. Rules:
 *  - A YouTube link is always preferred, because it can play inside STELLUN.
 *  - Any other https link (X, Twitch, a provider page) is used as an external link.
 *  - The window opens 24 hours before the scheduled time and stays open for 7 days after it,
 *    or whenever the provider reports the webcast as live.
 */
export function launchStream(
  videos: unknown,
  net: string,
  nowMs: number,
  webcastLive = false,
): LaunchStream | null {
  const time = new Date(net).getTime();
  if (!Number.isFinite(time)) return null;

  const msToNet = time - nowMs;
  const HOUR = 60 * 60 * 1000;
  const openEarly = 24 * HOUR;
  const openLate = 7 * 24 * HOUR;

  if (!webcastLive && (msToNet > openEarly || msToNet < -openLate)) {
    return null;
  }
  if (!Array.isArray(videos)) return null;

  const sorted = [...videos].sort(
    (a: any, b: any) => (a?.priority ?? 999) - (b?.priority ?? 999),
  );

  let external: LaunchStream | null = null;
  for (const video of sorted) {
    if (typeof video?.url !== "string") continue;
    try {
      const url = new URL(video.url);
      if (url.protocol !== "https:") continue;
      const href = url.href;
      const embed = youtubeEmbed(href);
      if (embed) return { url: href, embedUrl: embed };
      if (!external) external = { url: href, embedUrl: null };
    } catch {
      /* skip bad links */
    }
  }
  return external;
}

/** @deprecated Prefer launchStream() */
export function launchStreamUrl(
  videos: unknown,
  net: string,
  nowMs: number,
  webcastLive = false,
): string | null {
  return launchStream(videos, net, nowMs, webcastLive)?.url ?? null;
}

/** Elapsed time after liftoff: "T+ 02:05" or "T+ 1:02:05". Never negative. */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const p2 = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `T+ ${hrs}:${p2(mins)}:${p2(secs)}` : `T+ ${p2(mins)}:${p2(secs)}`;
}
