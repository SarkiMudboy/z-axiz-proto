/**
 * Inngest serve endpoint (PRD §11.10, §12.3). Internal: called only by Inngest
 * and verified with the signing key. Not part of the public v1 API.
 */
import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { generateVisualization } from "@/inngest/functions/generate-visualization";

// The signing key is read from INNGEST_SIGNING_KEY (PRD §12.3); not needed in
// local dev against the Inngest Dev Server.
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [generateVisualization],
});
