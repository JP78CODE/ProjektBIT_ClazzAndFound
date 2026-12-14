Design a modern, high-contrast, clean web application UI for "Clazz" — Sistem Manajemen, Peminjaman Ruang Kelas & Smart Lost and Found.
Style: Anti-AI slop, crisp Swiss/editorial utilitarian dashboard, high-contrast palette (pure white/slate-50 background, deep slate-900 typography, sharp 1px borders, clean semantic status indicators).

Core Layout & Navigation:
1. Top Header Bar:
   - Brand title: "Clazz" with subtitle "Manajemen Ruang Kelas & Smart Lost and Found".
   - Primary Navigation Tabs: "Monitoring Ruangan (36)" and "Lost & Found Board".
   - Quick Access Bar: Primary button "Scan QR Pintu" (camera icon) + inline input "Kode Unik (misal: GTIL-101)" + "Akses" button.

2. View 1 — Monitoring Ruangan (3 Gedung, 36 Ruangan):
   - Building Filter Tabs: "Semua Gedung (36)", "JREM - Gedung Merah (12)", "GTIL - Gedung Hijau (12)", "GKB - Gedung Abu-abu (12)".
   - 4-Color Status Legend:
     * Hijau (#16A34A): Kosong & Siap Dipinjam
     * Kuning (#EAB308): Dipesan (Booked Akhir Pekan)
     * Merah (#DC2626): Sedang Dipakai
     * Hitam (#18181B): Kendala / Perbaikan
   - Room Grid grouped by Floor (Lantai 1 to Lantai 6, 2 rooms per floor). Each card shows Room Code (`GTIL-101`), Building & Floor badge, and 4-color status indicator. Cards with status Hitam show a locked state and the `keterangan_hitam` reason.

3. Interactive Booking Modal (On-Site QR / Remote Kode Unik):
   - If Room Status is Hitam: Lock all inputs, display a high-contrast dark alert with `keterangan_hitam`, and show only a "Tutup" button.
   - Otherwise, segmented tabs:
     * Tab A — "Jalur A: KBM (Otomatis)": Input "NIM / Nama Ketua Kelas". Auto-populated read-only card showing Prodi/Kelas (e.g. RKS-A), Mata Kuliah, Dosen Pengampu, Jam Kuliah, and a collapsible/scrollable list of 32 Mahasiswa. Button: "Check-In KBM (Auto-Accept)".
     * Tab B — "Jalur B: Non-KBM (Manual)": Inputs for "Nama Ketua Kelompok", "Daftar Anggota Kelompok", "Tanggal Pemakaian" (note: "Pemesanan jauh-jauh hari hanya diizinkan untuk Sabtu & Minggu"), "Jam Mulai", and "Jam Selesai". Inline error banner if a future weekday (Senin–Jumat) is chosen. Button: "Ajukan Peminjaman (Auto-Accept)".

4. View 2 — Smart Lost & Found Board (Schedule Track & Check):
   - Top CTA button: "+ Lapor Barang Temuan".
   - Report Form Modal: Inputs for "Nama & Ciri Barang" (e.g. Tumbler Hitam), "Lokasi Ruangan" (dropdown GTIL/GKB/JREM), and "Identitas Pelapor & Prodi" (e.g. Mhs TRPL-A).
   - Announcement Cards Grid: Each card displays Item Name, Found Timestamp, Room Location, Reporter (`Pelapor: TRPL-A`), Status Badge (`Tersedia` / `Diklaim`), and a highlighted **Anti-Fraud Verification Box**: `Pengguna Sebelumnya: Prodi RKS-A | 08:00–10:00` (auto-tracked via Schedule Track & Check). Include a "Klaim Barang" button.
