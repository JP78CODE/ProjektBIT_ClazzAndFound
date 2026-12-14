export function generateStudents(kelas) {
  return Array.from({ length: 32 }, (_, i) => {
    const num = String(i + 1).padStart(2, '0');
    return `${kelas}-${num} Mahasiswa ${kelas} ${i + 1}`;
  });
}

export function createInitialState() {
  const rooms = [];
  let idCounter = 1;
  for (const gedung of ['JREM', 'GTIL', 'GKB']) {
    for (let lantai = 1; lantai <= 6; lantai++) {
      for (let r = 1; r <= 2; r++) {
        const kode = `${gedung}-${lantai}0${r}`;
        const isJremHitam = kode === 'JREM-101';
        rooms.push({
          id: idCounter++,
          kode_unik: kode,
          nama_ruangan: kode,
          gedung,
          lantai,
          status_warna: isJremHitam ? 'Hitam' : 'Hijau',
          keterangan_hitam: isJremHitam ? 'Perbaikan panel listrik dan proyektor ruang kelas' : ''
        });
      }
    }
  }

  const roomIdByCode = Object.fromEntries(rooms.map((r) => [r.kode_unik, r.id]));
  const rawSchedules = [
    ['GTIL-101', 'Senin', 'RKS-A', 'Keamanan Jaringan & Kriptografi', 'Dr. Ardiansyah, M.Kom.', '08:00', '10:00'],
    ['GTIL-101', 'Senin', 'TRPL-A', 'Rekayasa Kebutuhan Perangkat Lunak', 'Nadia Putri, S.T., M.T.', '10:00', '12:00'],
    ['GKB-201', 'Senin', 'RKS-B', 'Sistem Operasi & Keamanan Kernel', 'Fajar Nugroho, M.Cs.', '08:00', '10:00'],
    ['GKB-202', 'Senin', 'TRPL-B', 'Arsitektur & Desain Perangkat Lunak', 'Rina Kartika, M.Kom.', '13:00', '15:00'],
    ['GTIL-202', 'Selasa', 'RKS-C', 'Forensik Digital & Analisis Malware', 'Budi Santoso, M.T.', '08:00', '10:00'],
    ['GTIL-202', 'Selasa', 'TRPL-B', 'Pengujian & Penjaminan Mutu Aplikasi', 'Nadia Putri, S.T., M.T.', '10:00', '12:00'],
    ['GKB-102', 'Selasa', 'RKS-A', 'Etika Profesi & Tata Kelola Siber', 'Siti Rahmawati, M.M.', '13:00', '15:00'],
    ['GKB-301', 'Rabu', 'TRPL-A', 'Pemrograman Web Lanjut', 'Dimas Pratama, M.Kom.', '08:00', '10:00'],
    ['GKB-301', 'Rabu', 'RKS-B', 'Pengujian Penetrasi (Penetration Testing)', 'Dr. Ardiansyah, M.Kom.', '10:00', '12:00'],
    ['GTIL-301', 'Rabu', 'RKS-C', 'Keamanan Aplikasi Web & API', 'Fajar Nugroho, M.Cs.', '13:00', '15:00'],
    ['GTIL-401', 'Kamis', 'TRPL-B', 'Manajemen Proyek Perangkat Lunak', 'Rina Kartika, M.Kom.', '08:00', '10:00'],
    ['GTIL-401', 'Kamis', 'RKS-A', 'Manajemen Risiko Keamanan Informasi', 'Budi Santoso, M.T.', '10:00', '12:00'],
    ['GKB-402', 'Kamis', 'TRPL-A & RKS-C', 'Bahasa Inggris Teknik (Kelas Gabungan Teori)', 'Maya Sari, S.Pd., M.Hum.', '13:00', '15:00']
  ];

  const academic_schedules = rawSchedules.map((s, idx) => ({
    id: idx + 1,
    room_id: roomIdByCode[s[0]],
    kode_unik: s[0],
    hari: s[1],
    prodi_kelas: s[2],
    mata_kuliah: s[3],
    nama_dosen: s[4],
    daftar_mahasiswa: generateStudents(s[2].split(' ')[0]),
    jam_mulai: s[5],
    jam_selesai: s[6]
  }));

  return {
    rooms,
    academic_schedules,
    room_bookings: [],
    lost_and_found: []
  };
}
