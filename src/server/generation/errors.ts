/**
 * Shared generation failure type (PRD §12.2). Lives apart from the pipeline so
 * both the pipeline and the AI services can raise it without a circular import.
 *
 * `diagnostics` carries the raw AI output and validation errors for a failed
 * generation so failures are investigable after the fact (robustness layer 3,
 * PRD §11.8 point 10, §12.6).
 *
 * `retryable` separates transient failures (provider outages, timeouts) from
 * permanent ones (unsupported concepts or capabilities, a specification that
 * still fails validation after its bounded corrections). Retrying a permanent
 * failure only repeats expensive model calls and delays the answer.
 */
export type FailureCategory = "unsupported" | "unsupported_capability" | "error";

export class GenerationError extends Error {
  readonly retryable: boolean;

  constructor(
    readonly category: FailureCategory,
    message: string,
    readonly diagnostics?: Record<string, unknown>,
    options: { retryable?: boolean } = {},
  ) {
    super(message);
    this.name = "GenerationError";
    this.retryable = options.retryable ?? category === "error";
  }
}
