# FlipPlay API (backend)

REST API Laravel untuk FlipPlay: autentikasi JWT, role `user` / `creator`, Creator Studio, dan upload cover.

Panduan lengkap (instalasi, menjalankan frontend, akun demo, deploy) ada di [`../README.md`](../README.md),
daftar endpoint di [`../API.md`](../API.md).

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
php artisan migrate --seed
php artisan storage:link
php artisan serve
php artisan test
```

Akun demo: `creator@flipplay.test` / `creator123` dan `user@flipplay.test` / `user12345`.
