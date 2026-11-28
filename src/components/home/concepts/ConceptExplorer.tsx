"use client";

import { Fragment, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Tag } from "@/components/ui/Tag";
import { cn } from "@/lib/utils/cn";
import { COMPOSER_ANCHOR } from "@/components/layout/nav";
import {
  CONCEPTS,
  COMPOSER_PREFILL_EVENT,
  type ComposerPrefillDetail,
  type Concept,
  type ConceptId,
} from "../concepts";
import { ConceptCard } from "./ConceptCard";
import { ConceptStage } from "./ConceptStage";

/**
 * Supported-concepts accordion (Figma Accordion Item 13:1209, single-open)
 * with the concept stage beside it (desktop) or inside it (mobile).
 */
export function ConceptExplorer() {
  const baseId = useId();
  const [open, setOpen] = useState<ConceptId | null>("electric-field");
  // The stage keeps showing the last opened concept if all are collapsed.
  const [staged, setStaged] = useState<ConceptId>("electric-field");
  const stagedConcept = CONCEPTS.find((c) => c.id === staged)!;

  const toggle = (id: ConceptId) => {
    setOpen((cur) => (cur === id ? null : id));
    setStaged(id);
  };

  return (
    <div className="mt-8 lg:mt-16 lg:grid lg:grid-cols-[minmax(0,526fr)_minmax(0,746fr)] lg:gap-6">
      <div className="lg:relative lg:after:absolute lg:after:inset-y-0 lg:after:-right-3 lg:after:w-px lg:after:bg-depth-line lg:after:content-['']">
        <div className="border-t border-depth-line">
          {CONCEPTS.map((concept) => (
            <Fragment key={concept.id}>
              <AccordionItem
                concept={concept}
                id={`${baseId}-${concept.id}`}
                expanded={open === concept.id}
                onToggle={() => toggle(concept.id)}
              />
              {/* Mobile: stage + card follow the expanded item (Figma 19:2675). */}
              {open === concept.id && (
                <div className="pb-6 lg:hidden">
                  <ConceptStage concept={concept} variant="mobile" />
                  <ConceptCard concept={concept} className="relative z-10 mx-3 -mt-10" />
                </div>
              )}
            </Fragment>
          ))}
        </div>
        <p className="type-body-s mt-6 text-on-depth-muted">
          Your own diagrams of these concepts work too. A different drawing of a pendulum maps to the
          same model.
        </p>
      </div>

      <div className="hidden lg:block">
        <ConceptStage concept={stagedConcept} variant="desktop" />
        {/* lg–xl: the card is too large to overlay the stage, so it overlaps its lower edge. */}
        <ConceptCard concept={stagedConcept} className="relative z-10 mx-6 -mt-24 xl:hidden" />
      </div>
    </div>
  );
}

function AccordionItem({
  concept,
  id,
  expanded,
  onToggle,
}: {
  concept: Concept;
  id: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  const panelId = `${id}-panel`;
  const buttonId = `${id}-button`;

  return (
    <div className="relative border-b border-depth-line">
      {expanded && <span aria-hidden="true" className="absolute top-0 -bottom-px left-0 w-0.5 bg-signal-base" />}
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggle}
          className={cn(
            "group focus-ring flex w-full items-start gap-4 text-left",
            expanded ? "pt-6 pl-6" : "py-5",
          )}
        >
          <span
            className={cn(
              "type-display-m-mobile min-w-0 flex-1 transition-colors duration-120 ease-out lg:type-display-m",
              expanded ? "text-on-depth-primary" : "text-on-depth-muted group-hover:text-on-depth-primary",
            )}
          >
            {concept.name}
          </span>
          <Tag
            tone={expanded ? "signal" : "outline-depth"}
            className={cn(!expanded && "group-hover:border-on-depth-secondary")}
          >
            {concept.renderer.toUpperCase()}
          </Tag>
          <Icon
            name="chevron-down"
            size={20}
            className={cn(
              "transition-transform duration-240 ease-standard",
              expanded ? "rotate-180 text-on-depth-primary" : "text-on-depth-muted group-hover:text-on-depth-primary",
            )}
          />
        </button>
      </h3>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!expanded}
        className="flex flex-col items-start gap-4 pt-4 pb-7 pl-6"
      >
        <p className="type-body-m text-on-depth-secondary">{concept.description}</p>
        <ul className="flex flex-col gap-2">
          {concept.features.map((f) => (
            <li key={f} className="type-body-s flex items-center gap-3 text-on-depth-secondary">
              <span aria-hidden="true" className="h-px w-3 bg-on-depth-muted" />
              {f}
            </li>
          ))}
        </ul>
        <Button
          href={COMPOSER_ANCHOR}
          variant="secondary"
          surface="depth"
          icon="arrow-right"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent<ComposerPrefillDetail>(COMPOSER_PREFILL_EVENT, {
                detail: { conceptId: concept.id },
              }),
            )
          }
        >
          Try this example
        </Button>
      </div>
    </div>
  );
}
