export function PolicySection() {
  return (
    <section id="ketentuan" className="policy-grid" aria-label="Privasi dan batas sistem">
      <article className="panel-box policy-card">
        <h2>Pemisahan Lokasi Pemrosesan</h2>
        <p>
          Operasi struktur PDF ringan berjalan di browser Anda tanpa unggah berkas. Konversi Word dan pengunduhan media Instagram publik berjalan di backend Rust terisolasi.
        </p>
      </article>
      <article className="panel-box policy-card">
        <h2>Penghapusan Otomatis &amp; Hak Cipta</h2>
        <p>
          Berkas sementara di server dihapus otomatis setelah 15 sampai 30 menit [Kebijakan Awal]. Pengunduhan media hanya mendukung konten publik dan hak cipta tetap milik kreator asli.
        </p>
      </article>
    </section>
  );
}
