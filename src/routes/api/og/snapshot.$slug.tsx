import { createFileRoute } from "@tanstack/react-router";

const SNAPSHOT_SLUGS = new Set([
  "home",
  "about",
  "apod",
  "launches",
  "sky",
  "tracker",
  "satellite",
  "weather",
  "conditions",
  "neo",
  "deepspace",
  "mars",
  "roman",
  "flow",
  "intelligence",
  "reading-list",
  "privacy",
  "terms",
  "deepspace-sun",
  "deepspace-mercury",
  "deepspace-venus",
  "deepspace-earth",
  "deepspace-mars",
  "deepspace-jupiter",
  "deepspace-saturn",
  "deepspace-uranus",
  "deepspace-neptune",
  "deepspace-voyager1",
  "deepspace-voyager2",
  "deepspace-newhorizons",
  "deepspace-parkersolarprobe",
  "deepspace-jwst",
  "deepspace-roman",
  "deepspace-juno",
]);

export const Route = createFileRoute("/api/og/snapshot/$slug")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!SNAPSHOT_SLUGS.has(params.slug)) {
          return new Response("Snapshot not found", { status: 404 });
        }

        const snapshotUrl = new URL(
          `https://github.com/benyyeks/Stellun/releases/download/og-snapshots/${params.slug}.jpg`,
        );
        const upstream = await fetch(snapshotUrl, { redirect: "follow" });
        if (!upstream.ok || !upstream.body) {
          return new Response("Snapshot is not available yet", {
            status: 503,
            headers: { "cache-control": "no-store" },
          });
        }

        return new Response(upstream.body, {
          headers: {
            "content-type": "image/jpeg",
            "cache-control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
