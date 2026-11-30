/**
 * Request body schemas for the v1 API (PRD §11.10). Field names are snake_case
 * to match the public API and the browser client in
 * `features/generations/client.ts`.
 */
import { z } from "zod";
import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/server/config/constants";

export const UploadRequest = z.object({
  filename: z.string().min(1).max(255),
  content_type: z.enum(ACCEPTED_IMAGE_TYPES),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES),
});
export type UploadRequest = z.infer<typeof UploadRequest>;

const Renderer = z.enum(["auto", "2d", "3d"]);

export const GenerationRequest = z.discriminatedUnion("input_type", [
  z.object({
    input_type: z.literal("image"),
    image_id: z.string().min(1),
    context: z.string().max(500).optional(),
    preferred_renderer: Renderer,
  }),
  z.object({
    input_type: z.literal("text"),
    text: z.string().min(1).max(500),
    context: z.string().max(500).optional(),
    preferred_renderer: Renderer,
  }),
]);
export type GenerationRequest = z.infer<typeof GenerationRequest>;
