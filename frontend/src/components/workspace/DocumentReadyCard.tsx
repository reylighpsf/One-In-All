import type { ReadyDocument } from "../../hooks/useDocumentJob";

interface DocumentChoice {
  id: string;
  label: string;
}

interface DocumentReadyCardProps {
  doc: ReadyDocument;
  choices: DocumentChoice[];
  selectedToolId: string;
  onSelectToolId?: (toolId: string) => void;
  actionLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DocumentReadyCard({
  doc,
  choices,
  selectedToolId,
  onSelectToolId,
  actionLabel = "Konversi Sekarang",
  onConfirm,
  onCancel,
}: DocumentReadyCardProps) {
  return (
    <div className="state-box state-ready">
      <p className="state-heading">Berkas siap diproses: {doc.fileName}</p>
      <p className="state-desc">
        Ukuran: <span className="mono">{doc.sizeLabel}</span>
      </p>

      {choices.length > 0 && (
        <div className="action-options" role="radiogroup" aria-label="Pilih opsi proses">
          {choices.map((choice) => (
            <label key={choice.id} className="option-radio">
              <input
                type="radio"
                name="doc-tool"
                value={choice.id}
                checked={selectedToolId === choice.id}
                onChange={() => onSelectToolId?.(choice.id)}
              />
              {choice.label}
            </label>
          ))}
        </div>
      )}

      <div className="state-actions">
        <button type="button" className="btn-primary" onClick={onConfirm}>
          {actionLabel}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Pilih Ulang
        </button>
      </div>
    </div>
  );
}
