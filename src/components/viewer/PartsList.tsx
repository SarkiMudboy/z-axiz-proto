/* eslint-disable @next/next/no-img-element -- small static thumbnail */
import Link from "next/link";
import type { VisualizationSpec, VisualObject } from "@/modules/visualization/specification/schema";
import { cn } from "@/lib/utils/cn";

/**
 * Parts list (Figma Part List Item 40:1334): the text alternative to clicking
 * in the scene. Lists selectable objects in specification order.
 */
export function PartsList({
  parts,
  selectedId,
  onSelect,
  showHeader = true,
}: {
  parts: readonly VisualObject[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  showHeader?: boolean;
}) {
  return (
    <div className="flex flex-col">
      {showHeader && (
        <div className="type-label-m flex h-12 items-center justify-between px-5 text-on-depth-muted">
          <h2>Parts</h2>
          <span>{parts.length}</span>
        </div>
      )}
      <ul aria-label="Parts">
        {parts.map((p, i) => {
          const selected = p.id === selectedId;
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(p.id)}
                className={cn(
                  "focus-ring relative flex h-10 w-full items-center gap-3 pr-4 pl-5 text-left transition-colors duration-120",
                  selected ? "bg-depth-overlay" : "hover:bg-depth-overlay",
                )}
              >
                {selected && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-signal-base" />}
                <span className={cn("type-label-m", selected ? "text-signal-base" : "text-on-depth-muted")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className={cn("type-body-s min-w-0 flex-1 truncate", selected ? "text-on-depth-primary" : "text-on-depth-secondary")}>
                  {p.name}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Source Block (Figma 41:1430): input and interpretation, as an interpretation. */
export function SourceBlock({ spec, templateVersion }: { spec: VisualizationSpec; templateVersion: string }) {
  const { source } = spec.metadata;
  const thumb =
    source.kind === "image" && source.thumbnail_asset_id
      ? spec.assets.find((a) => a.id === source.thumbnail_asset_id && a.kind === "image")
      : undefined;
  const major = templateVersion.split(".")[0];
  return (
    <section aria-labelledby="source-title" className="flex flex-col gap-3 p-5">
      <h2 id="source-title" className="type-label-m text-on-depth-muted">
        Source
      </h2>
      {source.kind === "image" ? (
        <div className="flex items-start gap-2.5">
          {thumb && (
            <div className="flex h-11 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xs bg-paper-base">
              <img src={thumb.ref} alt="" width={42} height={40} />
            </div>
          )}
          <div className="type-body-s flex min-w-0 flex-col gap-0.5">
            <p className="truncate text-on-depth-primary">{source.filename}</p>
            {source.instruction && <p className="text-on-depth-muted">“{source.instruction}”</p>}
          </div>
        </div>
      ) : (
        <div className="type-body-s flex flex-col gap-0.5">
          <p className="text-on-depth-primary">“{source.prompt}”</p>
          {source.kind === "text" && source.instruction && <p className="text-on-depth-muted">“{source.instruction}”</p>}
        </div>
      )}
      <p className="type-body-s text-on-depth-secondary">
        Interpreted as: {spec.metadata.concept} (template v{major})
      </p>
      <Link
        href="/#try"
        className="focus-ring type-body-s self-start rounded-xs text-on-depth-primary underline decoration-on-depth-muted underline-offset-[3px] hover:decoration-on-depth-primary hover:decoration-2"
      >
        Not what you meant? Start again with more context.
      </Link>
    </section>
  );
}
