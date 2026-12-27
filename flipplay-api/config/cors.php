<?php

/*
|--------------------------------------------------------------------------
| Cross-Origin Resource Sharing (CORS)
|--------------------------------------------------------------------------
|
| allowed_origins berisi alamat FRONTEND (bukan alamat API), lengkap dengan
| scheme dan tanpa tanda "/" di belakang. Nilainya diatur lewat .env supaya
| tidak perlu mengubah kode saat pindah dari local ke production:
|
|   CORS_ALLOWED_ORIGINS=http://127.0.0.1:5501,https://flipplay.vercel.app
|
*/

return [

    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', env(
            'CORS_ALLOWED_ORIGINS',
            'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5500,http://127.0.0.1:5500,http://localhost:5501,http://127.0.0.1:5501'
        ))
    ))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // JWT dikirim lewat header Authorization (bukan cookie), jadi cukup false.
    'supports_credentials' => false,

];
