import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CanvasState } from "@/components/viewer/CanvasState";
import { CanvasStatePage } from "@/components/viewer/CanvasStatePage";
import { VisualizationViewer } from "@/components/viewer/VisualizationViewer";
import { getVisualization, listVisualizationIds } from "@/features/visualizations/repository";

export function generateStaticParams() {
  return listVisualizationIds().map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/visualizations/[id]">): Promise<Metadata> {
  const { id } = await params;
  const loaded = await getVisualization(id);
  return { title: loaded?.status === "ok" ? `${loaded.spec.title} — z-axis` : "Visualization — z-axis" };
}

/** Visualization viewer (PRD §6.3). */
export default function VisualizationPage({ params }: PageProps<"/visualizations/[id]">) {
  // Params are read inside Suspense so navigation stays instant; the three
  // example IDs are fully prerendered by generateStaticParams.
  return (
    <Suspense fallback={<ViewerFallback />}>
      <Viewer params={params} />
    </Suspense>
  );
}

async function Viewer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loaded = await getVisualization(id);
  if (!loaded) notFound();
  if (loaded.status === "unsupported_version") return <CanvasStatePage state="unsupported_version" />;
  if (loaded.status === "invalid") return <CanvasStatePage state="render_error" />;
  return <VisualizationViewer spec={loaded.spec} templateVersion={loaded.templateVersion} moduleImplKeys={loaded.moduleImplKeys} />;
}

function ViewerFallback() {
  return (
    <div data-surface="depth" className="h-dvh bg-depth-base">
      <CanvasState kind="loading" />
    </div>
  );
}
