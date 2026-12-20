import { mkdir, writeFile, readFile, rm } from "node:fs/promises";
import path from "node:path";

export interface StoredArtifact {
  filePath: string;
  fileName: string;
  expiresAtIso: string;
}

export class TempStorageService {
  private readonly baseDir: string;
  private readonly retentionMinutes: number;

  constructor(baseDir: string, retentionMinutes: number) {
    this.baseDir = baseDir;
    this.retentionMinutes = retentionMinutes;
  }

  async saveArtifact(jobId: string, fileName: string, bytes: Uint8Array): Promise<StoredArtifact> {
    const safeName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, "_");
    const jobDir = path.join(this.baseDir, jobId);
    await mkdir(jobDir, { recursive: true });
    const filePath = path.join(jobDir, safeName);
    await writeFile(filePath, bytes);
    const expiresAtIso = new Date(Date.now() + this.retentionMinutes * 60_000).toISOString();
    return { filePath, fileName: safeName, expiresAtIso };
  }

  async readArtifact(filePath: string): Promise<Buffer> {
    return readFile(filePath);
  }

  async removeJobDir(jobId: string): Promise<void> {
    const jobDir = path.join(this.baseDir, jobId);
    await rm(jobDir, { recursive: true, force: true });
  }
}
