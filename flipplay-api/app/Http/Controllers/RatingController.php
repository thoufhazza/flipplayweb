<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreRatingRequest;
use App\Http\Requests\UpdateRatingRequest;
use App\Http\Resources\RatingResource;
use App\Models\Media;
use App\Models\Rating;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class RatingController extends Controller
{
    public function myRatings(): AnonymousResourceCollection
    {
        $ratings = Rating::with('media')
            ->where('user_id', auth('api')->id())
            ->latest('updated_at')
            ->latest('id')
            ->get();

        return RatingResource::collection($ratings);
    }

    public function store(StoreRatingRequest $request): JsonResponse
    {
        $userId = (int) auth('api')->id();
        $validated = $request->validated();
        $mediaId = (int) $validated['media_id'];

        $exists = Rating::where('user_id', $userId)
            ->where('media_id', $mediaId)
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => 'Kamu sudah memberikan rating untuk media ini.',
            ], 409);
        }

        try {
            $rating = Rating::create([
                'user_id' => $userId,
                'media_id' => $mediaId,
                'rating' => (int) $validated['rating'],
            ]);
        } catch (QueryException) {
            return response()->json([
                'message' => 'Kamu sudah memberikan rating untuk media ini.',
            ], 409);
        }

        $rating->load('media');

        return response()->json([
            'message' => 'Rating berhasil disimpan.',
            'data' => new RatingResource($rating),
        ], 201);
    }

    public function update(UpdateRatingRequest $request, Media $media): JsonResponse
    {
        $rating = Rating::where('user_id', auth('api')->id())
            ->where('media_id', $media->id)
            ->first();

        if (! $rating) {
            return response()->json([
                'message' => 'Rating tidak ditemukan.',
            ], 404);
        }

        $rating->update([
            'rating' => (int) $request->validated('rating'),
        ]);

        $rating->load('media');

        return response()->json([
            'message' => 'Rating berhasil diperbarui.',
            'data' => new RatingResource($rating),
        ], 200);
    }

    public function destroy(Media $media): JsonResponse
    {
        $rating = Rating::where('user_id', auth('api')->id())
            ->where('media_id', $media->id)
            ->first();

        if (! $rating) {
            return response()->json([
                'message' => 'Rating tidak ditemukan.',
            ], 404);
        }

        $rating->delete();

        return response()->json([
            'message' => 'Rating berhasil dihapus.',
        ], 200);
    }
}
