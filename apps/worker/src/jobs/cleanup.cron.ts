import { readdir, stat, rm } from "node:fs/promises";
import path from "node:path";

/**
 * Delete temporary job directories older than retentionMinutes.
 */
export async function purgeExpiredArtifacts(
  baseDir: string,
  retentionMinutes: number,
  nowMs: number = Date.now()
): Promise<number> {
  let entries;
  try {
    entries = await readdir(baseDir, { withFileTypes: true });
  } catch {
    return 0;
  }

  const maxAgeMs = retentionMinutes * 60_000;
  let removedCount = 0;

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const fullPath = path.join(baseDir, entry.name);
    const info = await stat(fullPath);
    if (nowMs - info.mtimeMs >= maxAgeMs) {
      await rm(fullPath, { recursive: true, force: true });
      removedCount++;
    }
  }

  return removedCount;
}
