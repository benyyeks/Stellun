import { createFileRoute } from "@tanstack/react-router";
import { FlowWorkspace } from "@/components/flow/flow-workspace";
import { createSeoHead, SEO_IMAGES } from "@/lib/seo";

export const Route = createFileRoute("/flow")({
  head: () =>
    createSeoHead({
      title: "2D Flow Tunnel · STELLUN",
      description:
        "Virtual 2D wind tunnel lab: airfoils and simple bodies, angle of attack, and educational flow inspection inside STELLUN.",
      openGraphDescription:
        "Inspect airfoils and canonical sections in a client-side 2D test section.",
      canonicalPath: "/flow",
      image: SEO_IMAGES.flow,
    }),
  component: FlowPage,
});

function FlowPage() {
  return (
    <main className="flow-page">
      <FlowWorkspace />
    </main>
  );
}
