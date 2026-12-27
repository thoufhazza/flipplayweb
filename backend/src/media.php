<?php
namespace App;

class Media {
    protected string $title;
    protected string $genre;
    protected float $score;

    public function __construct(string $title, string $genre, float $score) {
        $this->title = $title;
        $this->genre = $genre;
        $this->score = $score;
    }

    public function getTitle(): string {
        return $this->title;
    }

    public function getGenre(): string {
        return $this->genre;
    }

    public function getScore(): float {
        return $this->score;
    }

    public function getDetails(): string {
        return "Judul: {$this->title} | Genre: {$this->genre} | Score: {$this->score}";
    }
}