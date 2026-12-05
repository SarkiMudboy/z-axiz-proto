/**
 * Byte-level upload verification (PRD §20.4, IN-07/IN-08). The declared type,
 * size and extension are never trusted: the stored object is read back and its
 * real format and dimensions are detected from the bytes. Failing checks
 * reject the upload and delete the object.
 */
import "server-only";
import sharp, { type Metadata } from "sharp";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_DIMENSION,
  MAX_UPLOAD_BYTES,
} from "@/server/config/constants";
import { deleteObject, getObjectBytes } from "@/server/storage";
import {
  getUpload,
  markUploadRejected,
  markUploadVerified,
  type VerificationResult,
} from "@/server/repositories/uploads";

export type VerifyOutcome =
  | {
      ok: true;
      result: VerificationResult;
      /** The verified bytes, so callers need not download the object again. */
      bytes: Buffer;
      filename: string;
    }
  | { ok: false; reason: string };

/** sharp's format names → the MIME types we accept. */
const FORMAT_TO_MIME: Record<string, (typeof ACCEPTED_IMAGE_TYPES)[number]> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function verifyUpload(uploadId: string): Promise<VerifyOutcome> {
  const upload = await getUpload(uploadId);
  if (!upload) return { ok: false, reason: "Upload not found." };

  const bytes = await getObjectBytes(upload.objectKey);
  if (!bytes) {
    await markUploadRejected(uploadId);
    return { ok: false, reason: "The uploaded file could not be found in storage." };
  }

  if (bytes.byteLength > MAX_UPLOAD_BYTES) {
    await reject(uploadId, upload.objectKey);
    return { ok: false, reason: "The file is larger than the 10 MB limit." };
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(bytes).metadata();
  } catch {
    await reject(uploadId, upload.objectKey);
    return { ok: false, reason: "The file is not a readable image." };
  }

  const mime = metadata.format ? FORMAT_TO_MIME[metadata.format] : undefined;
  if (!mime) {
    await reject(uploadId, upload.objectKey);
    return { ok: false, reason: "Unsupported image format. Use JPG, PNG or WebP." };
  }

  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (width < 1 || height < 1 || width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    await reject(uploadId, upload.objectKey);
    return { ok: false, reason: `Image dimensions must be under ${MAX_IMAGE_DIMENSION}px on each side.` };
  }

  const result: VerificationResult = { byteSize: bytes.byteLength, detectedType: mime, width, height };
  await markUploadVerified(uploadId, result);
  return { ok: true, result, bytes, filename: upload.filename };
}

async function reject(uploadId: string, objectKey: string): Promise<void> {
  await markUploadRejected(uploadId);
  await deleteObject(objectKey);
}
