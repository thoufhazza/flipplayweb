# Dokumentasi Endpoint API FlipPlay

Base URL lokal: `http://127.0.0.1:8000/api`

- **Auth** "Bearer" berarti wajib header `Authorization: Bearer <token>` (token dari login).
- **Role** "-" berarti tidak dibatasi role. Respons selalu JSON.

## Ringkasan

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| POST | `/api/auth/register` | Tidak | - | Mendaftarkan akun baru (role selalu `user`) |
| POST | `/api/auth/login` | Tidak | - | Login, mengembalikan token JWT dan data user |
| GET | `/api/auth/me` | Bearer | user, creator | Profil pengguna yang sedang login |
| POST | `/api/auth/logout` | Bearer | user, creator | Logout, token masuk blacklist |
| GET | `/api/media` | Tidak | - | Daftar konten (pagination 10/halaman, `?page=`, `?search=`) |
| GET | `/api/media/{id}` | Tidak | - | Detail satu konten |
| GET | `/api/users/{id}/collection` | Bearer | user, creator (pemilik) | Koleksi milik sendiri |
| POST | `/api/users/{id}/collection` | Bearer | user, creator (pemilik) | Tambah konten ke koleksi (`media_id`) |
| DELETE | `/api/users/{id}/collection/{media}` | Bearer | user, creator (pemilik) | Hapus konten dari koleksi |
| GET | `/api/creator/media` | Bearer | creator | Daftar konten (Creator Studio) |
| POST | `/api/creator/media` | Bearer | creator | Tambah konten, mendukung upload `thumbnail` |
| GET | `/api/creator/media/{id}` | Bearer | creator | Detail konten |
| PATCH | `/api/creator/media/{id}` | Bearer | creator | Ubah konten. Dengan file: `POST` + field `_method=PATCH` |
| DELETE | `/api/creator/media/{id}` | Bearer | creator | Hapus konten beserta file cover |

## Body request

| Endpoint | Body |
|---|---|
| register | `name` (wajib), `email` (wajib, unik), `password` (wajib, min 8). Field `role` diabaikan |
| login | `email`, `password` |
| media (store/update) | `title` (wajib, unik), `type` (wajib), `genre` (wajib), `score` (0-10), `episodes` (integer), `thumbnail` (file: jpg/jpeg/png/webp, maks 2 MB) |
| collection (POST) | `media_id` (wajib, id konten yang ada) |

Upload file memakai `multipart/form-data`. Untuk mengubah konten sambil mengganti file, kirim `POST`
ke `/api/creator/media/{id}` dengan tambahan field `_method=PATCH` (PHP tidak membaca multipart pada PATCH asli).

## Contoh respons

Login `200`:
```json
{
  "message": "Login successfully",
  "user": { "id": 1, "name": "FlipPlay Creator", "email": "creator@flipplay.test", "role": "creator" },
  "token": "eyJ0eXAiOiJKV1Qi...",
  "token_type": "bearer",
  "expires_in": 3600
}
```
Respons login/register **tidak** dibungkus `data`. Respons media memakai `data` (dan `meta` untuk pagination):
```json
{
  "data": {
    "id": 6, "title": "Konten Baru", "type": "anime", "genre": "Action",
    "score": 8.5, "episodes": 12,
    "thumbnail_path": "thumbnails/abc.png",
    "thumbnail_url": "http://127.0.0.1:8000/storage/thumbnails/abc.png"
  }
}
```
Validasi gagal `422`:
```json
{ "message": "Judul media wajib diisi.", "errors": { "title": ["Judul media wajib diisi."] } }
```

## Kode status

| Kode | Arti |
|---|---|
| 200 / 201 | Berhasil / berhasil dibuat |
| 401 | Belum login, token tidak valid, kedaluwarsa, atau sudah logout |
| 403 | Sudah login tetapi role tidak berhak (atau bukan pemilik koleksi) |
| 404 | Data tidak ditemukan |
| 409 | Data sudah ada (konten sudah ada di koleksi) |
| 422 | Validasi gagal (lihat `errors` per field) |
