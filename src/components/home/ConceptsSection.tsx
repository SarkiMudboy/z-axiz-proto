import { Section } from "@/components/layout/Section";
import { SectionEyebrow } from "@/components/ui/SectionEyebrow";
import { ConceptExplorer } from "./concepts/ConceptExplorer";

/** §04 Supported concepts (Figma desktop 16:1372, mobile 19:2639). */
export function ConceptsSection() {
  return (
    <Section id="concepts" surface="depth" labelledBy="concepts-title" innerClassName="pt-18 pb-18 lg:py-32">
      <div className="flex flex-col gap-5 lg:max-w-[636px] lg:gap-6">
        <SectionEyebrow index="04" surface="depth">
          Supported concepts
        </SectionEyebrow>
        <h2 id="concepts-title" className="type-display-l-mobile text-on-depth-primary lg:type-display-l">
          A few concepts, done properly.
        </h2>
        <p className="type-body-l-mobile max-w-[600px] text-on-depth-secondary lg:type-body-l">
          While z-axis is a prototype, it covers a small set of physics and mechanics topics. We’d
          rather explain a few things well than many things badly.
        </p>
      </div>
      <ConceptExplorer />
    </Section>
  );
}
