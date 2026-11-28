import { Notice } from "@/components/ui/Notice";
import { Tag } from "@/components/ui/Tag";
import { cn } from "@/lib/utils/cn";
import type { Concept } from "../concepts";

/** Concept Card (Figma 13:1303): flat display card per supported concept. */
export function ConceptCard({ concept, className }: { concept: Concept; className?: string }) {
  const { card } = concept;
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-s border border-depth-line-strong bg-depth-base p-6",
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div className="type-label-m flex flex-col gap-0.5">
          <span className="text-on-depth-primary">{concept.name.replace(" around charges", "")}</span>
          <span className="text-on-depth-muted">{concept.subject}</span>
        </div>
        <Tag tone="signal">{concept.renderer.toUpperCase()}</Tag>
      </div>
      <div className="flex flex-col gap-1">
        <p className="type-data-l text-on-depth-primary">{card.relation}</p>
        <p className="type-body-s text-on-depth-muted">{card.relationCaption}</p>
      </div>
      <dl className="grid grid-cols-2 gap-2">
        {card.tiles.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col gap-1 rounded-s border border-on-depth-primary p-3">
            <dt className="type-label-m text-on-depth-muted">{label}</dt>
            <dd className="type-data-m text-on-depth-primary">{value}</dd>
          </div>
        ))}
      </dl>
      <Notice type="warning" surface="depth">
        {card.limitation}
      </Notice>
    </div>
  );
}
