<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Semua seeder bersifat idempoten (aman dijalankan berulang kali).
     */
    public function run(): void
    {
        $this->call([
            CreatorSeeder::class,   // creator@flipplay.test (role: creator)
            DemoUserSeeder::class,  // user@flipplay.test    (role: user)
            MediaSeeder::class,     // contoh konten FlipPlay
        ]);
    }
}
