/* eslint-disable @next/next/no-img-element -- static SVG artwork from Figma */
import { cn } from "@/lib/utils/cn";
import type { Concept } from "../concepts";
import { ConceptCard } from "./ConceptCard";

/**
 * Concept stage (Figma 16:1427, 746 × 640): artwork on the left, concept
 * card on the right. Only the electric-field stage is designed; the engine
 * and pendulum stages reuse library artwork (Engine 3D 28:12466 + Grid Floor
 * 6:526; Illustration/Pendulum 7:129) in the same composition.
 */
export function ConceptStage({ concept, variant }: { concept: Concept; variant: "desktop" | "mobile" }) {
  const desktop = variant === "desktop";
  return (
    <figure
      className={cn(
        "relative overflow-hidden rounded-s border border-depth-line-strong bg-depth-raised",
        desktop ? "aspect-[746/640] w-full" : "aspect-[350/260] w-full",
      )}
    >
      <Artwork concept={concept} desktop={desktop} />
      <figcaption className={cn("type-label-m absolute top-[3.6%] left-[3.1%] text-on-depth-muted", !desktop && "sr-only")}>
        {concept.figure.caption}
      </figcaption>
      {desktop && (
        <ConceptCard
          concept={concept}
          className="absolute top-[33%] left-[47.3%] hidden w-[48.3%] xl:flex"
        />
      )}
    </figure>
  );
}

function Artwork({ concept, desktop }: { concept: Concept; desktop: boolean }) {
  const alt = concept.figure.alt;
  if (concept.id === "electric-field") {
    return (
      <>
        <img
          src={desktop ? "/figures/electric-dipole.svg" : "/figures/electric-dipole-mobile.svg"}
          alt={alt}
          className="absolute inset-0 size-full"
        />
        {desktop && (
          <>
            <span aria-hidden="true" className="type-label-m absolute top-[23%] left-[21.6%] text-on-depth-secondary">
              +q
            </span>
            <span aria-hidden="true" className="type-label-m absolute top-[23%] left-[45.7%] text-on-depth-secondary">
              −q
            </span>
          </>
        )}
      </>
    );
  }
  if (concept.id === "simple-pendulum") {
    return (
      <img
        src="/figures/pendulum-stage.svg"
        alt={alt}
        // Shifted left so the card does not cover the pendulum (desktop).
        className={cn(
          "absolute inset-0 size-full",
          desktop ? "-translate-x-[22.8%]" : "object-cover",
        )}
      />
    );
  }
  return (
    <>
      <img
        src="/figures/grid-floor.svg"
        alt=""
        className="absolute bottom-0 left-1/2 w-[123%] max-w-none -translate-x-1/2"
      />
      <img
        src="/figures/engine-3d.svg"
        alt={alt}
        className={cn(
          "absolute",
          desktop ? "top-[14%] left-[-6%] w-[64%]" : "top-[6%] left-1/2 w-[92%] -translate-x-1/2",
        )}
      />
    </>
  );
}
