# SPESIFIKASI TEKNIS PROYEK: CLAZZ
## Sistem Manajemen, Peminjaman Ruang Kelas & Smart Lost and Found

### 1. Gambaran Umum
**Clazz** adalah aplikasi web prototipe demo untuk mendigitalisasi pemantauan dan peminjaman ruang kelas kampus secara *real-time* menggunakan indikator 4 warna, *check-in* di lokasi via **Scan QR Code** (`html5-qrcode`), reservasi jarak jauh via **Kode Identitas Unik**, serta fitur unggulan (*novelty*) **Smart Lost & Found (Schedule Track & Check)** untuk mencegah klaim palsu (*anti-fraud*).

### 2. Cakupan Wilayah & Kapasitas (3 Gedung — Total 36 Ruangan)
Setiap gedung memiliki **6 lantai dengan 2 ruangan per lantai** (`X01`, `X02` untuk lantai 1 s.d. 6):
1. **JREM (Gedung Merah — Fakultas/Jurusan Kelistrikan)**: `JREM-101` s.d. `JREM-602` (12 ruangan). Fitur aktif penuh di sistem, tidak digunakan pada skenario jadwal demo RKS/TRPL.
2. **GTIL (Gedung Hijau — Fakultas/Jurusan Lingkungan & IT)**: `GTIL-101` s.d. `GTIL-602` (12 ruangan). Digunakan pada skenario demo Prodi RKS & TRPL.
3. **GKB (Gedung Abu-abu — Teori Umum Lintas Jurusan)**: `GKB-101` s.d. `GKB-602` (12 ruangan). Digunakan pada skenario demo Prodi RKS & TRPL.

### 3. Dataset Entitas Demo (2 Prodi, 5 Kelas, 160 Mahasiswa)
- **Prodi Rekayasa Keamanan Siber (RKS)**: `RKS-A`, `RKS-B`, `RKS-C` (masing-masing tepat **32 mahasiswa**).
- **Prodi Teknologi Rekayasa Perangkat Lunak (TRPL)**: `TRPL-A`, `TRPL-B` (masing-masing tepat **32 mahasiswa**).
- **Hari Perkuliahan Demo**: Jadwal KBM aktif berlangsung **Senin–Kamis** di gedung `GTIL` dan `GKB`. Hari **Jumat–Minggu** berstatus libur perkuliahan reguler.

### 4. Aturan Indikator 4 Warna (Mutlak)
- **Hijau**: Ruangan kosong dan siap dipinjam.
- **Kuning**: Ruangan saat ini masih kosong/belum dipakai, tetapi sudah masuk daftar pesan (*booked*) oleh pengguna lain dan belum tiba waktu pemakaiannya.
- **Merah**: Ruangan sedang aktif digunakan (baik KBM maupun Non-KBM).
- **Hitam**: Ruangan tidak tersedia karena alasan teknis/kendala (perbaikan ruangan atau kerusakan fasilitas). Formulir peminjaman **dikunci** dan alasan kendala ditampilkan.

### 5. Alur Utama & Aturan Bisnis
1. **Metode Akses Ruangan**:
   - **On-Site**: Klik tombol kamera di web -> Scan QR Code di pintu ruangan.
   - **Remote**: Ketik Kode Unik Ruangan pada kolom input web.
2. **Jalur A — KBM (Otomatis)**:
   - Ketua Kelas mengisi data diri. Sistem otomatis menarik jadwal mata kuliah, nama dosen pengampu, durasi (`jam_mulai` & `jam_selesai`), dan daftar **32 mahasiswa** dari `academic_schedules`.
   - Persetujuan otomatis `Accepted` (*Auto-Accept*), status ruangan berubah menjadi **Merah**.
3. **Jalur B — Non-KBM (Manual)**:
   - Ketua Kelompok mengisi data diri, daftar nama seluruh anggota kelompok, `tanggal_pakai`, dan `jam_selesai`.
   - **Validasi Hari**: Pemesanan jarak jauh/mendatang (`tanggal_pakai > hari ini`) **DITOLAK** jika jatuh pada hari kuliah reguler (**Senin–Jumat**), dan **DIIZINKAN** khusus jika jatuh pada hari libur akhir pekan (**Sabtu–Minggu**).
   - Persetujuan otomatis `Accepted` (*Auto-Accept*). Status ruangan berubah menjadi **Merah** (dipakai langsung saat itu) atau **Kuning** (dipesan untuk akhir pekan mendatang).
4. **Jalur C — Smart Lost & Found (`Schedule Track & Check`)**:
   - Mahasiswa penemu barang membuat laporan temuan (nama barang, lokasi gedung & ruangan, identitas pelapor & prodi).
   - Mesin **Schedule Track & Check** otomatis menelusuri `room_bookings` dan `academic_schedules` tepat sebelum waktu ditemukannya barang untuk mengisi `prodi_pengguna_sebelumnya` sebagai filter verifikasi *anti-fraud*.

### 6. Kebutuhan Fungsional (`REQ-01` s.d. `REQ-08`)
- `REQ-01`: Monitoring Status 4 Warna Ruangan (36 ruangan di JREM, GTIL, GKB).
- `REQ-02`: Akses Scan QR (`html5-qrcode`) & Input Kode Unik.
- `REQ-03`: Peminjaman Jalur KBM (Otomatis 32 mahasiswa).
- `REQ-04`: Peminjaman Jalur Non-KBM (Manual).
- `REQ-05`: Validasi Reservasi Akhir Pekan (Tolak Senin–Jumat mendatang, Izinkan Sabtu–Minggu).
- `REQ-06`: Simulasi Persetujuan Cepat (*Auto-Accept*).
- `REQ-07`: Manajemen Kendala (Status Hitam & penguncian form).
- `REQ-08`: Smart Lost & Found (`Schedule Track & Check`).
