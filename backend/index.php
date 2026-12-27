<?php
require_once 'src/Media.php';
require_once 'src/Anime.php';
require_once 'src/User.php';
require_once 'src/FlipPlayEngine.php';

use App\Anime;
use App\Media;
use App\User;
use App\FlipPlayEngine;

// 1. Inisialisasi Engine FlipPlay
$flipplay = new FlipPlayEngine();

// 2. Menambahkan Media (Anime & Media umum) ke dalam sistem
$anime1 = new Anime("Attack on Titan", "Action / Dark Fantasy", 9.0, 25);
$anime2 = new Anime("Solo Leveling", "Action / Adventure", 8.5, 12);
$movie = new Media("Your Name", "Romance / Drama", 8.9);

$flipplay->addMedia($anime1);
$flipplay->addMedia($anime2);
$flipplay->addMedia($movie);

// Tampilkan seluruh katalog
$flipplay->listCatalog();
echo "\n";

// 3. Simulasi Pencarian Media berdasarkan judul
$searchKeyword = "Solo Leveling";
echo "=== PENCARIAN MEDIA ('{$searchKeyword}') ===\n";
$foundMedia = $flipplay->searchByTitle($searchKeyword);
if ($foundMedia) {
    echo "Ditemukan: " . $foundMedia->getDetails() . "\n";
} else {
    echo "Media tidak ditemukan.\n";
}
echo "\n";

// 4. Simulasi Pengguna & Menambahkan ke Watchlist
$user = new User("thouf hazza");
echo "Pengguna terdaftar: " . $user->getName() . "\n\n";

// Pengguna menambahkan anime ke watchlist
$user->addToWatchlist($anime1);
$user->addToWatchlist($movie);

// 5. Menampilkan koleksi media milik pengguna
$user->showWatchlist();