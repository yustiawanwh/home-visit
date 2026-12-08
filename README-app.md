# Home Visit (Vite)

Alur murid lengkap: login nama ibu + tanggal lahir lalu PIN, alamat dan lokasi, jadwal kunjungan, agama, survey 3 bagian (foto opsional), beranda. Responsif untuk HP, tablet, dan laptop; mode terang/gelap mengikuti sistem dan bisa diganti manual.

## Jalankan
    npm install
    npm run dev        # mode DEMO jika .env belum diisi
    npm run build

## Mode DEMO dan mode asli
Tanpa `.env`, semua data disimpan di peramban (localStorage) supaya seluruh alur bisa dicoba. Di mode demo, nama ibu yang mengandung kata "kembar" memicu langkah NIS; PIN benar disimpan saat aktivasi; salah PIN 5 kali mengunci akun.
Untuk mode asli, salin `.env.example` menjadi `.env`, isi URL dan kunci anon Supabase, lalu pasang `schema.sql`, `schema-login.sql`, dan Edge Function sesuai README-login.md.

## Responsif
- HP: satu kolom, tombol aksi menempel di bawah.
- Tablet (>=720 px): kolom lebih lebar, kartu survey dua kolom, beranda dua kolom.
- Laptop (>=1100 px): panel biru di kiri, formulir di tengah-kanan.

## Dashboard wali kelas
Di layar login murid, ketuk "Masuk sebagai guru". Mode demo menerima email dan kata sandi apa saja dan memuat 8 murid contoh. Isinya: kunjungan berikutnya dengan tombol Google Maps, kemajuan kelas, daftar murid dengan pencarian dan penyaring status, detail murid (alamat, jadwal tersedia, penjadwalan kunjungan, verifikasi Sesuai/Berbeda per jawaban, kondisi ekonomi yang hanya terlihat guru, reset PIN), dan rute kunjungan.
Mode asli: guru masuk dengan email dan kata sandi Supabase Auth, perannya `wali_kelas` atau `admin` di tabel `profiles`, dan kelas dicocokkan lewat `classes.homeroom_id`. Koordinat sekolah untuk pengurutan jarak ada di `SCHOOL` pada `src/lib/teacher.js` (sementara titik perkiraan, ganti dengan yang benar).

## Prospek lulusan
Survey bagian 3 kini menanyakan bidang pekerjaan (kerja), jurusan (kuliah), atau bidang usaha (wirausaha), opsional dan dengan saran isian yang tetap bisa diganti teks bebas. Tab Prospek di dashboard wali kelas merangkum jumlah per rencana dan per bidang/jurusan, lengkap dengan nama murid. Database yang sudah berjalan perlu menjalankan `schema-prospek.sql` sekali.

## Foto survey (Nextcloud sekolah)
Murid mengunggah dan guru melihat foto HANYA lewat Edge Function `photos` (lihat README-edge.md). Fungsi itu satu-satunya yang berbicara dengan Worker/Nextcloud sekolah. Di detail murid, guru melihat galeri foto dengan pembesar. Tanpa fungsi `photos`, unggahan gagal dan survey tetap bisa dikirim tanpa foto.

## Belum ada
Peta sungguhan (lokasi memakai GPS peramban dan tautan Google Maps), PWA/offline. Mode asli belum diuji ke Supabase sungguhan.

## Deploy ke GitHub Pages
1. Buat repositori di GitHub, unggah seluruh isi folder ini (termasuk `.github` dan `package-lock.json`).
2. Settings > Pages > Source: **GitHub Actions**.
3. Push ke cabang `main`; tab Actions menjalankan build dan deploy otomatis. Alamatnya `https://USERNAME.github.io/NAMA-REPO/`.
4. Untuk mode asli: Settings > Secrets and variables > Actions > tab Variables, tambah `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`, lalu jalankan ulang workflow. Kunci anon memang publik; JANGAN pernah memasukkan service role key, MOTHER_PEPPER, atau TOKEN_SECRET ke repositori.
5. Di Edge Function `student-login` dan `photos`, set `ALLOWED_ORIGIN=https://USERNAME.github.io` (tanpa nama repo dan tanpa garis miring di akhir).
