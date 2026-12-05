/**
 * Prepares a verified upload for the model (PRD §5.1): corrects EXIF
 * orientation and scales the image down to MODEL_IMAGE_MAX_EDGE on its longest
 * edge, keeping its format. Never crops, so labels and context survive. The
 * original object in storage is untouched.
 *
 * A smaller image is faster to send and for the model to read.
 */
import "server-only";
import sharp from "sharp";
import { MODEL_IMAGE_MAX_EDGE } from "@/server/config/constants";
import type { AiImage } from "@/server/ai/types";

export async function prepareForModel(bytes: Buffer, mediaType: string): Promise<AiImage> {
  const image = sharp(bytes)
    .rotate()
    .resize({ width: MODEL_IMAGE_MAX_EDGE, height: MODEL_IMAGE_MAX_EDGE, fit: "inside", withoutEnlargement: true });
  const out =
    mediaType === "image/png"
      ? image.png()
      : mediaType === "image/webp"
        ? image.webp({ quality: 90 })
        : image.jpeg({ quality: 90 });
  return { mediaType, dataBase64: (await out.toBuffer()).toString("base64") };
}
