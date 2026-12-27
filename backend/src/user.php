<?php
namespace App;

class User {
    private string $name;
    private array $watchlist = [];

    public function __construct(string $name) {
        $this->name = $name;
    }

    public function getName(): string {
        return $this->name;
    }

    public function addToWatchlist(Media $media): void {
        $this->watchlist[] = $media;
    }

    public function showWatchlist(): void {
        echo "=== Watchlist milik {$this->name} ===\n";
        if (empty($this->watchlist)) {
            echo "Belum ada media dalam watchlist.\n";
            return;
        }
        foreach ($this->watchlist as $item) {
            echo "- " . $item->getTitle() . "\n";
        }
    }
}