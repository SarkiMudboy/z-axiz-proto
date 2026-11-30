/**
 * Upload data access (PRD §20.4). The server owns the object key and the
 * verification lifecycle: pending → verified | rejected, then consumed when a
 * generation uses it. Clients never supply keys, types or ownership.
 */
import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { uploads, type UploadRow } from "@/server/db/schema";
import { newUploadId } from "@/server/ids";

export type CreateUploadInput = {
  filename: string;
  declaredContentType: string;
  declaredSize: number;
  clientHash: string;
};

export async function createUpload(input: CreateUploadInput): Promise<UploadRow> {
  const id = newUploadId();
  const objectKey = `uploads/${id}/original`;
  const [row] = await db
    .insert(uploads)
    .values({
      id,
      objectKey,
      filename: input.filename,
      declaredContentType: input.declaredContentType,
      declaredSize: input.declaredSize,
      clientHash: input.clientHash,
    })
    .returning();
  return row;
}

export async function getUpload(id: string): Promise<UploadRow | undefined> {
  const [row] = await db.select().from(uploads).where(eq(uploads.id, id));
  return row;
}

export type VerificationResult = {
  byteSize: number;
  detectedType: string;
  width: number;
  height: number;
};

export async function markUploadVerified(id: string, result: VerificationResult): Promise<void> {
  await db
    .update(uploads)
    .set({ status: "verified", verifiedAt: new Date(), ...result })
    .where(eq(uploads.id, id));
}

export async function markUploadRejected(id: string): Promise<void> {
  await db.update(uploads).set({ status: "rejected" }).where(eq(uploads.id, id));
}

export async function markUploadConsumed(id: string): Promise<void> {
  await db.update(uploads).set({ status: "consumed" }).where(eq(uploads.id, id));
}
