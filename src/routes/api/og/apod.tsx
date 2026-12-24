import { createFileRoute } from "@tanstack/react-router";
import { getAPOD } from "@/lib/rpc/stellun-data.functions";

export const Route = createFileRoute("/api/og/apod")({
  server: {
    handlers: {
      GET: async () => {
        const result = (await getAPOD()) as {
          data?: { hdurl?: string | null; url?: string | null };
        };
        const imageUrl = result.data?.hdurl || result.data?.url;
        if (!imageUrl) {
          return new Response("APOD image unavailable", { status: 503 });
        }

        const image = new URL(imageUrl);
        if (
          image.protocol !== "https:" ||
          !(image.hostname === "nasa.gov" || image.hostname.endsWith(".nasa.gov"))
        ) {
          return new Response("APOD image source is invalid", { status: 502 });
        }

        const upstream = await fetch(image);
        const contentType = upstream.headers.get("content-type") ?? "";
        if (!upstream.ok || !upstream.body || !contentType.startsWith("image/")) {
          return new Response("APOD image fetch failed", { status: 502 });
        }

        // TODO: Resize/compress to a <=500 KB 1200x630 JPEG when an image
        // transformation path is available in the Worker deployment.
        return new Response(upstream.body, {
          headers: {
            "content-type": contentType,
            "cache-control": "public, max-age=3600, s-maxage=3600",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
