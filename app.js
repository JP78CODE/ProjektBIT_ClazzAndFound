// ============================================================================
// CLAZZ — Frontend Logic, Booking & Smart Lost & Found (Schedule Track & Check)
// Dependencies: @supabase/supabase-js@2, html5-qrcode
// ============================================================================

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentAccessMethod = 'Kode_Unik';
let html5QrCode = null;

// 1. Monitoring 36 Ruangan (REQ-01)
export async function loadRooms(filterGedung = 'Semua') {
  let query = supabase.from('rooms').select('*').order('kode_unik', { ascending: true });
  if (filterGedung !== 'Semua') query = query.eq('gedung', filterGedung);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export function subscribeRealtime(onRoomsChange, onLostFoundChange) {
  return supabase
    .channel('clazz-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, onRoomsChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'lost_and_found' }, onLostFoundChange)
    .subscribe();
}

// 2. Akses Ruangan via QR / Kode Unik & Manajemen Kendala Hitam (REQ-02, REQ-07)
export async function accessRoom(kodeUnik, method = 'Kode_Unik') {
  const cleanCode = kodeUnik.trim().toUpperCase();
  const { data: room, error } = await supabase
    .from('rooms')
    .select('*')
    .eq('kode_unik', cleanCode)
    .single();

  if (error || !room) throw new Error(`Ruangan "${cleanCode}" tidak ditemukan.`);
  currentAccessMethod = method;

  if (room.status_warna === 'Hitam') {
    return {
      locked: true,
      room,
      message: `Formulir dikunci: ${room.keterangan_hitam || 'Sedang dalam perbaikan/kendala fasilitas.'}`
    };
  }
  return { locked: false, room };
}

export function startQrScanner(elementId, onScanSuccess, onScanError) {
  html5QrCode = new Html5Qrcode(elementId);
  html5QrCode.start(
    { facingMode: 'environment' },
    { fps: 10, qrbox: { width: 250, height: 250 } },
    async (decodedText) => {
      await stopQrScanner();
      onScanSuccess(decodedText);
    },
    (err) => { if (onScanError) onScanError(err); }
  );
}

export async function stopQrScanner() {
  if (html5QrCode && html5QrCode.isScanning) await html5QrCode.stop();
}

// 3. Jalur A — KBM Otomatis 32 Mahasiswa (REQ-03, REQ-06)
export async function fetchKbmSchedule(roomId, hariIni) {
  const { data, error } = await supabase
    .from('academic_schedules')
    .select('*')
    .eq('room_id', roomId)
    .eq('hari', hariIni)
    .limit(1)
    .single();
  return error ? null : data;
}

export async function submitKbmBooking({ roomId, ketuaKelas, schedule }) {
  const today = new Date().toISOString().split('T')[0];
  const { error: bErr } = await supabase.from('room_bookings').insert({
    room_id: roomId,
    metode_akses: currentAccessMethod,
    jenis_kegiatan: 'KBM',
    penanggung_jawab: ketuaKelas.trim(),
    daftar_pengguna: schedule.daftar_mahasiswa,
    tanggal_pakai: today,
    jam_mulai: schedule.jam_mulai,
    jam_selesai: schedule.jam_selesai,
    status_approval: 'Accepted'
  });
  if (bErr) throw bErr;

  const { error: rErr } = await supabase.from('rooms').update({ status_warna: 'Merah' }).eq('id', roomId);
  if (rErr) throw rErr;
  return { status: 'Accepted', newColor: 'Merah' };
}

// 4. Jalur B — Non-KBM & Validasi Akhir Pekan (REQ-04, REQ-05, REQ-06)
export function validateNonKbmDate(tanggalPakaiStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(tanggalPakaiStr + 'T00:00:00');
  const dow = target.getDay(); // 0 = Minggu, 6 = Sabtu

  if (target > today && dow !== 0 && dow !== 6) {
    return { valid: false, message: 'Pemesanan jauh-jauh hari hanya berlaku untuk hari Sabtu & Minggu.' };
  }
  return { valid: true, isFutureWeekend: target > today };
}

export async function submitNonKbmBooking({ roomId, ketuaKelompok, anggotaList, tanggalPakai, jamMulai, jamSelesai }) {
  const check = validateNonKbmDate(tanggalPakai);
  if (!check.valid) throw new Error(check.message);

  const { error: bErr } = await supabase.from('room_bookings').insert({
    room_id: roomId,
    metode_akses: currentAccessMethod,
    jenis_kegiatan: 'Non-KBM',
    penanggung_jawab: ketuaKelompok.trim(),
    daftar_pengguna: anggotaList,
    tanggal_pakai: tanggalPakai,
    jam_mulai: jamMulai,
    jam_selesai: jamSelesai,
    status_approval: 'Accepted'
  });
  if (bErr) throw bErr;

  const newColor = check.isFutureWeekend ? 'Kuning' : 'Merah';
  const { error: rErr } = await supabase.from('rooms').update({ status_warna: newColor }).eq('id', roomId);
  if (rErr) throw rErr;
  return { status: 'Accepted', newColor };
}

// 5. Jalur C — Smart Lost & Found: Schedule Track & Check (REQ-08)
export async function reportLostAndFound({ roomId, namaBarang, pelaporNamaProdi, hariIni, jamSekarang }) {
  // Langkah 1: Telusuri jadwal KBM tepat sebelum jam temuan
  const { data: prevSchedule } = await supabase
    .from('academic_schedules')
    .select('prodi_kelas, jam_mulai, jam_selesai')
    .eq('room_id', roomId)
    .eq('hari', hariIni)
    .lte('jam_selesai', jamSekarang)
    .order('jam_selesai', { ascending: false })
    .limit(1)
    .single();

  // Langkah 2: Fallback ke room_bookings hari ini jika tidak ada di jadwal KBM
  let penggunaSebelumnya = 'Tidak Terdeteksi';
  if (prevSchedule) {
    penggunaSebelumnya = `${prevSchedule.prodi_kelas} | ${prevSchedule.jam_mulai.slice(0, 5)}–${prevSchedule.jam_selesai.slice(0, 5)}`;
  } else {
    const today = new Date().toISOString().split('T')[0];
    const { data: prevBooking } = await supabase
      .from('room_bookings')
      .select('penanggung_jawab, jenis_kegiatan, jam_mulai, jam_selesai')
      .eq('room_id', roomId)
      .eq('tanggal_pakai', today)
      .lte('jam_selesai', jamSekarang)
      .order('jam_selesai', { ascending: false })
      .limit(1)
      .single();
    if (prevBooking) {
      penggunaSebelumnya = `${prevBooking.jenis_kegiatan} (${prevBooking.penanggung_jawab}) | ${prevBooking.jam_mulai.slice(0, 5)}–${prevBooking.jam_selesai.slice(0, 5)}`;
    }
  }

  // Langkah 3: Simpan ke Lost & Found Board
  const { data, error } = await supabase
    .from('lost_and_found')
    .insert({
      room_id: roomId,
      nama_barang: namaBarang.trim(),
      pelapor_nama_prodi: pelaporNamaProdi.trim(),
      prodi_pengguna_sebelumnya: penggunaSebelumnya,
      status_klaim: 'Tersedia'
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}
