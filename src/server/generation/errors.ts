/**
 * Shared generation failure type (PRD §12.2). Lives apart from the pipeline so
 * both the pipeline and the AI services can raise it without a circular import.
 */
export class GenerationError extends Error {
  constructor(
    readonly category: "unsupported" | "error",
    message: string,
  ) {
    super(message);
    this.name = "GenerationError";
  }
}
