# CIYAN IMUT — Supabase Version

Website dashboard pastel floral-fairy untuk mengatur:

- Login/Register
- Dashboard statistik
- My Music CRUD, upload file audio atau direct link audio, audio player
- Favorite CRUD + kategori custom
- Album Foto CRUD, upload file foto atau URL gambar + kategori custom
- Catatan CRUD + pin + kategori
- Activity CRUD + status + kategori
- Setting akun: ubah nama, bio, password, dan foto profile
- Database memakai Supabase Database/PostgreSQL
- Upload file memakai Supabase Storage
- Hosting cocok di Vercel

---

## 1. Install project

```bash
npm install
```

Lalu buat file `.env` dari `.env.example`:

```bash
cp .env.example .env
```

Isi:

```env
VITE_SUPABASE_URL=https://PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=ANON_KEY_KAMU
```

Ambil nilainya dari:

**Supabase Dashboard > Project Settings > API**

---

## 2. Setup Supabase

### A. Aktifkan Authentication

Masuk ke:

**Supabase Dashboard > Authentication > Providers**

Aktifkan **Email**.

Kalau kamu mau register langsung bisa login tanpa verifikasi email:

**Authentication > Providers > Email > Confirm email = OFF**

Kalau tetap ON, user harus cek email dulu.

### B. Jalankan SQL database

Masuk ke:

**Supabase Dashboard > SQL Editor > New Query**

Copy semua isi file:

```txt
supabase-schema.sql
```

Lalu klik **Run**.

SQL ini otomatis membuat:

- table `profiles`
- table `categories`
- table `music`
- table `favorites`
- table `photos`
- table `notes`
- table `activities`
- bucket storage `ciyan-avatars`
- bucket storage `ciyan-photos`
- bucket storage `ciyan-music`
- RLS policy supaya data user tidak campur dengan user lain

---

## 3. Jalankan lokal

```bash
npm run dev
```

Buka link yang muncul, biasanya:

```txt
http://localhost:5173
```

---

## 4. Deploy ke Vercel

Upload project ke GitHub, lalu import ke Vercel.

Di Vercel buka:

**Project > Settings > Environment Variables**

Tambahkan:

```env
VITE_SUPABASE_URL=https://PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=ANON_KEY_KAMU
```

Lalu deploy ulang.

Build setting Vercel:

```txt
Framework Preset: Vite
Build Command: npm run build
Output Directory: dist
Install Command: npm install
```

---

## 5. Catatan penting

### Musik dari link

Link musik harus direct audio link, contoh:

```txt
https://domain.com/lagu.mp3
```

Link YouTube biasa tidak bisa langsung diputar oleh audio player HTML.

### Upload file

Upload file memakai Supabase Storage:

- foto profile maksimal 5 MB
- album foto maksimal 10 MB
- file music maksimal 50 MB

Batas itu bisa diubah di `supabase-schema.sql` bagian `file_size_limit`.

### Keamanan

Project ini memakai Row Level Security, jadi user hanya bisa mengakses data miliknya sendiri.

---

## 6. Struktur file

```txt
ciyan-imut-supabase/
├── index.html
├── package.json
├── vercel.json
├── .env.example
├── supabase-schema.sql
├── README.md
└── src/
    ├── main.js
    └── styles.css
```

---

## 7. Troubleshooting

### Error Supabase belum disambungkan

Pastikan file `.env` sudah ada dan isinya benar.

Setelah mengubah `.env`, matikan server lalu jalankan ulang:

```bash
npm run dev
```

### Upload file gagal

Pastikan `supabase-schema.sql` sudah dijalankan sampai selesai dan bucket storage sudah muncul di:

**Storage > Buckets**

Harus ada:

- `ciyan-avatars`
- `ciyan-photos`
- `ciyan-music`

### Register berhasil tapi tidak bisa login

Kemungkinan email confirmation masih aktif. Cek email untuk verifikasi, atau matikan confirm email di Supabase Authentication.
