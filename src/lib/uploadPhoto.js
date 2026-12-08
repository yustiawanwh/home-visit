// src/lib/uploadPhoto.js (Vite)
// Foto dikecilkan dan digambar ulang di canvas sebelum dikirim, jadi EXIF/lokasi ikut hilang.
import { supabase } from './supabaseClient.js';

const FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/photos`;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY;

export async function compressImage(file, maxSide = 1600, quality = 0.8) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close?.();
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
  if (!blob) throw new Error('Foto tidak bisa diproses');
  return blob;
}

async function authHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Belum login');
  return { Authorization: `Bearer ${session.access_token}`, apikey: ANON };
}

// itemKey: mis. 'meja_belajar'. onProgress(0..100) untuk batang kemajuan di UI.
export async function uploadPhoto(itemKey, file, onProgress) {
  const blob = await compressImage(file);
  const headers = await authHeaders();
  const form = new FormData();
  form.append('item_key', itemKey);
  form.append('file', blob, 'foto.jpg');

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', FN);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error('Tidak ada koneksi'));
    xhr.onload = () => {
      let body = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* abaikan */ }
      xhr.status < 300 ? resolve(body.photo) : reject(new Error(body.error ?? 'Gagal mengunggah'));
    };
    xhr.send(form);
  });
}

// <img src> tidak bisa membawa header login, jadi ambil sebagai blob lalu buat alamat sementara.
export async function fetchPhotoUrl(photoId) {
  const res = await fetch(`${FN}?id=${encodeURIComponent(photoId)}`, { headers: await authHeaders() });
  if (!res.ok) throw new Error('Foto tidak tersedia');
  return URL.createObjectURL(await res.blob());   // panggil URL.revokeObjectURL saat tidak dipakai
}

export async function deletePhoto(photoId) {
  const res = await fetch(`${FN}?id=${encodeURIComponent(photoId)}`, { method: 'DELETE', headers: await authHeaders() });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Gagal menghapus');
}
