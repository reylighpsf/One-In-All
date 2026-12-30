import type { StageState } from "../../lib/fileHelpers";

interface StageFeedbackProps {
  stage: StageState;
  emptyTitle?: string;
  emptyDescription?: string;
  onReset: () => void;
}

export function StageFeedback({
  stage,
  emptyTitle = "Siap memproses permintaan Anda",
  emptyDescription = "Masukkan data yang diperlukan di atas untuk memulai.",
  onReset,
}: StageFeedbackProps) {
  return (
    <div aria-live="polite">
      {stage.kind === "empty" && (
        <div className="state-box state-empty">
          <p className="state-heading">{emptyTitle}</p>
          <p className="state-desc">{emptyDescription}</p>
        </div>
      )}

      {stage.kind === "loading" && (
        <div className="state-box state-loading">
          <p className="state-heading">{stage.title}</p>
          <p className="state-desc">{stage.detail}</p>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={stage.progress}
          >
            <div className="progress-fill" style={{ width: `${stage.progress}%` }} />
          </div>
        </div>
      )}

      {stage.kind === "error" && (
        <div className="state-box state-error" role="alert">
          <p className="state-heading">{stage.title}</p>
          <p className="state-desc">{stage.detail}</p>
          <div className="state-actions">
            <button type="button" className="btn-secondary" onClick={onReset}>
              Atur Ulang
            </button>
          </div>
        </div>
      )}

      {stage.kind === "success" && (
        <div className="state-box state-success">
          <p className="state-heading">Pemrosesan selesai</p>
          <p className="state-desc">
            Berkas <span className="mono">{stage.job.outputFileName}</span> siap diunduh dan akan terhapus otomatis dari server.
          </p>
          <div className="state-actions">
            <a
              className="btn-primary"
              href={stage.job.downloadUrl || "#"}
              download={stage.job.outputFileName}
            >
              Unduh {stage.job.outputFileName}
            </a>
            <button type="button" className="btn-secondary" onClick={onReset}>
              Proses Item Lain
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
