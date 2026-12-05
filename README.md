# Portal Penerimaan Mahasiswa Baru

Portal ini berjalan dengan Next.js, Supabase Auth/Postgres, dan Cloudflare R2.

## Menjalankan secara lokal

1. Pastikan `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, serta kredensial bucket R2 tersedia pada `.env.local`/`.env` (atau salin `.env.example` lalu isi nilainya). `SUPABASE_SERVICE_ROLE_KEY` hanya untuk server dan pengaturan environment Vercel; jangan beri awalan `NEXT_PUBLIC_` atau mengeksposnya di browser.
2. Jalankan `supabase/schema.sql` melalui Supabase SQL Editor.
3. Jalankan `npm install`, lalu `npm run dev`.

Beranda dan halaman informasi dapat dilihat tanpa login. Halaman `/login` menampilkan pilihan login pendaftar atau admin, sedangkan **Daftar sekarang** membuka formulir pendaftaran. Setelah login, fitur pendaftar memiliki URL masing-masing: `/pendaftaran` (ringkasan), `/pendaftaran/biodata`, `/pendaftaran/riwayat-pendidikan`, `/pendaftaran/informasi-keluarga`, `/pendaftaran/riwayat-organisasi`, `/pendaftaran/pilihan-studi`, `/pendaftaran/unggah-berkas`, `/pendaftaran/verifikasi-berkas`, `/pendaftaran/hasil-seleksi`, dan `/pendaftaran/bukti-pendaftaran`. Fitur admin tersedia di `/admin`, `/admin/pendaftar`, `/admin/verifikasi-berkas`, `/admin/hasil-seleksi`, `/admin/program-studi`, `/admin/jalur-pendaftaran`, `/admin/jadwal-penerimaan`, dan `/admin/pengumuman`; semuanya memerlukan login. Akun baru otomatis menjadi pendaftar; Supabase Auth dapat meminta konfirmasi email sebelum akun bisa masuk. Untuk menetapkan akun panitia, minta operator tepercaya mengubah profil akun tersebut lewat SQL Editor:

```sql
update public.profiles
set role = 'admin'
where user_id = (select id from auth.users where email = 'admin@domain-anda.id');
```

Jangan menyediakan pendaftaran mandiri untuk peran admin. Profil harus sudah ada sebelum peran diubah; akun baru tidak dapat mengangkat dirinya sendiri.

## Cloudflare R2

Buat bucket R2 privat, lalu atur `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, dan `R2_BUCKET_NAME`. Endpoint upload hanya menerima pengguna yang sudah login, memeriksa pemilik nomor pendaftaran, dan membatasi dokumen ke PDF/JPG/PNG/WEBP berukuran maksimal 5 MB. Referensi file disimpan server-side; endpoint finalisasi memeriksa ulang keberadaan semua file wajib di R2 sebelum mengirim status ke database. Panitia membuka berkas melalui URL sementara yang kedaluwarsa setelah 60 detik; jangan menjadikan bucket dokumen pendaftar publik.

## Jika pendaftaran gagal di Supabase

- Formulir pendaftaran dan reset meminta kata sandi minimal 8 karakter. Huruf besar, angka, dan simbol tidak diwajibkan. Supabase tetap dapat menerapkan batas minimum yang lebih tinggi melalui konfigurasi Auth proyek.
- Jika konfirmasi email aktif, pendaftar perlu membuka tautan konfirmasi sebelum masuk. Profil dibuat setelah login pertama yang berhasil.
- Untuk tautan lupa kata sandi, tambahkan alamat lokal `http://localhost:3000/login` dan alamat situs production `https://domain-anda/login` ke **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.
- `Database error saving new user` berasal dari Supabase Auth sebelum aplikasi membuat profil. Periksa **Supabase Dashboard → Logs → Auth/Postgres** pada waktu percobaan; periksa juga trigger/function kustom pada `auth.users`. Pastikan trigger tidak mengharuskan kolom yang tidak tersedia atau menulis ke tabel profil dengan policy yang menolak insert.
- Jalankan `supabase/schema.sql` di SQL Editor. Migrasi ini menambahkan `portal_content` serta kolom `documents`, `review_note`, dan `biodata_details` yang dibutuhkan portal.

## Deploy ke Vercel

Hubungkan repositori GitHub ke Vercel, tambahkan variabel Supabase dan R2 pada pengaturan proyek Vercel, lalu deploy. Tambahkan `SUPABASE_SERVICE_ROLE_KEY` sebagai environment variable server-only. Jalankan skema SQL di proyek Supabase yang sama setelah perubahan schema. Build dijalankan dengan `npm run build`.

Fungsi database `submit_pmb_application()` memeriksa kelengkapan biodata, pilihan studi, dan referensi seluruh berkas sebelum mengubah status menjadi diajukan. Trigger profil mencegah pendaftar mengubah status verifikasi, catatan panitia, hasil seleksi, identitas pendaftaran, atau waktu pembuatan secara langsung. Setelah perubahan skema, jalankan kembali `supabase/schema.sql` melalui Supabase SQL Editor.

Jadwal yang telah lewat ditandai selesai. Jadwal periode berikutnya tidak ditampilkan sebagai dibuka sampai panitia memasukkan jadwal terbaru melalui dashboard admin.
