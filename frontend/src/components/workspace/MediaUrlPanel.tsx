import type { FormEvent } from "react";
import type { MediaInspectResponse } from "../../types";

interface MediaUrlFormProps {
  urlInput: string;
  onChangeUrl: (nextUrl: string) => void;
  onSubmit: (event: FormEvent) => void;
}

export function MediaUrlForm({ urlInput, onChangeUrl, onSubmit }: MediaUrlFormProps) {
  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="url-input" className="field-label">
        Tempel tautan Instagram publik (Reels, Video, atau Post)
      </label>
      <div className="url-input-row">
        <input
          id="url-input"
          type="url"
          className="text-input mono-input"
          placeholder="https://www.instagram.com/reel/..."
          autoComplete="off"
          inputMode="url"
          value={urlInput}
          onChange={(e) => onChangeUrl(e.target.value)}
        />
        <button type="submit" id="detect-url-btn" className="btn-primary">
          Deteksi Tautan
        </button>
      </div>
    </form>
  );
}

interface MediaReadyCardProps {
  info: MediaInspectResponse;
  selectedFormat: "mp4" | "mp3";
  onChangeFormat: (fmt: "mp4" | "mp3") => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function MediaReadyCard({
  info,
  selectedFormat,
  onChangeFormat,
  onConfirm,
  onCancel,
}: MediaReadyCardProps) {
  return (
    <div className="state-box state-ready">
      <div className="result-grid">
        <div className="media-preview-box">
          <span>[Pratinjau Media]</span>
          <span className="mono">Instagram Publik</span>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p className="state-heading">Tautan terdeteksi dan siap diproses</p>
          <p className="state-desc mono">{info.normalizedUrl}</p>
          <p className="state-desc" style={{ marginTop: "0.35rem" }}>
            {info.notice}
          </p>
          <div className="action-options" role="radiogroup" aria-label="Pilih format media">
            {info.formats.map((opt) => (
              <label key={opt.id} className="option-radio">
                <input
                  type="radio"
                  name="media-format"
                  value={opt.id}
                  checked={selectedFormat === opt.id}
                  onChange={() => onChangeFormat(opt.id)}
                />
                {opt.label}
              </label>
            ))}
          </div>
          <div className="state-actions">
            <button type="button" className="btn-primary" onClick={onConfirm}>
              Siapkan Unduhan
            </button>
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Batal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
