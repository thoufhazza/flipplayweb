<?php
namespace App;

class FlipPlayEngine {
    private array $catalog = [];

    public function addMedia(Media $media): void {
        $this->catalog[] = $media;
    }

    public function listCatalog(): void {
        echo "=== KATALOG FLIPPLAY ===\n";
        foreach ($this->catalog as $media) {
            echo "- " . $media->getDetails() . "\n";
        }
    }

    public function searchByTitle(string $keyword): ?Media {
        foreach ($this->catalog as $media) {
            if (stripos($media->getTitle(), $keyword) !== false) {
                return $media;
            }
        }
        return null;
    }
}