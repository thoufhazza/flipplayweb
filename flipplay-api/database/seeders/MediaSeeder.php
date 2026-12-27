<?php

namespace Database\Seeders;

use App\Models\Media;
use Illuminate\Database\Seeder;

class MediaSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            ['title' => 'Attack on Titan', 'type' => 'anime', 'genre' => 'Action / Dark Fantasy', 'score' => 9.0, 'episodes' => 25],
            ['title' => 'Solo Leveling', 'type' => 'anime', 'genre' => 'Action / Adventure', 'score' => 8.5, 'episodes' => 12],
            ['title' => 'Your Name', 'type' => 'movie', 'genre' => 'Romance / Drama', 'score' => 8.9, 'episodes' => 1],
            ['title' => 'Frieren: Beyond Journey\'s End', 'type' => 'anime', 'genre' => 'Fantasy / Drama', 'score' => 9.3, 'episodes' => 28],
            ['title' => 'One Piece', 'type' => 'anime', 'genre' => 'Action / Adventure', 'score' => 8.7, 'episodes' => 1100],
        ];

        foreach ($items as $item) {
            Media::updateOrCreate(['title' => $item['title']], $item);
        }
    }
}
