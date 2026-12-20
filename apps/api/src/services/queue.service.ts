import crypto from "node:crypto";
import type { JobKind, JobRecord } from "../../../../packages/shared/src/index.ts";

export interface EnqueueInput {
  kind: JobKind;
  toolId: string;
  inputLabel: string;
  outputFileName: string;
  outputMime: string;
  artifactPath?: string;
  expiresAt?: string;
}

/**
 * In-memory job queue for local execution; replace backing store with Redis/BullMQ in production.
 */
export class JobQueueService {
  private readonly jobs = new Map<string, JobRecord>();
  private readonly artifacts = new Map<string, { filePath: string; fileName: string; mime: string }>();

  enqueue(input: EnqueueInput): JobRecord {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const job: JobRecord = {
      id,
      kind: input.kind,
      toolId: input.toolId,
      status: "queued",
      progress: 15,
      inputLabel: input.inputLabel,
      outputFileName: input.outputFileName,
      outputMime: input.outputMime,
      expiresAt: input.expiresAt,
      createdAt: now,
      updatedAt: now,
    };
    this.jobs.set(id, job);
    if (input.artifactPath) {
      this.artifacts.set(id, {
        filePath: input.artifactPath,
        fileName: input.outputFileName,
        mime: input.outputMime,
      });
    }

    // Simulate worker progression in local dev mode when external Redis worker is not attached
    setTimeout(() => {
      const current = this.jobs.get(id);
      if (!current) return;
      current.status = "processing";
      current.progress = 65;
      current.updatedAt = new Date().toISOString();
    }, 80);

    setTimeout(() => {
      const current = this.jobs.get(id);
      if (!current) return;
      current.status = "completed";
      current.progress = 100;
      current.downloadUrl = `/api/jobs/${id}/download`;
      current.updatedAt = new Date().toISOString();
    }, 180);

    return job;
  }

  getJob(id: string): JobRecord | undefined {
    return this.jobs.get(id);
  }

  getArtifact(id: string): { filePath: string; fileName: string; mime: string } | undefined {
    return this.artifacts.get(id);
  }
}
