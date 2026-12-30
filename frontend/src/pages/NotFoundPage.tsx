import { AppLink } from "../lib/router";

interface NotFoundPageProps {
  requestedPath: string;
}

export function NotFoundPage({ requestedPath }: NotFoundPageProps) {
  return (
    <section className="omnibox-card" aria-label="Halaman tidak ditemukan">
      <div className="tool-head">
        <div className="tool-meta-row">
          <span className="badge-initial">404</span>
          <span className="mono format-tag">{requestedPath}</span>
        </div>
        <h1>Halaman tidak ditemukan</h1>
        <p>Alamat fitur yang Anda buka belum tersedia atau sudah dipindahkan.</p>
      </div>
      <div className="state-actions">
        <AppLink to="/" className="btn-primary">
          Kembali ke Dashboard Utama
        </AppLink>
      </div>
    </section>
  );
}
