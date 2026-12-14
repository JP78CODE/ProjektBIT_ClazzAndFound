-- ============================================================================
-- SKEMA DATABASE CLAZZ (PostgreSQL / Supabase)
-- SKPL Modul 2: rooms, academic_schedules, room_bookings, lost_and_found
-- ============================================================================

-- 1. Custom ENUM Types
DO $$ BEGIN CREATE TYPE gedung_enum AS ENUM ('JREM', 'GTIL', 'GKB'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE status_warna_enum AS ENUM ('Hijau', 'Kuning', 'Merah', 'Hitam'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE hari_enum AS ENUM ('Senin', 'Selasa', 'Rabu', 'Kamis'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE metode_akses_enum AS ENUM ('QR_Scan', 'Kode_Unik'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE jenis_kegiatan_enum AS ENUM ('KBM', 'Non-KBM'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE status_approval_enum AS ENUM ('Accepted'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE status_klaim_enum AS ENUM ('Tersedia', 'Diklaim'); EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 2. Tabel: rooms (Total 36 record: 3 gedung x 6 lantai x 2 ruangan)
CREATE TABLE IF NOT EXISTS public.rooms (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kode_unik VARCHAR(20) NOT NULL UNIQUE,
    nama_ruangan VARCHAR(50) NOT NULL,
    gedung gedung_enum NOT NULL,
    lantai SMALLINT NOT NULL CHECK (lantai BETWEEN 1 AND 6),
    status_warna status_warna_enum NOT NULL DEFAULT 'Hijau',
    keterangan_hitam TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel: academic_schedules (Master jadwal Senin–Kamis untuk GTIL & GKB)
CREATE TABLE IF NOT EXISTS public.academic_schedules (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id BIGINT NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
    hari hari_enum NOT NULL,
    prodi_kelas VARCHAR(30) NOT NULL,
    mata_kuliah VARCHAR(100) NOT NULL,
    nama_dosen VARCHAR(100) NOT NULL,
    daftar_mahasiswa JSONB NOT NULL DEFAULT '[]'::jsonb,
    jam_mulai TIME NOT NULL,
    jam_selesai TIME NOT NULL
);

-- 4. Tabel: room_bookings (Riwayat & jadwal peminjaman kelas)
CREATE TABLE IF NOT EXISTS public.room_bookings (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id BIGINT NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
    metode_akses metode_akses_enum NOT NULL,
    jenis_kegiatan jenis_kegiatan_enum NOT NULL,
    penanggung_jawab VARCHAR(100) NOT NULL,
    daftar_pengguna JSONB NOT NULL DEFAULT '[]'::jsonb,
    tanggal_pakai DATE NOT NULL,
    jam_mulai TIME NOT NULL,
    jam_selesai TIME NOT NULL,
    status_approval status_approval_enum NOT NULL DEFAULT 'Accepted',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_advance_booking_weekend CHECK (
        tanggal_pakai <= CURRENT_DATE
        OR EXTRACT(DOW FROM tanggal_pakai) IN (0, 6)
    )
);

-- 5. Tabel: lost_and_found (Fitur Novelty: Smart Lost & Found)
CREATE TABLE IF NOT EXISTS public.lost_and_found (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id BIGINT NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
    nama_barang VARCHAR(100) NOT NULL,
    waktu_ditemukan TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    pelapor_nama_prodi VARCHAR(100) NOT NULL,
    prodi_pengguna_sebelumnya VARCHAR(100) NOT NULL DEFAULT 'Tidak Terdeteksi',
    status_klaim status_klaim_enum NOT NULL DEFAULT 'Tersedia',
    diklaim_oleh VARCHAR(100) NULL
);

-- 6. Aktifkan Supabase Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.room_bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.lost_and_found;

-- 7. Row Level Security (RLS) - Mode Prototipe Demo
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lost_and_found ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public all rooms" ON public.rooms FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public read schedules" ON public.academic_schedules FOR SELECT USING (true);
CREATE POLICY "Public all bookings" ON public.room_bookings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public all lost_and_found" ON public.lost_and_found FOR ALL USING (true) WITH CHECK (true);

-- 8. Seed Data: 36 Ruangan (JREM, GTIL, GKB - Lantai 1 s.d. 6, 2 ruangan/lantai)
INSERT INTO public.rooms (kode_unik, nama_ruangan, gedung, lantai, status_warna, keterangan_hitam)
SELECT
    g || '-' || l || '0' || r AS kode_unik,
    g || '-' || l || '0' || r AS nama_ruangan,
    g::gedung_enum,
    l,
    CASE
        WHEN g = 'JREM' AND l = 1 AND r = 1 THEN 'Hitam'::status_warna_enum
        ELSE 'Hijau'::status_warna_enum
    END,
    CASE
        WHEN g = 'JREM' AND l = 1 AND r = 1 THEN 'Perbaikan panel listrik dan proyektor ruang kelas'
        ELSE NULL
    END
FROM unnest(ARRAY['JREM', 'GTIL', 'GKB']) AS g
CROSS JOIN generate_series(1, 6) AS l
CROSS JOIN generate_series(1, 2) AS r
ON CONFLICT (kode_unik) DO NOTHING;

-- 9. Seed Data: Jadwal Perkuliahan Demo (Senin–Kamis | GTIL & GKB) dengan 32 Mahasiswa per kelas
WITH mhs AS (
    SELECT
        'RKS-A' AS k, (SELECT jsonb_agg('RKS-A-' || LPAD(i::text, 2, '0') || ' Mahasiswa RKS A ' || i) FROM generate_series(1, 32) i) AS list
    UNION ALL SELECT 'RKS-B', (SELECT jsonb_agg('RKS-B-' || LPAD(i::text, 2, '0') || ' Mahasiswa RKS B ' || i) FROM generate_series(1, 32) i)
    UNION ALL SELECT 'RKS-C', (SELECT jsonb_agg('RKS-C-' || LPAD(i::text, 2, '0') || ' Mahasiswa RKS C ' || i) FROM generate_series(1, 32) i)
    UNION ALL SELECT 'TRPL-A', (SELECT jsonb_agg('TRPL-A-' || LPAD(i::text, 2, '0') || ' Mahasiswa TRPL A ' || i) FROM generate_series(1, 32) i)
    UNION ALL SELECT 'TRPL-B', (SELECT jsonb_agg('TRPL-B-' || LPAD(i::text, 2, '0') || ' Mahasiswa TRPL B ' || i) FROM generate_series(1, 32) i)
)
INSERT INTO public.academic_schedules (room_id, hari, prodi_kelas, mata_kuliah, nama_dosen, daftar_mahasiswa, jam_mulai, jam_selesai)
SELECT r.id, v.hari::hari_enum, v.kelas, v.mk, v.dosen, COALESCE(m.list, '[]'::jsonb), v.mulai::time, v.selesai::time
FROM (VALUES
    ('GTIL-101', 'Senin', 'RKS-A', 'Keamanan Jaringan & Kriptografi', 'Dr. Ardiansyah, M.Kom.', '08:00', '10:00'),
    ('GTIL-101', 'Senin', 'TRPL-A', 'Rekayasa Kebutuhan Perangkat Lunak', 'Nadia Putri, S.T., M.T.', '10:00', '12:00'),
    ('GKB-201',  'Senin', 'RKS-B', 'Sistem Operasi & Keamanan Kernel', 'Fajar Nugroho, M.Cs.', '08:00', '10:00'),
    ('GKB-202',  'Senin', 'TRPL-B', 'Arsitektur & Desain Perangkat Lunak', 'Rina Kartika, M.Kom.', '13:00', '15:00'),
    ('GTIL-202', 'Selasa', 'RKS-C', 'Forensik Digital & Analisis Malware', 'Budi Santoso, M.T.', '08:00', '10:00'),
    ('GTIL-202', 'Selasa', 'TRPL-B', 'Pengujian & Penjaminan Mutu Aplikasi', 'Nadia Putri, S.T., M.T.', '10:00', '12:00'),
    ('GKB-102',  'Selasa', 'RKS-A', 'Etika Profesi & Tata Kelola Siber', 'Siti Rahmawati, M.M.', '13:00', '15:00'),
    ('GKB-301',  'Rabu', 'TRPL-A', 'Pemrograman Web Lanjut', 'Dimas Pratama, M.Kom.', '08:00', '10:00'),
    ('GKB-301',  'Rabu', 'RKS-B', 'Pengujian Penetrasi (Penetration Testing)', 'Dr. Ardiansyah, M.Kom.', '10:00', '12:00'),
    ('GTIL-301', 'Rabu', 'RKS-C', 'Keamanan Aplikasi Web & API', 'Fajar Nugroho, M.Cs.', '13:00', '15:00'),
    ('GTIL-401', 'Kamis', 'TRPL-B', 'Manajemen Proyek Perangkat Lunak', 'Rina Kartika, M.Kom.', '08:00', '10:00'),
    ('GTIL-401', 'Kamis', 'RKS-A', 'Manajemen Risiko Keamanan Informasi', 'Budi Santoso, M.T.', '10:00', '12:00'),
    ('GKB-402',  'Kamis', 'TRPL-A & RKS-C', 'Bahasa Inggris Teknik (Kelas Gabungan Teori)', 'Maya Sari, S.Pd., M.Hum.', '13:00', '15:00')
) AS v(kode, hari, kelas, mk, dosen, mulai, selesai)
JOIN public.rooms r ON r.kode_unik = v.kode
LEFT JOIN mhs m ON m.k = v.kelas;
