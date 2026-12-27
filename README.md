# FlipPlay

Platform katalog hiburan digital (anime, drama, manga, light novel). Proyek praktikum **Pemrograman Web**
(Modul 4 sampai 6): **REST API Laravel** dengan JWT, role, dan upload file, dihubungkan ke
**frontend JavaScript murni** dengan Tailwind CSS.

## Fitur

- Katalog konten dari API di halaman utama: pencarian, pagination, loading state, dan pesan error.
- Register, login, dan logout dengan JWT. Token dilampirkan otomatis ke setiap request lewat satu fungsi `apiFetch`.
- Role `user` dan `creator`. Menu dan halaman **Creator Studio** hanya untuk creator (route guard di frontend, `auth:api` + `role:creator` di backend).
- Creator menambah, mengubah, dan menghapus konten, termasuk upload cover dengan `FormData`.
- Error validasi (422) tampil per field. Token kedaluwarsa (401) mengembalikan pengguna ke login dengan pesan jelas. Akses ditolak (403) tampil sebagai pesan, bukan crash.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Backend | Laravel 13, PHP 8.3+, MySQL, JWT (`php-open-source-saver/jwt-auth`) |
| Frontend | HTML, JavaScript murni (`fetch`), Tailwind CSS v4 |
| Pengujian | PHPUnit (backend), Postman Collection |

## Struktur Folder

```
flipplayweb/                   (akar repo)
├── flipplay-api/              Backend Laravel (REST API)
│   ├── app/Http/Controllers   AuthController, MediaController, UserCollectionController
│   ├── app/Http/Middleware    CheckRole (alias "role")
│   ├── config/cors.php        CORS (origin diatur lewat .env)
│   ├── database/seeders       CreatorSeeder, DemoUserSeeder, MediaSeeder
│   ├── postman/               Postman Collection
│   └── routes/api.php         public / protected / creator
├── src/                       Frontend statis
│   ├── config.js              Alamat API (dibuat oleh npm run build:config)
│   ├── api.js                 apiFetch, sesi login, helper UI
│   ├── index.html + script.js Halaman utama (katalog dari API)
│   ├── login.html, register.html + auth.js
│   ├── studio.html + studio.js Creator Studio (khusus creator)
│   └── main.css, output.css   Sumber dan hasil build Tailwind
├── scripts/build-config.js    Pembuat src/config.js
├── backend/                   Latihan OOP PHP dari modul sebelumnya (tidak dipakai)
├── package.json               Script npm (build:config, build:css, serve)
├── composer.json              Dependency PHP di root
├── API.md                     Dokumentasi endpoint
└── README.md
```

## Akun Demo

| Role | Email | Password | Akses |
|---|---|---|---|
| user | `user@flipplay.test` | `user12345` | Lihat katalog, koleksi pribadi |
| creator | `creator@flipplay.test` | `creator123` | Semua akses user + Creator Studio |

Akun baru dari halaman Daftar selalu berole `user`. Akun creator hanya bisa dibuat lewat seeder.

## Mengambil Proyek

```bash
git clone https://github.com/thoufhazza/flipplayweb.git
cd flipplayweb
```

## Menjalankan Backend

Prasyarat: PHP 8.3+, Composer, MySQL (mis. XAMPP).

```bash
cd flipplay-api
composer install
cp .env.example .env            # Windows: copy .env.example .env
# buat database kosong "flipplay_api" di MySQL, sesuaikan DB_* di .env bila perlu
php artisan key:generate
php artisan jwt:secret
php artisan migrate --seed
php artisan storage:link
php artisan serve               # http://127.0.0.1:8000
```

Variabel penting di `.env`: `JWT_SECRET`, `DB_*`, dan `CORS_ALLOWED_ORIGINS` (alamat **frontend**, pisahkan dengan koma,
tanpa `/` di akhir). Setelah mengubah `.env`, jalankan `php artisan config:clear`.

`storage:link` wajib agar file cover yang diunggah bisa dibuka lewat URL.

## Menjalankan Frontend

Prasyarat: Node.js dan PHP (PHP hanya dipakai sebagai web server statis). Dari akar repo:

```bash
npm install
npm run build:config            # membuat src/config.js (alamat API)
php -S localhost:5500 -t src    # atau: npm run serve
```

Buka `http://localhost:5500`. Backend harus sudah berjalan, dan `http://localhost:5500` harus ada di
`CORS_ALLOWED_ORIGINS` (sudah termasuk secara default).

### Mengubah alamat API

`npm run build:config` menulis `src/config.js`. Nilai diambil dari (urutan prioritas):

| Sumber | Contoh |
|---|---|
| Argumen | `npm run build:config -- https://flipplay.up.railway.app/api` |
| Environment variable | PowerShell: `$env:API_BASE_URL="https://.../api"; npm run build:config`<br>CMD: `set API_BASE_URL=https://.../api&& npm run build:config`<br>Linux/macOS: `API_BASE_URL=https://.../api npm run build:config` |
| File `.env` di root | `API_BASE_URL=http://127.0.0.1:8000/api` |
| Default | `http://127.0.0.1:8000/api` |

Jalankan ulang setiap kali alamat API berubah. Jangan edit `src/config.js` manual karena akan tertimpa.

### Tailwind CSS

Setelah mengubah kelas Tailwind: `npm run build:css` (sekali) atau `npm run watch:css` (otomatis).

## Alur Demo

1. **Daftar** akun baru, lalu **Masuk** (role `user`). Menu *Creator Studio* tidak tampil.
2. Buka `studio.html` langsung sebagai user: dialihkan ke halaman login (route guard).
3. Masuk sebagai **creator**: menu *Creator Studio* tampil.
4. Tambah konten dengan data kosong: error muncul per field. Isi data valid dan pilih cover (jpg/png/webp, maks 2 MB).
5. Konten baru langsung tampil di halaman utama, file cover dapat dibuka lewat URL dari API.
6. Ubah dan hapus konten (hapus meminta konfirmasi).
7. Hapus token lewat DevTools (Application, Local Storage), lalu lakukan aksi di studio: kembali ke login dengan pesan sesi berakhir.
8. Masuk lagi lalu **Logout**. Token lama ditolak server (401).

## Dokumentasi dan Pengujian

- Daftar endpoint, body request, dan contoh respons: [`API.md`](API.md)
- Test backend: `cd flipplay-api && php artisan test`
- Postman: import `flipplay-api/postman/FlipPlay.postman_collection.json`, jalankan folder berurutan
  (prasyarat: `php artisan migrate:fresh --seed`). Request upload membutuhkan file gambar yang dipilih manual pada baris `thumbnail`.

## Catatan Keamanan

- Token JWT disimpan di `localStorage`, sehingga bisa dibaca skrip apa pun di halaman. Karena itu seluruh teks dari API
  di-escape sebelum ditampilkan (`escapeHtml`) agar judul konten tidak dapat menjalankan skrip (XSS).
- Menyembunyikan menu dan route guard di frontend hanya kosmetik. Proteksi sebenarnya ada di backend: middleware `auth:api` dan `role:creator`.
- Jangan commit file `.env`. Gunakan `.env.example` sebagai panduan.

## Deploy (ringkas)

- **Backend (Railway):** isi `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY`, `JWT_SECRET`, `DB_*`, dan
  `CORS_ALLOWED_ORIGINS=https://<domain-frontend>.vercel.app`. Jalankan `php artisan migrate --force --seed`
  dan `php artisan storage:link`, serta pasang Volume di `/app/storage/app/public` agar file upload tidak hilang.
- **Frontend (Vercel):** Framework Preset *Other*, Output Directory `src`, Build Command `npm run build:config`, dan isi
  Environment Variable `API_BASE_URL=https://<service>.up.railway.app/api` di dashboard Vercel.
