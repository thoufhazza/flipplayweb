# FlipPlay

Platform hiburan digital (anime, drama, manga, light novel). Proyek praktikum Pemrograman Web:
**REST API Laravel** (JWT, role, upload file) + **frontend JavaScript murni** (Tailwind CSS).

## Teknologi

| Bagian | Teknologi |
|---|---|
| Backend | Laravel, MySQL, JWT (`php-open-source-saver/jwt-auth`) |
| Frontend | HTML, JavaScript murni (`fetch`), Tailwind CSS v4 |
| Pengujian | PHPUnit (backend), Postman Collection |

## Struktur folder

```
demo web/
├── flipplay-api/        Backend Laravel (REST API)
│   ├── app/Http/Controllers    AuthController, MediaController, UserCollectionController
│   ├── app/Http/Middleware     CheckRole (alias "role")
│   ├── config/cors.php         CORS (origin diatur lewat .env)
│   ├── database/seeders        CreatorSeeder, DemoUserSeeder, MediaSeeder
│   ├── postman/                Postman Collection
│   └── routes/api.php          public / protected / creator
├── src/                 Frontend statis
│   ├── config.js               BASE URL API (satu-satunya tempat mengubah alamat API)
│   ├── api.js                  apiFetch, sesi login, helper UI
│   ├── index.html + script.js  Halaman utama (katalog dari API)
│   ├── login.html, register.html + auth.js
│   └── studio.html + studio.js Creator Studio (khusus role creator)
├── API.md               Dokumentasi endpoint
└── README.md
```

## Akun demo

| Role | Email | Password | Akses |
|---|---|---|---|
| user | `user@flipplay.test` | `user12345` | Lihat katalog, koleksi pribadi |
| creator | `creator@flipplay.test` | `creator123` | Semua akses user + Creator Studio |

Akun baru lewat halaman **Daftar** selalu berole `user`. Akun creator hanya bisa dibuat lewat seeder.

## Menjalankan backend

Prasyarat: PHP 8.3+, Composer, MySQL (mis. XAMPP).

```bash
cd flipplay-api
composer install
cp .env.example .env          # Windows: copy .env.example .env
# buat database kosong "flipplay_api" di MySQL, sesuaikan DB_* di .env bila perlu
php artisan key:generate
php artisan jwt:secret
php artisan migrate --seed
php artisan storage:link
php artisan serve             # http://127.0.0.1:8000
```

Variabel penting di `.env`: `JWT_SECRET`, `DB_*`, dan `CORS_ALLOWED_ORIGINS`
(alamat **frontend**, pisahkan dengan koma). Setelah mengubah `.env`, jalankan `php artisan config:clear`.

## Menjalankan frontend

1. Pastikan backend berjalan di `http://127.0.0.1:8000`.
2. Buka folder `src/` dengan **Live Server** (VS Code, port 5501) lalu buka `index.html`.
   Port lain boleh, asalkan alamatnya terdaftar di `CORS_ALLOWED_ORIGINS`.
3. Alamat API diatur di `src/config.js`:
   ```js
   window.APP_CONFIG = { API_BASE_URL: "http://127.0.0.1:8000/api" };
   ```

Mengubah tampilan (kelas Tailwind) lalu membangun ulang CSS, dari folder `demo web/`:

```bash
npm install
npx @tailwindcss/cli -i ./src/main.css -o ./src/output.css --watch
```

## Alur demo

1. **Daftar** akun baru, lalu **Masuk** (role `user`). Menu *Creator Studio* tidak tampil.
2. Buka `studio.html` langsung sebagai user: dialihkan ke halaman login (route guard).
3. Masuk sebagai **creator**: menu *Creator Studio* tampil.
4. Tambah konten dengan data kosong: error muncul per field. Isi data valid dan pilih cover (jpg/png/webp, maks 2 MB).
5. Konten baru langsung tampil di halaman utama, file cover dapat dibuka lewat URL dari API.
6. Ubah dan hapus konten (hapus meminta konfirmasi).
7. Hapus token lewat DevTools (Application, Local Storage), lalu lakukan aksi di studio: kembali ke login dengan pesan sesi berakhir.
8. Masuk lagi lalu **Logout**. Token lama ditolak server (401).

## Pengujian

```bash
cd flipplay-api
php artisan test              # 21 tes: auth, role, upload, CORS, seeder
```

Postman: import `flipplay-api/postman/FlipPlay.postman_collection.json`, jalankan folder 1 sampai 6
berurutan (prasyarat: `php artisan migrate:fresh --seed`). Request di folder *File Upload* membutuhkan
file gambar yang dipilih manual pada baris `thumbnail`.

## Catatan keamanan

- Token JWT disimpan di `localStorage`. Karena itu seluruh teks dari API di-escape sebelum ditampilkan
  (`escapeHtml`) agar judul konten tidak dapat menjalankan skrip (XSS).
- Menyembunyikan menu / route guard di frontend hanya kosmetik. Proteksi sebenarnya ada di backend:
  middleware `auth:api` dan `role:creator`.
- Jangan commit file `.env`. Gunakan `.env.example` sebagai panduan.

## Deploy (ringkas)

- **Backend (Railway):** isi `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY`, `JWT_SECRET`, `DB_*`, dan
  `CORS_ALLOWED_ORIGINS=https://<domain-frontend>.vercel.app`. Jalankan `php artisan migrate --force --seed`
  dan `php artisan storage:link`, serta pasang Volume di `/app/storage/app/public` agar file upload tidak hilang.
- **Frontend (Vercel):** Framework Preset *Other*, Output Directory `src`. Ubah `API_BASE_URL` di
  `src/config.js` ke `https://<service>.up.railway.app/api` sebelum deploy.
