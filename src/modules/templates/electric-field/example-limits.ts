import type { VisualizationSpecInput } from "@/modules/visualization/specification/schema";
import { electricFieldExample } from "./example";

/**
 * Hand-authored example of honest coverage (PRD §19 step 6, Journey 6). The
 * request asks for three things; only the field lines can be provided. The
 * other two are reported as unsupported in the viewer instead of being faked
 * or silently dropped. The essential request is provided, so the
 * visualization is still generated.
 */
export const electricFieldLimitsExample: VisualizationSpecInput = {
  ...electricFieldExample,
  id: "example-electric-field-limits",
  title: "Electric field with requests it can't show",
  metadata: {
    ...electricFieldExample.metadata,
    source: {
      kind: "example",
      prompt: "Show the field around two charges with equipotential lines, and let me drag the charges around.",
    },
  },
  request_coverage: [
    {
      request: "the field around two charges",
      essential: true,
      status: "provided",
      capabilities: ["field.lines", "field.arrangements"],
      provided_by: ["electric-field"],
    },
    {
      request: "equipotential lines",
      essential: false,
      status: "unsupported",
      capabilities: ["field.equipotential"],
      explanation: "Equipotential lines can't be shown in this visualization yet.",
    },
    {
      request: "dragging the charges",
      essential: false,
      status: "unsupported",
      capabilities: ["interaction.drag_objects"],
      explanation: "Dragging objects can't be done in this visualization yet. Use the arrangement options instead.",
    },
  ],
};
