// ============================================================================
// CLAZZ — Single-Page Application Logic (Pre-seeded LocalStorage Demo)
// Keamanan: ZERO innerHTML/outerHTML/document.write — 100% DOM API + textContent
// ============================================================================

const STORAGE_KEY = 'clazz_demo_state_v1';

// Helper generator 32 mahasiswa per kelas (Total 5 kelas = 160 mahasiswa)
function generateStudents(kelas) {
  return Array.from({ length: 32 }, (_, i) => {
    const num = String(i + 1).padStart(2, '0');
    return `${kelas}-${num} Mahasiswa ${kelas} ${i + 1}`;
  });
}

function createInitialState() {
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

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) { /* ignore */ }
  const initial = createInitialState();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let state = loadState();
let activeFilter = 'ALL';
let activeRoom = null;
let activeMethod = 'Kode_Unik';
let qrInstance = null;

// DOM Helpers
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
};

const STATUS_STYLE = {
  Hijau: { dot: 'bg-emerald-600', badge: 'bg-emerald-100 text-emerald-900 border border-emerald-300' },
  Kuning: { dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-900 border border-amber-300' },
  Merah: { dot: 'bg-red-600', badge: 'bg-red-100 text-red-900 border border-red-300' },
  Hitam: { dot: 'bg-zinc-900', badge: 'bg-zinc-900 text-zinc-100 border border-zinc-700' }
};

// 1. Render Monitoring Ruangan (36 Ruangan)
function renderRooms() {
  const container = document.getElementById('rooms-container');
  container.replaceChildren();

  const filtered = activeFilter === 'ALL'
    ? state.rooms
    : state.rooms.filter((r) => r.gedung === activeFilter);

  const gedungs = [...new Set(filtered.map((r) => r.gedung))];
  for (const g of gedungs) {
    const group = el('div', 'space-y-3');
    const titleMap = {
      JREM: 'JREM — Gedung Merah (Kelistrikan)',
      GTIL: 'GTIL — Gedung Hijau (Lingkungan & IT)',
      GKB: 'GKB — Gedung Abu-abu (Teori Umum)'
    };
    group.appendChild(el('h2', 'text-lg font-bold font-heading text-zinc-900', titleMap[g] || g));

    const grid = el('div', 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3');
    const roomsInGedung = filtered.filter((r) => r.gedung === g);

    for (const room of roomsInGedung) {
      const style = STATUS_STYLE[room.status_warna] || STATUS_STYLE.Hijau;
      const card = el('button', 'surface-card rounded-lg p-4 text-left hover:border-zinc-900 transition flex flex-col justify-between gap-3 cursor-pointer');
      card.type = 'button';
      card.addEventListener('click', () => openBookingModal(room.kode_unik, 'Kode_Unik'));

      const top = el('div', 'flex items-center justify-between w-full');
      top.appendChild(el('span', 'font-mono-num font-bold text-base text-zinc-900', room.kode_unik));

      const badge = el('span', `inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ${style.badge}`);
      badge.appendChild(el('span', `w-2 h-2 rounded-full ${style.dot}`));
      badge.appendChild(document.createTextNode(room.status_warna));
      top.appendChild(badge);
      card.appendChild(top);

      card.appendChild(el('p', 'text-xs text-zinc-600', `Gedung ${room.gedung} · Lantai ${room.lantai}`));

      if (room.status_warna === 'Hitam' && room.keterangan_hitam) {
        card.appendChild(el('p', 'text-xs bg-zinc-900 text-amber-300 rounded px-2 py-1.5', room.keterangan_hitam));
      }
      grid.appendChild(card);
    }

    group.appendChild(grid);
    container.appendChild(group);
  }
}

// 2. Render Smart Lost & Found Board
function renderLostAndFound() {
  const grid = document.getElementById('lost-found-grid');
  grid.replaceChildren();

  if (state.lost_and_found.length === 0) {
    grid.appendChild(el('div', 'surface-card rounded-lg p-6 text-sm text-zinc-600 col-span-full text-center', 'Belum ada laporan barang temuan. Klik "+ Lapor Barang Temuan" untuk menguji Schedule Track & Check.'));
    return;
  }

  for (const item of [...state.lost_and_found].reverse()) {
    const room = state.rooms.find((r) => r.id === item.room_id);
    const card = el('div', 'surface-card rounded-lg p-4 space-y-3 flex flex-col justify-between');

    const header = el('div', 'flex items-start justify-between gap-2');
    header.appendChild(el('h3', 'font-heading font-bold text-base', item.nama_barang));
    const statusBadge = el('span', `text-xs font-semibold px-2 py-0.5 rounded-full ${item.status_klaim === 'Tersedia' ? 'bg-emerald-100 text-emerald-900' : 'bg-zinc-200 text-zinc-700'}`, item.status_klaim);
    header.appendChild(statusBadge);
    card.appendChild(header);

    const meta = el('div', 'text-xs text-zinc-700 space-y-1');
    meta.appendChild(el('p', 'font-mono-num', `Lokasi: ${room ? room.kode_unik : '-'} · ${item.waktu_ditemukan}`));
    meta.appendChild(el('p', '', `Pelapor: ${item.pelapor_nama_prodi}`));
    card.appendChild(meta);

    const trackBox = el('div', 'bg-amber-50 border border-amber-300 rounded p-2.5 text-xs space-y-0.5');
    trackBox.appendChild(el('p', 'font-semibold text-amber-900', 'Verifikasi Schedule Track & Check (Anti-Fraud):'));
    trackBox.appendChild(el('p', 'font-mono-num font-bold text-zinc-900', `Pengguna Sebelumnya: ${item.prodi_pengguna_sebelumnya}`));
    card.appendChild(trackBox);

    if (item.status_klaim === 'Tersedia') {
      const btnKlaim = el('button', 'w-full py-2 rounded bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer', 'Klaim Barang');
      btnKlaim.type = 'button';
      btnKlaim.addEventListener('click', () => {
        const pengklaim = prompt('Masukkan Nama & Prodi/Kelas Anda untuk verifikasi:');
        if (!pengklaim || !pengklaim.trim()) return;
        item.status_klaim = 'Diklaim';
        item.diklaim_oleh = pengklaim.trim();
        saveState();
        renderLostAndFound();
      });
      card.appendChild(btnKlaim);
    } else {
      card.appendChild(el('p', 'text-xs font-medium text-zinc-600', `Diklaim oleh: ${item.diklaim_oleh}`));
    }

    grid.appendChild(card);
  }
}

// 3. Modal Booking (KBM & Non-KBM + Status Hitam)
function openBookingModal(kodeUnik, method) {
  const cleanCode = kodeUnik.trim().toUpperCase();
  const room = state.rooms.find((r) => r.kode_unik === cleanCode);
  if (!room) {
    alert(`Ruangan "${cleanCode}" tidak ditemukan.`);
    return;
  }

  activeRoom = room;
  activeMethod = method;

  document.getElementById('modal-room-code').textContent = room.kode_unik;
  document.getElementById('modal-room-meta').textContent = `Gedung ${room.gedung} · Lantai ${room.lantai} · Akses: ${method}`;
  const badge = document.getElementById('modal-room-badge');
  badge.textContent = room.status_warna;
  badge.className = `text-xs font-semibold px-2.5 py-0.5 rounded-full ${STATUS_STYLE[room.status_warna].badge}`;

  const lockedBox = document.getElementById('booking-locked-box');
  const activeBox = document.getElementById('booking-active-box');

  if (room.status_warna === 'Hitam') {
    lockedBox.classList.remove('hidden');
    activeBox.classList.add('hidden');
    document.getElementById('booking-locked-reason').textContent = room.keterangan_hitam || 'Kendala teknis / perbaikan.';
  } else {
    lockedBox.classList.add('hidden');
    activeBox.classList.remove('hidden');
    updateKbmPreview();
    document.getElementById('nonkbm-tanggal').value = new Date().toISOString().split('T')[0];
    document.getElementById('nonkbm-error').classList.add('hidden');
  }

  document.getElementById('modal-booking').classList.remove('hidden');
}

function updateKbmPreview() {
  const kelas = document.getElementById('kbm-kelas-select').value;
  const sched = state.academic_schedules.find((s) => s.room_id === activeRoom.id && s.prodi_kelas.includes(kelas))
    || state.academic_schedules.find((s) => s.prodi_kelas.includes(kelas));

  document.getElementById('kbm-mk').textContent = sched ? sched.mata_kuliah : 'Tidak ada jadwal reguler';
  document.getElementById('kbm-dosen').textContent = sched ? sched.nama_dosen : '-';
  document.getElementById('kbm-jam').textContent = sched ? `${sched.hari}, ${sched.jam_mulai}–${sched.jam_selesai}` : '-';

  const mhsContainer = document.getElementById('kbm-mhs-list');
  mhsContainer.replaceChildren();
  const list = sched ? sched.daftar_mahasiswa : generateStudents(kelas);
  list.forEach((m) => mhsContainer.appendChild(el('div', '', m)));
}

// 4. Event Listeners
document.getElementById('building-filters').addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;
  activeFilter = btn.dataset.gedung;
  document.querySelectorAll('.filter-btn').forEach((b) => {
    b.className = b === btn
      ? 'filter-btn px-3 py-1.5 rounded text-sm font-semibold bg-zinc-900 text-zinc-100 cursor-pointer'
      : 'filter-btn px-3 py-1.5 rounded text-sm font-medium surface-card text-zinc-800 hover:bg-zinc-200 cursor-pointer';
  });
  renderRooms();
});

document.getElementById('tab-monitoring').addEventListener('click', () => {
  document.getElementById('view-monitoring').classList.remove('hidden');
  document.getElementById('view-lost-found').classList.add('hidden');
});

document.getElementById('tab-lost-found').addEventListener('click', () => {
  document.getElementById('view-monitoring').classList.add('hidden');
  document.getElementById('view-lost-found').classList.remove('hidden');
  renderLostAndFound();
});

document.getElementById('form-kode-unik').addEventListener('submit', (e) => {
  e.preventDefault();
  const val = document.getElementById('input-kode-unik').value;
  openBookingModal(val, 'Kode_Unik');
});

document.getElementById('btn-close-booking').addEventListener('click', () => {
  document.getElementById('modal-booking').classList.add('hidden');
});

document.getElementById('btn-jalur-kbm').addEventListener('click', () => {
  document.getElementById('form-kbm').classList.remove('hidden');
  document.getElementById('form-nonkbm').classList.add('hidden');
});

document.getElementById('btn-jalur-nonkbm').addEventListener('click', () => {
  document.getElementById('form-kbm').classList.add('hidden');
  document.getElementById('form-nonkbm').classList.remove('hidden');
});

document.getElementById('kbm-kelas-select').addEventListener('change', updateKbmPreview);

document.getElementById('form-kbm').addEventListener('submit', (e) => {
  e.preventDefault();
  const ketua = document.getElementById('kbm-ketua').value.trim();
  const kelas = document.getElementById('kbm-kelas-select').value;
  const sched = state.academic_schedules.find((s) => s.prodi_kelas.includes(kelas));

  state.room_bookings.push({
    id: state.room_bookings.length + 1,
    room_id: activeRoom.id,
    metode_akses: activeMethod,
    jenis_kegiatan: 'KBM',
    penanggung_jawab: ketua,
    daftar_pengguna: sched ? sched.daftar_mahasiswa : generateStudents(kelas),
    tanggal_pakai: new Date().toISOString().split('T')[0],
    jam_mulai: sched ? sched.jam_mulai : '08:00',
    jam_selesai: sched ? sched.jam_selesai : '10:00',
    status_approval: 'Accepted'
  });

  activeRoom.status_warna = 'Merah';
  saveState();
  renderRooms();
  document.getElementById('modal-booking').classList.add('hidden');
});

document.getElementById('form-nonkbm').addEventListener('submit', (e) => {
  e.preventDefault();
  const errEl = document.getElementById('nonkbm-error');
  const tanggal = document.getElementById('nonkbm-tanggal').value;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${tanggal}T00:00:00`);
  const dow = target.getDay(); // 0=Minggu, 6=Sabtu

  if (target > today && dow !== 0 && dow !== 6) {
    errEl.textContent = 'DITOLAK: Pemesanan jauh-jauh hari hanya diperbolehkan untuk hari Sabtu & Minggu.';
    errEl.classList.remove('hidden');
    return;
  }

  errEl.classList.add('hidden');
  const isFutureWeekend = target > today;
  state.room_bookings.push({
    id: state.room_bookings.length + 1,
    room_id: activeRoom.id,
    metode_akses: activeMethod,
    jenis_kegiatan: 'Non-KBM',
    penanggung_jawab: document.getElementById('nonkbm-ketua').value.trim(),
    daftar_pengguna: document.getElementById('nonkbm-anggota').value.split(',').map((s) => s.trim()).filter(Boolean),
    tanggal_pakai: tanggal,
    jam_mulai: document.getElementById('nonkbm-mulai').value,
    jam_selesai: document.getElementById('nonkbm-selesai').value,
    status_approval: 'Accepted'
  });

  activeRoom.status_warna = isFutureWeekend ? 'Kuning' : 'Merah';
  saveState();
  renderRooms();
  document.getElementById('modal-booking').classList.add('hidden');
});

// QR Scanner
document.getElementById('btn-open-qr').addEventListener('click', () => {
  document.getElementById('modal-qr').classList.remove('hidden');
  if (typeof Html5Qrcode === 'undefined') {
    document.getElementById('qr-status').textContent = 'Library html5-qrcode tidak termuat.';
    return;
  }
  qrInstance = new Html5Qrcode('qr-reader');
  qrInstance.start(
    { facingMode: 'environment' },
    { fps: 10, qrbox: 220 },
    async (decoded) => {
      await qrInstance.stop();
      document.getElementById('modal-qr').classList.add('hidden');
      openBookingModal(decoded, 'QR_Scan');
    }
  ).catch(() => {
    document.getElementById('qr-status').textContent = 'Kamera tidak tersedia / izin ditolak. Gunakan input Kode Unik.';
  });
});

document.getElementById('btn-close-qr').addEventListener('click', async () => {
  if (qrInstance && qrInstance.isScanning) await qrInstance.stop();
  document.getElementById('modal-qr').classList.add('hidden');
});

// Lost & Found Modal & Schedule Track & Check
document.getElementById('btn-open-lf-modal').addEventListener('click', () => {
  const select = document.getElementById('lf-room');
  select.replaceChildren();
  state.rooms.forEach((r) => {
    const opt = el('option', '', r.kode_unik);
    opt.value = r.id;
    select.appendChild(opt);
  });
  document.getElementById('modal-lf').classList.remove('hidden');
});

document.getElementById('btn-close-lf').addEventListener('click', () => {
  document.getElementById('modal-lf').classList.add('hidden');
});

document.getElementById('form-lf').addEventListener('submit', (e) => {
  e.preventDefault();
  const roomId = Number(document.getElementById('lf-room').value);
  const hari = document.getElementById('lf-hari').value;
  const jam = document.getElementById('lf-jam').value;

  const prevSched = state.academic_schedules
    .filter((s) => s.room_id === roomId && s.hari === hari && s.jam_selesai <= jam)
    .sort((a, b) => b.jam_selesai.localeCompare(a.jam_selesai))[0];

  const penggunaSebelumnya = prevSched
    ? `${prevSched.prodi_kelas} | ${prevSched.jam_mulai}–${prevSched.jam_selesai}`
    : 'Tidak Terdeteksi';

  state.lost_and_found.push({
    id: state.lost_and_found.length + 1,
    room_id: roomId,
    nama_barang: document.getElementById('lf-barang').value.trim(),
    waktu_ditemukan: `${hari} ${jam}`,
    pelapor_nama_prodi: document.getElementById('lf-pelapor').value.trim(),
    prodi_pengguna_sebelumnya: penggunaSebelumnya,
    status_klaim: 'Tersedia',
    diklaim_oleh: null
  });

  saveState();
  renderLostAndFound();
  document.getElementById('modal-lf').classList.add('hidden');
});

document.getElementById('btn-reset-demo').addEventListener('click', () => {
  state = createInitialState();
  saveState();
  renderRooms();
  renderLostAndFound();
});

// Init
renderRooms();
