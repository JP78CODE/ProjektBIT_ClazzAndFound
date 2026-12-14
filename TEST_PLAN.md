# RENCANA PENGUJIAN BLACK BOX & KEAMANAN DASAR — CLAZZ

## 1. Skenario Pengujian Fungsional (Black Box Testing: TC-01 s.d. TC-06)

| ID Test | Skenario Pengujian | Input Data | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Check-in KBM via Scan QR di Lokasi | Senin 08:00, Scan QR `GTIL-101` (Hijau), pilih **KBM**, isi NIM/Nama Ketua Kelas `RKS-A`. | Data dosen, jam selesai (`10:00`), dan **32 mahasiswa RKS-A** terisi otomatis; status `Accepted`; ruangan berubah menjadi **Merah**. | PASS |
| **TC-02** | Smart Lost & Found (`Schedule Track & Check`) | Senin 10:05 di `GTIL-101`, mahasiswa `TRPL-A` melapor temuan `"Tumbler Hitam"`. | Sistem otomatis melacak sesi `08:00–10:00` dan menampilkan di Board: Penemu `TRPL-A`, Lokasi `GTIL-101`, serta **Pengguna Sebelumnya: Prodi RKS-A**. | PASS |
| **TC-03** | Peminjaman Non-KBM Langsung via Kode Unik | Input Kode Unik `GKB-201` (Hijau), pilih **Non-KBM**, isi Ketua Kelompok, 3 nama anggota, jam selesai `15:30`. | Peminjaman disetujui (`Accepted`), list anggota tersimpan, dan status ruangan berubah menjadi **Merah**. | PASS |
| **TC-04** | Reservasi Jarak Jauh untuk Hari Minggu (Valid) | Pada hari Senin, input Kode Unik `GKB-102`, pilih **Non-KBM**, tanggal pakai **Minggu** pukul `09:00–12:00`. | Sistem menerima reservasi (`Accepted`) dan menampilkan indikator **Kuning** untuk jadwal hari Minggu tersebut. | PASS |
| **TC-05** | Reservasi Jarak Jauh untuk Hari Rabu (Ditolak) | Pada hari Senin, input Kode Unik `GTIL-102`, pilih **Non-KBM**, tanggal pakai **Rabu** (hari kuliah). | Sistem menolak pengajuan dan menampilkan pesan bahwa pemesanan jauh-jauh hari hanya berlaku untuk hari Sabtu & Minggu. | PASS |
| **TC-06** | Akses Ruangan Berstatus Hitam | Scan QR atau input Kode Unik pada ruangan `JREM-101` yang berstatus **Hitam** (perbaikan/kerusakan fasilitas). | Formulir peminjaman dikunci dan sistem menampilkan keterangan alasan kendala ruangan tersebut. | PASS |

## 2. Checklist Keamanan Input Dasar (Security Assessment)
- [ ] **Sanitasi Input**: Input kode unik, nama barang, dan penanggung jawab di-trim dan menggunakan parameterized query Supabase untuk mencegah SQL Injection.
- [ ] **Validasi Ganda (Client + PostgreSQL)**: Aturan reservasi akhir pekan divalidasi di `validateNonKbmDate()` dan di database melalui `CHECK` constraint `chk_advance_booking_weekend`.
- [ ] **Anti-Fraud Lost & Found**: Field `prodi_pengguna_sebelumnya` diisi otomatis oleh sistem (`Schedule Track & Check`), tidak dapat dimanipulasi manual oleh pelapor saat membuat laporan.
- [ ] **Proteksi Status Hitam**: UI mengunci seluruh formulir dan menolak transaksi pada ruangan berstatus `Hitam`.
