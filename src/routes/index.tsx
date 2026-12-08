import { createFileRoute } from "@tanstack/react-router";
import { VanishWorkspace } from "@/components/vanish-workspace";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "VanishCam Studio — Webcam Effects Workspace" },
    { name: "description", content: "Your private webcam effects studio. Explore 13 effects, gesture triggers and local virtual camera output for Windows." },
    { property: "og:title", content: "VanishCam Studio — Webcam Effects Workspace" },
    { property: "og:description", content: "A little webcam magic. Anime, digital and elemental effects, processed on your device." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

// IMPORTANT: Replace this placeholder. See ./README.md for routing conventions.
function Index() {
  return <VanishWorkspace />;
}
