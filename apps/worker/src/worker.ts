import path from "node:path";
import { pathToFileURL } from "node:url";
import { DEFAULT_RETENTION_MINUTES } from "../../../packages/shared/src/index.ts";
import { purgeExpiredArtifacts } from "./jobs/cleanup.cron.ts";

export function startWorkerLoop(): NodeJS.Timeout {
  const baseDir = path.resolve(process.env.TEMP_STORAGE_DIR || "./tmp-storage");
  const retentionMinutes = Number(process.env.RETENTION_MINUTES) || DEFAULT_RETENTION_MINUTES;

  const runCleanup = async () => {
    const removed = await purgeExpiredArtifacts(baseDir, retentionMinutes);
    if (removed > 0) {
      console.log(`Cleanup removed ${removed} expired temp directories.`);
    }
  };

  void runCleanup();
  return setInterval(runCleanup, 60_000);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startWorkerLoop();
  console.log("One-In-All Worker cleanup & processor loop ready.");
}
