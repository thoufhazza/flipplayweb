<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DemoUserSeeder extends Seeder
{
    public function run(): void
    {
        // Akun demo dengan role "user" (role default kolom, tidak di-set manual)
        $user = User::firstOrNew(['email' => 'user@flipplay.test']);
        $user->name = 'FlipPlay User';
        $user->password = 'user12345'; // otomatis di-hash oleh cast 'hashed'
        $user->save();
    }
}
