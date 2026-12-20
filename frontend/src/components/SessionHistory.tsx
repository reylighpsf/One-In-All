import type { HistoryEntry } from "../types";

interface SessionHistoryProps {
  entries: HistoryEntry[];
  onClear: () => void;
}

export function SessionHistory({ entries, onClear }: SessionHistoryProps) {
  return (
    <section className="panel-box" aria-label="Riwayat sesi lokal">
      <div className="history-header">
        <h2>Riwayat Sesi Lokal</h2>
        {entries.length > 0 && (
          <button type="button" className="btn-link" onClick={onClear}>
            Hapus Riwayat
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="history-empty">
          <p>
            Belum ada berkas atau media yang diproses di sesi ini. Hasil sementara hanya tersimpan di browser Anda.
          </p>
        </div>
      ) : (
        <ul className="history-list">
          {entries.map((item) => (
            <li key={item.id} className="history-item">
              <span>
                <strong>{item.label}</strong> ({item.mode})
              </span>
              <span className="mono">{item.time}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
