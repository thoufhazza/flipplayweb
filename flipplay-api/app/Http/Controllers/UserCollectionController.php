<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserCollectionResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserCollectionController extends Controller
{
    /**
     * Koleksi bersifat pribadi: hanya pemilik koleksi yang boleh mengaksesnya.
     */
    private function denyIfNotOwner(User $user): ?JsonResponse
    {
        if (auth('api')->id() !== $user->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return null;
    }

    public function show(User $user): UserCollectionResource|JsonResponse
    {
        if ($response = $this->denyIfNotOwner($user)) {
            return $response;
        }

        $user->load('media');

        return new UserCollectionResource($user);
    }

    public function attach(Request $request, User $user): JsonResponse
    {
        if ($response = $this->denyIfNotOwner($user)) {
            return $response;
        }

        $validated = $request->validate([
            'media_id' => 'required|integer|exists:media,id',
        ]);

        $mediaId = $validated['media_id'];

        if ($user->media()->where('media_id', $mediaId)->exists()) {
            return response()->json([
                'message' => 'Media sudah ada di koleksi pengguna.',
            ], 409);
        }

        $user->media()->attach($mediaId);
        $user->load('media');

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke koleksi.',
            'data' => new UserCollectionResource($user),
        ], 200);
    }

    public function detach(User $user, Media $media): JsonResponse
    {
        if ($response = $this->denyIfNotOwner($user)) {
            return $response;
        }

        if (! $user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di koleksi pengguna.',
            ], 404);
        }

        $user->media()->detach($media->id);
        $user->load('media');

        return response()->json([
            'message' => 'Media berhasil dihapus dari koleksi.',
            'data' => new UserCollectionResource($user),
        ], 200);
    }
}
