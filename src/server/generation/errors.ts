/**
 * Shared generation failure type (PRD §12.2). Lives apart from the pipeline so
 * both the pipeline and the AI services can raise it without a circular import.
 *
 * `diagnostics` carries the raw AI output and validation errors for a failed
 * generation so failures are investigable after the fact (robustness layer 3,
 * PRD §11.8 point 10, §12.6).
 */
export class GenerationError extends Error {
  constructor(
    readonly category: "unsupported" | "error",
    message: string,
    readonly diagnostics?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "GenerationError";
  }
}
