/**
 * Browser-side client for the generation API (PRD §11.10, §20.4, §20.6).
 *
 * Flow: request a signed upload URL → upload the image directly to object
 * storage → create the generation → poll its status. The route handlers are
 * not implemented yet; until they are, these calls fail and the UI shows its
 * error states.
 */

export type GenerationStage =
  | "upload_received"
  | "understanding"
  | "planning"
  | "building"
  | "checking"
  | "preparing";

export const GENERATION_STAGES: readonly { id: GenerationStage; label: string; detail: string }[] = [
  { id: "upload_received", label: "Upload received", detail: "Upload received." },
  {
    id: "understanding",
    label: "Understanding your input",
    detail: "Understanding your input: finding the concept, its parts and their labels…",
  },
  {
    id: "planning",
    label: "Planning the visualization",
    detail: "Planning the visualization: choosing 2D or 3D and a model built for this concept…",
  },
  {
    id: "building",
    label: "Building the model",
    detail: "Building the model: assembling the parts and how they move together…",
  },
  {
    id: "checking",
    label: "Checking the result",
    detail: "Checking the result: validating the model before it reaches your screen…",
  },
  {
    id: "preparing",
    label: "Preparing the interactive scene",
    detail: "Preparing the interactive scene…",
  },
];

export type GenerationStatus = {
  status: "queued" | "processing" | "completed" | "failed";
  stage: GenerationStage;
  failureCategory?: "unsupported" | "unsupported_capability" | "error";
  /** Student-facing reason, for unsupported_capability only. */
  failureDetail?: string;
  visualizationId?: string;
};

export type GenerationInput =
  | { kind: "image"; file: File; instruction: string; renderer: "auto" | "2d" | "3d" }
  | { kind: "text"; text: string; instruction: string; renderer: "auto" | "2d" | "3d" };

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  return (await res.json()) as T;
}

/** Starts a generation and returns its ID. Throws if any step fails. */
export async function startGeneration(input: GenerationInput): Promise<string> {
  let imageId: string | undefined;

  if (input.kind === "image") {
    const upload = await postJson<{ upload_id: string; upload_url: string }>("/api/v1/uploads", {
      filename: input.file.name,
      content_type: input.file.type,
      size: input.file.size,
    });
    const put = await fetch(upload.upload_url, {
      method: "PUT",
      headers: { "Content-Type": input.file.type },
      body: input.file,
    });
    if (!put.ok) throw new Error(`Upload failed (${put.status})`);
    imageId = upload.upload_id;
  }

  const created = await postJson<{ generation_id: string }>(
    "/api/v1/generations",
    input.kind === "image"
      ? {
          input_type: "image",
          image_id: imageId,
          context: input.instruction || undefined,
          preferred_renderer: input.renderer,
        }
      : {
          input_type: "text",
          text: input.text,
          context: input.instruction || undefined,
          preferred_renderer: input.renderer,
        },
  );
  return created.generation_id;
}

export async function fetchGenerationStatus(id: string, signal?: AbortSignal): Promise<GenerationStatus> {
  const res = await fetch(`/api/v1/generations/${encodeURIComponent(id)}`, { signal });
  if (!res.ok) throw new Error(`Status request responded ${res.status}`);
  const data = (await res.json()) as {
    status: GenerationStatus["status"];
    stage: GenerationStage;
    failure_category?: "unsupported" | "unsupported_capability" | "error";
    failure_detail?: string;
    visualization_id?: string;
  };
  return {
    status: data.status,
    stage: data.stage,
    failureCategory: data.failure_category,
    failureDetail: data.failure_detail,
    visualizationId: data.visualization_id,
  };
}
