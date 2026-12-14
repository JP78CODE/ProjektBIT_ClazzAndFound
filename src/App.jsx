import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { QrCode, Search, RotateCcw, Plus, ShieldAlert } from 'lucide-react';
import { createInitialState, generateStudents } from './data/seedData';

const STORAGE_KEY = 'clazz_react_state_v1';

const STATUS_STYLE = {
  Hijau: { dot: 'bg-emerald-600', badge: 'bg-emerald-100 text-emerald-900 border border-emerald-300' },
  Kuning: { dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-900 border border-amber-300' },
  Merah: { dot: 'bg-red-600', badge: 'bg-red-100 text-red-900 border border-red-300' },
  Hitam: { dot: 'bg-zinc-900', badge: 'bg-zinc-900 text-zinc-100 border border-zinc-700' }
};

const GEDUNG_TITLES = {
  JREM: 'JREM — Gedung Merah (Kelistrikan)',
  GTIL: 'GTIL — Gedung Hijau (Lingkungan & IT)',
  GKB: 'GKB — Gedung Abu-abu (Teori Umum)'
};

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) { /* ignore */ }
    return createInitialState();
  });

  const [activeTab, setActiveTab] = useState('monitoring');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [kodeInput, setKodeInput] = useState('');

  // Modal Booking
  const [bookingRoom, setBookingRoom] = useState(null);
  const [accessMethod, setAccessMethod] = useState('Kode_Unik');
  const [jalur, setJalur] = useState('KBM');
  const [kbmKetua, setKbmKetua] = useState('');
  const [kbmKelas, setKbmKelas] = useState('RKS-A');
  const [nonKbmKetua, setNonKbmKetua] = useState('');
  const [nonKbmTanggal, setNonKbmTanggal] = useState(() => new Date().toISOString().split('T')[0]);
  const [nonKbmMulai, setNonKbmMulai] = useState('13:00');
  const [nonKbmSelesai, setNonKbmSelesai] = useState('15:30');
  const [nonKbmAnggota, setNonKbmAnggota] = useState('');
  const [nonKbmError, setNonKbmError] = useState('');

  // Modal QR
  const [qrOpen, setQrOpen] = useState(false);
  const [qrStatus, setQrStatus] = useState('Arahkan kamera ke QR Code pintu ruangan...');
  const qrRef = useRef(null);

  // Modal Lost & Found
  const [lfOpen, setLfOpen] = useState(false);
  const [lfBarang, setLfBarang] = useState('');
  const [lfRoomId, setLfRoomId] = useState(1);
  const [lfHari, setLfHari] = useState('Senin');
  const [lfJam, setLfJam] = useState('10:05');
  const [lfPelapor, setLfPelapor] = useState('');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const openBooking = (kodeUnik, method = 'Kode_Unik') => {
    const clean = kodeUnik.trim().toUpperCase();
    const room = state.rooms.find((r) => r.kode_unik === clean);
    if (!room) {
      alert(`Ruangan "${clean}" tidak ditemukan.`);
      return;
    }
    setBookingRoom(room);
    setAccessMethod(method);
    setNonKbmError('');
    setNonKbmTanggal(new Date().toISOString().split('T')[0]);
  };

  const handleOpenQr = () => {
    setQrOpen(true);
    setQrStatus('Membuka kamera...');
    setTimeout(() => {
      const scanner = new Html5Qrcode('qr-reader');
      qrRef.current = scanner;
      scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: 220 },
        async (decoded) => {
          await scanner.stop();
          setQrOpen(false);
          openBooking(decoded, 'QR_Scan');
        }
      ).catch(() => {
        setQrStatus('Kamera tidak tersedia / izin ditolak. Gunakan input Kode Unik.');
      });
    }, 100);
  };

  const handleCloseQr = async () => {
    if (qrRef.current && qrRef.current.isScanning) {
      await qrRef.current.stop();
    }
    setQrOpen(false);
  };

  const selectedSchedule = bookingRoom
    ? state.academic_schedules.find((s) => s.room_id === bookingRoom.id && s.prodi_kelas.includes(kbmKelas))
      || state.academic_schedules.find((s) => s.prodi_kelas.includes(kbmKelas))
    : null;

  const handleKbmSubmit = (e) => {
    e.preventDefault();
    const newBooking = {
      id: state.room_bookings.length + 1,
      room_id: bookingRoom.id,
      metode_akses: accessMethod,
      jenis_kegiatan: 'KBM',
      penanggung_jawab: kbmKetua.trim(),
      daftar_pengguna: selectedSchedule ? selectedSchedule.daftar_mahasiswa : generateStudents(kbmKelas),
      tanggal_pakai: new Date().toISOString().split('T')[0],
      jam_mulai: selectedSchedule ? selectedSchedule.jam_mulai : '08:00',
      jam_selesai: selectedSchedule ? selectedSchedule.jam_selesai : '10:00',
      status_approval: 'Accepted'
    };
    setState((prev) => ({
      ...prev,
      room_bookings: [...prev.room_bookings, newBooking],
      rooms: prev.rooms.map((r) => (r.id === bookingRoom.id ? { ...r, status_warna: 'Merah' } : r))
    }));
    setKbmKetua('');
    setBookingRoom(null);
  };

  const handleNonKbmSubmit = (e) => {
    e.preventDefault();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(`${nonKbmTanggal}T00:00:00`);
    const dow = target.getDay();

    if (target > today && dow !== 0 && dow !== 6) {
      setNonKbmError('DITOLAK: Pemesanan jauh-jauh hari hanya diperbolehkan untuk hari Sabtu & Minggu.');
      return;
    }

    const isFutureWeekend = target > today;
    const newColor = isFutureWeekend ? 'Kuning' : 'Merah';
    const newBooking = {
      id: state.room_bookings.length + 1,
      room_id: bookingRoom.id,
      metode_akses: accessMethod,
      jenis_kegiatan: 'Non-KBM',
      penanggung_jawab: nonKbmKetua.trim(),
      daftar_pengguna: nonKbmAnggota.split(',').map((s) => s.trim()).filter(Boolean),
      tanggal_pakai: nonKbmTanggal,
      jam_mulai: nonKbmMulai,
      jam_selesai: nonKbmSelesai,
      status_approval: 'Accepted'
    };

    setState((prev) => ({
      ...prev,
      room_bookings: [...prev.room_bookings, newBooking],
      rooms: prev.rooms.map((r) => (r.id === bookingRoom.id ? { ...r, status_warna: newColor } : r))
    }));
    setNonKbmKetua('');
    setNonKbmAnggota('');
    setBookingRoom(null);
  };

  const handleLfSubmit = (e) => {
    e.preventDefault();
    const roomIdNum = Number(lfRoomId);
    const prevSched = state.academic_schedules
      .filter((s) => s.room_id === roomIdNum && s.hari === lfHari && s.jam_selesai <= lfJam)
      .sort((a, b) => b.jam_selesai.localeCompare(a.jam_selesai))[0];

    const penggunaSebelumnya = prevSched
      ? `${prevSched.prodi_kelas} | ${prevSched.jam_mulai}–${prevSched.jam_selesai}`
      : 'Tidak Terdeteksi';

    const newItem = {
      id: state.lost_and_found.length + 1,
      room_id: roomIdNum,
      nama_barang: lfBarang.trim(),
      waktu_ditemukan: `${lfHari} ${lfJam}`,
      pelapor_nama_prodi: lfPelapor.trim(),
      prodi_pengguna_sebelumnya: penggunaSebelumnya,
      status_klaim: 'Tersedia',
      diklaim_oleh: null
    };

    setState((prev) => ({ ...prev, lost_and_found: [...prev.lost_and_found, newItem] }));
    setLfBarang('');
    setLfPelapor('');
    setLfOpen(false);
  };

  const handleClaimLf = (id) => {
    const pengklaim = prompt('Masukkan Nama & Prodi/Kelas Anda untuk verifikasi:');
    if (!pengklaim || !pengklaim.trim()) return;
    setState((prev) => ({
      ...prev,
      lost_and_found: prev.lost_and_found.map((item) =>
        item.id === id ? { ...item, status_klaim: 'Diklaim', diklaim_oleh: pengklaim.trim() } : item
      )
    }));
  };

  const filteredRooms = activeFilter === 'ALL'
    ? state.rooms
    : state.rooms.filter((r) => r.gedung === activeFilter);
  const gedungs = [...new Set(filteredRooms.map((r) => r.gedung))];

  return (
    <div className="min-h-screen flex flex-col">
      {/* HEADER */}
      <header className="surface-header sticky top-0 z-30 border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-amber-400 text-zinc-950 font-heading font-bold text-lg">C</span>
              <h1 className="text-xl sm:text-2xl font-bold">Clazz</h1>
              <span className="hidden sm:inline-block text-xs font-mono-num px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">REACT + VITE</span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">Sistem Manajemen, Peminjaman Ruang Kelas &amp; Smart Lost and Found</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handleOpenQr} type="button" className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-sm cursor-pointer">
              <QrCode className="w-4 h-4" />
              <span>Scan QR Pintu</span>
            </button>

            <form onSubmit={(e) => { e.preventDefault(); openBooking(kodeInput, 'Kode_Unik'); }} className="flex items-center gap-1.5">
              <input
                type="text"
                value={kodeInput}
                onChange={(e) => setKodeInput(e.target.value)}
                placeholder="Kode Unik (GTIL-101)"
                className="font-mono-num text-sm px-3 py-2 rounded bg-zinc-900 text-zinc-100 border border-zinc-700 focus:outline-none focus:border-amber-400 w-44 sm:w-52 uppercase"
                required
              />
              <button type="submit" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-100 font-medium text-sm cursor-pointer">
                <Search className="w-4 h-4" />
                <span>Akses</span>
              </button>
            </form>

            <button
              onClick={() => setState(createInitialState())}
              type="button"
              className="inline-flex items-center gap-1 px-3 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-mono-num border border-zinc-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-2 border-t border-zinc-800 pt-2">
          <button
            onClick={() => setActiveTab('monitoring')}
            type="button"
            className={`px-4 py-2 text-sm font-semibold border-b-2 cursor-pointer ${activeTab === 'monitoring' ? 'border-amber-400 text-amber-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`}
          >
            Monitoring Ruangan (36)
          </button>
          <button
            onClick={() => setActiveTab('lostfound')}
            type="button"
            className={`px-4 py-2 text-sm font-semibold border-b-2 cursor-pointer ${activeTab === 'lostfound' ? 'border-amber-400 text-amber-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`}
          >
            Smart Lost &amp; Found Board ({state.lost_and_found.length})
          </button>
        </div>
      </header>

      {/* MAIN */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {activeTab === 'monitoring' ? (
          <section className="space-y-5">
            <div className="surface-panel rounded-lg p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  ['ALL', 'Semua Gedung (36)'],
                  ['JREM', 'JREM · Gedung Merah (12)'],
                  ['GTIL', 'GTIL · Gedung Hijau (12)'],
                  ['GKB', 'GKB · Gedung Abu-abu (12)']
                ].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setActiveFilter(key)}
                    type="button"
                    className={`px-3 py-1.5 rounded text-sm cursor-pointer ${activeFilter === key ? 'font-semibold bg-zinc-900 text-zinc-100' : 'font-medium surface-card text-zinc-800 hover:bg-zinc-200'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-600" /> Hijau: Kosong</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-500" /> Kuning: Booked Akhir Pekan</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-red-600" /> Merah: Sedang Dipakai</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-zinc-900" /> Hitam: Kendala/Perbaikan</span>
              </div>
            </div>

            {gedungs.map((g) => (
              <div key={g} className="space-y-3">
                <h2 className="text-lg font-bold font-heading">{GEDUNG_TITLES[g]}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {filteredRooms.filter((r) => r.gedung === g).map((room) => {
                    const st = STATUS_STYLE[room.status_warna] || STATUS_STYLE.Hijau;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => openBooking(room.kode_unik, 'Kode_Unik')}
                        className="surface-card rounded-lg p-4 text-left hover:border-zinc-900 transition flex flex-col justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-mono-num font-bold text-base">{room.kode_unik}</span>
                          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ${st.badge}`}>
                            <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                            {room.status_warna}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-600">Gedung {room.gedung} · Lantai {room.lantai}</p>
                        {room.status_warna === 'Hitam' && room.keterangan_hitam && (
                          <p className="text-xs bg-zinc-900 text-amber-300 rounded px-2 py-1.5">{room.keterangan_hitam}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        ) : (
          <section className="space-y-5">
            <div className="surface-board rounded-lg p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">Smart Lost &amp; Found Board (Schedule Track &amp; Check)</h2>
                <p className="text-sm text-zinc-700 mt-1">Setiap laporan barang temuan otomatis melacak Prodi/Kelas pengguna ruangan sebelumnya untuk mencegah klaim palsu (anti-fraud).</p>
              </div>
              <button
                onClick={() => setLfOpen(true)}
                type="button"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-semibold text-sm whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Lapor Barang Temuan</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {state.lost_and_found.length === 0 ? (
                <div className="surface-card rounded-lg p-6 text-sm text-zinc-600 col-span-full text-center">
                  Belum ada laporan barang temuan. Klik &quot;+ Lapor Barang Temuan&quot; untuk menguji Schedule Track &amp; Check.
                </div>
              ) : (
                [...state.lost_and_found].reverse().map((item) => {
                  const room = state.rooms.find((r) => r.id === item.room_id);
                  return (
                    <div key={item.id} className="surface-card rounded-lg p-4 space-y-3 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-heading font-bold text-base">{item.nama_barang}</h3>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${item.status_klaim === 'Tersedia' ? 'bg-emerald-100 text-emerald-900' : 'bg-zinc-200 text-zinc-700'}`}>
                          {item.status_klaim}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-700 space-y-1">
                        <p className="font-mono-num">Lokasi: {room ? room.kode_unik : '-'} · {item.waktu_ditemukan}</p>
                        <p>Pelapor: {item.pelapor_nama_prodi}</p>
                      </div>
                      <div className="bg-amber-50 border border-amber-300 rounded p-2.5 text-xs space-y-0.5">
                        <p className="font-semibold text-amber-900">Verifikasi Schedule Track &amp; Check (Anti-Fraud):</p>
                        <p className="font-mono-num font-bold text-zinc-900">Pengguna Sebelumnya: {item.prodi_pengguna_sebelumnya}</p>
                      </div>
                      {item.status_klaim === 'Tersedia' ? (
                        <button
                          onClick={() => handleClaimLf(item.id)}
                          type="button"
                          className="w-full py-2 rounded bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Klaim Barang
                        </button>
                      ) : (
                        <p className="text-xs font-medium text-zinc-600">Diklaim oleh: {item.diklaim_oleh}</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}
      </main>

      {/* MODAL QR */}
      {qrOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="surface-card rounded-lg max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Scan QR Code Pintu Ruangan</h3>
              <button onClick={handleCloseQr} type="button" className="text-sm font-semibold px-2.5 py-1 rounded bg-zinc-200 hover:bg-zinc-300 cursor-pointer">Tutup</button>
            </div>
            <div id="qr-reader" className="w-full rounded overflow-hidden border border-zinc-300 bg-zinc-900 min-h-[240px]" />
            <p className="text-xs text-zinc-600 font-mono-num">{qrStatus}</p>
          </div>
        </div>
      )}

      {/* MODAL BOOKING */}
      {bookingRoom && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="surface-card rounded-lg max-w-2xl w-full p-6 space-y-5 my-8">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-300 pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-xl font-bold font-mono-num">{bookingRoom.kode_unik}</h3>
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${STATUS_STYLE[bookingRoom.status_warna].badge}`}>
                    {bookingRoom.status_warna}
                  </span>
                </div>
                <p className="text-xs text-zinc-600 mt-1">Gedung {bookingRoom.gedung} · Lantai {bookingRoom.lantai} · Akses: {accessMethod}</p>
              </div>
              <button onClick={() => setBookingRoom(null)} type="button" className="text-sm font-semibold px-3 py-1 rounded bg-zinc-200 hover:bg-zinc-300 cursor-pointer">Tutup</button>
            </div>

            {bookingRoom.status_warna === 'Hitam' ? (
              <div className="bg-zinc-900 text-zinc-100 rounded-lg p-4 space-y-2">
                <p className="font-heading font-bold text-amber-400 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4" /> RUANGAN TIDAK TERSEDIA (STATUS HITAM)
                </p>
                <p className="text-sm text-zinc-300">{bookingRoom.keterangan_hitam || 'Kendala teknis / perbaikan.'}</p>
                <p className="text-xs text-zinc-400">Formulir peminjaman dikunci hingga kendala selesai ditangani.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex gap-2 border-b border-zinc-300 pb-2">
                  <button
                    onClick={() => setJalur('KBM')}
                    type="button"
                    className={`px-3.5 py-1.5 rounded text-sm font-semibold cursor-pointer ${jalur === 'KBM' ? 'bg-zinc-900 text-zinc-100' : 'bg-zinc-200 text-zinc-800'}`}
                  >
                    Jalur A: KBM (Otomatis)
                  </button>
                  <button
                    onClick={() => setJalur('Non-KBM')}
                    type="button"
                    className={`px-3.5 py-1.5 rounded text-sm font-semibold cursor-pointer ${jalur === 'Non-KBM' ? 'bg-zinc-900 text-zinc-100' : 'bg-zinc-200 text-zinc-800'}`}
                  >
                    Jalur B: Non-KBM (Manual)
                  </button>
                </div>

                {jalur === 'KBM' ? (
                  <form onSubmit={handleKbmSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">NIM / Nama Ketua Kelas</label>
                        <input
                          type="text"
                          value={kbmKetua}
                          onChange={(e) => setKbmKetua(e.target.value)}
                          placeholder="Contoh: 2101001 - Andi"
                          className="w-full px-3 py-2 rounded border border-zinc-300 bg-white text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Pilih Kelas Demo</label>
                        <select
                          value={kbmKelas}
                          onChange={(e) => setKbmKelas(e.target.value)}
                          className="w-full px-3 py-2 rounded border border-zinc-300 bg-white text-sm font-mono-num"
                        >
                          <option value="RKS-A">RKS-A (32 Mahasiswa)</option>
                          <option value="RKS-B">RKS-B (32 Mahasiswa)</option>
                          <option value="RKS-C">RKS-C (32 Mahasiswa)</option>
                          <option value="TRPL-A">TRPL-A (32 Mahasiswa)</option>
                          <option value="TRPL-B">TRPL-B (32 Mahasiswa)</option>
                        </select>
                      </div>
                    </div>

                    <div className="surface-panel rounded p-3.5 space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-zinc-600">Mata Kuliah:</span>
                        <span className="font-semibold text-right">{selectedSchedule ? selectedSchedule.mata_kuliah : 'Tidak ada jadwal reguler'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-600">Dosen Pengampu:</span>
                        <span className="font-medium text-right">{selectedSchedule ? selectedSchedule.nama_dosen : '-'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-600">Jadwal &amp; Durasi:</span>
                        <span className="font-mono-num font-semibold text-right">
                          {selectedSchedule ? `${selectedSchedule.hari}, ${selectedSchedule.jam_mulai}–${selectedSchedule.jam_selesai}` : '-'}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-zinc-300">
                        <p className="text-xs font-semibold text-zinc-700 mb-1">Daftar Otomatis 32 Mahasiswa:</p>
                        <div className="max-h-28 overflow-y-auto text-xs font-mono-num text-zinc-700 bg-white/70 p-2 rounded border border-zinc-300">
                          {(selectedSchedule ? selectedSchedule.daftar_mahasiswa : generateStudents(kbmKelas)).map((m) => (
                            <div key={m}>{m}</div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button type="submit" className="w-full py-2.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-sm cursor-pointer">
                      Check-In KBM (Auto-Accept)
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleNonKbmSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">Nama Ketua Kelompok</label>
                        <input
                          type="text"
                          value={nonKbmKetua}
                          onChange={(e) => setNonKbmKetua(e.target.value)}
                          placeholder="Nama Ketua Kelompok"
                          className="w-full px-3 py-2 rounded border border-zinc-300 bg-white text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Tanggal Pemakaian</label>
                        <input
                          type="date"
                          value={nonKbmTanggal}
                          onChange={(e) => setNonKbmTanggal(e.target.value)}
                          className="w-full px-3 py-2 rounded border border-zinc-300 bg-white text-sm font-mono-num"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">Jam Mulai</label>
                        <input type="time" value={nonKbmMulai} onChange={(e) => setNonKbmMulai(e.target.value)} className="w-full px-3 py-2 rounded border border-zinc-300 bg-white text-sm font-mono-num" required />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Jam Selesai</label>
                        <input type="time" value={nonKbmSelesai} onChange={(e) => setNonKbmSelesai(e.target.value)} className="w-full px-3 py-2 rounded border border-zinc-300 bg-white text-sm font-mono-num" required />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Daftar Anggota Kelompok (pisahkan dengan koma)</label>
                      <textarea
                        rows={2}
                        value={nonKbmAnggota}
                        onChange={(e) => setNonKbmAnggota(e.target.value)}
                        placeholder="Budi, Siti, Reza"
                        className="w-full px-3 py-2 rounded border border-zinc-300 bg-white text-sm"
                        required
                      />
                    </div>

                    {nonKbmError && (
                      <p className="text-xs font-semibold text-red-700 bg-red-100 border border-red-300 rounded p-2.5">{nonKbmError}</p>
                    )}

                    <button type="submit" className="w-full py-2.5 rounded bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-sm cursor-pointer">
                      Ajukan Peminjaman Non-KBM (Auto-Accept)
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL LOST & FOUND */}
      {lfOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="surface-card rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-300 pb-3">
              <h3 className="text-lg font-bold">Lapor Barang Temuan</h3>
              <button onClick={() => setLfOpen(false)} type="button" className="text-sm font-semibold px-2.5 py-1 rounded bg-zinc-200 hover:bg-zinc-300 cursor-pointer">Tutup</button>
            </div>
            <form onSubmit={handleLfSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nama &amp; Ciri Barang</label>
                <input type="text" value={lfBarang} onChange={(e) => setLfBarang(e.target.value)} placeholder="Contoh: Tumbler Hitam" className="w-full px-3 py-2 rounded border border-zinc-300 bg-white text-sm" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Ruangan Ditemukan</label>
                  <select value={lfRoomId} onChange={(e) => setLfRoomId(e.target.value)} className="w-full px-3 py-2 rounded border border-zinc-300 bg-white text-sm font-mono-num">
                    {state.rooms.map((r) => (
                      <option key={r.id} value={r.id}>{r.kode_unik}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Hari &amp; Jam Temuan</label>
                  <div className="flex gap-1">
                    <select value={lfHari} onChange={(e) => setLfHari(e.target.value)} className="w-1/2 px-2 py-2 rounded border border-zinc-300 bg-white text-xs">
                      <option value="Senin">Senin</option>
                      <option value="Selasa">Selasa</option>
                      <option value="Rabu">Rabu</option>
                      <option value="Kamis">Kamis</option>
                    </select>
                    <input type="time" value={lfJam} onChange={(e) => setLfJam(e.target.value)} className="w-1/2 px-2 py-2 rounded border border-zinc-300 bg-white text-xs font-mono-num" required />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Identitas Pelapor &amp; Prodi/Kelas</label>
                <input type="text" value={lfPelapor} onChange={(e) => setLfPelapor(e.target.value)} placeholder="Contoh: Mhs TRPL-A" className="w-full px-3 py-2 rounded border border-zinc-300 bg-white text-sm" required />
              </div>
              <button type="submit" className="w-full py-2.5 rounded bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-sm cursor-pointer">
                Terbitkan ke Board (Schedule Track &amp; Check)
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
