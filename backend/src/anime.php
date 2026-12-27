<?php
namespace App;

class Anime extends Media {
    private int $episodes;

    public function __construct(string $title, string $genre, float $score, int $episodes) {
        parent::__construct($title, $genre, $score);
        $this->episodes = $episodes;
    }

    public function getEpisodes(): int {
        return $this->episodes;
    }

    // Polymorphism / Override method parent
    public function getDetails(): string {
        return "[ANIME] {$this->title} | Genre: {$this->genre} | Score: {$this->score} | Episode: {$this->episodes}";
    }
}