/**
 * Cloud-registry data access (server only). Rows are pure-data module/template
 * versions; executable code never lives here. The loader reads published rows
 * to build the merged runtime registry; the publish pipeline inserts them.
 */
import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { registryVersions, type RegistryVersionRow } from "@/server/db/schema";
import { newRegistryVersionId } from "@/server/ids";

export type RegistryKind = RegistryVersionRow["kind"];
export type RegistryStatus = RegistryVersionRow["status"];

/** Every published version, used to build the merged registry snapshot. */
export async function listPublishedVersions(): Promise<RegistryVersionRow[]> {
  return db.select().from(registryVersions).where(eq(registryVersions.status, "published"));
}

export async function getVersion(kind: RegistryKind, artifactId: string, version: string): Promise<RegistryVersionRow | undefined> {
  const [row] = await db
    .select()
    .from(registryVersions)
    .where(and(eq(registryVersions.kind, kind), eq(registryVersions.artifactId, artifactId), eq(registryVersions.version, version)));
  return row;
}

export type CreateRegistryVersion = {
  kind: RegistryKind;
  artifactId: string;
  version: string;
  status?: RegistryStatus;
  manifest: Record<string, unknown>;
  contentHash: string;
  bundleObjectKey?: string;
  fidelity?: string;
  signedAt?: Date;
};

export async function insertVersion(input: CreateRegistryVersion): Promise<RegistryVersionRow> {
  const [row] = await db
    .insert(registryVersions)
    .values({ id: newRegistryVersionId(), ...input })
    .returning();
  return row;
}

export async function updateVersion(
  id: string,
  patch: Partial<Pick<RegistryVersionRow, "status" | "bundleObjectKey" | "signedAt" | "manifest" | "contentHash" | "fidelity">>,
): Promise<void> {
  await db.update(registryVersions).set({ ...patch, updatedAt: new Date() }).where(eq(registryVersions.id, id));
}
