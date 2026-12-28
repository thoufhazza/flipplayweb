<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RatingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'media_id' => $this->media_id,
            'rating' => $this->rating,
            'label' => $this->label(),
            'media' => $this->whenLoaded('media', function () {
                return [
                    'id' => $this->media->id,
                    'title' => $this->media->title,
                    'type' => $this->media->type,
                    'genre' => $this->media->genre,
                    'episodes' => $this->media->episodes,
                    'thumbnail_path' => $this->media->thumbnail,
                    'thumbnail_url' => $this->media->thumbnail
                        ? asset('storage/' . $this->media->thumbnail)
                        : null,
                ];
            }),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
