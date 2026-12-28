<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\Rating;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RatingApiTest extends TestCase
{
    use RefreshDatabase;

    private function createUserAndToken(string $email = 'user@mail.com', string $name = 'Budi'): array
    {
        $user = User::create([
            'name' => $name,
            'email' => $email,
            'password' => 'rahasia123',
        ]);

        $token = $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => 'rahasia123',
        ])->json('token');

        // Reset guard & JWT singleton cache in-memory so subsequent requests resolve user from their Bearer token
        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();

        return [$user, [
            'Authorization' => "Bearer $token",
            'Accept' => 'application/json',
        ]];
    }

    private function createMedia(string $title = 'Attack on Titan'): Media
    {
        return Media::create([
            'title' => $title,
            'type' => 'anime',
            'genre' => 'Action',
            'score' => 9.0,
            'episodes' => 25,
            'thumbnail' => 'thumbnails/aot.png',
        ]);
    }

    public function test_rating_endpoints_require_authentication(): void
    {
        $media = $this->createMedia();

        $this->getJson('/api/ratings/me')->assertUnauthorized();
        $this->postJson('/api/ratings', ['media_id' => $media->id, 'rating' => 5])->assertUnauthorized();
        $this->putJson("/api/ratings/{$media->id}", ['rating' => 4])->assertUnauthorized();
        $this->deleteJson("/api/ratings/{$media->id}")->assertUnauthorized();
    }

    public function test_user_can_create_rating_with_valid_integer_and_labels(): void
    {
        [$user, $headers] = $this->createUserAndToken();

        $expectedLabels = [
            1 => 'Sangat Buruk',
            2 => 'Buruk',
            3 => 'Cukup',
            4 => 'Baik',
            5 => 'Sangat Baik',
        ];

        foreach ($expectedLabels as $value => $label) {
            $media = $this->createMedia("Media $value");

            $res = $this->postJson('/api/ratings', [
                'media_id' => $media->id,
                'rating' => $value,
            ], $headers);

            $res->assertCreated()
                ->assertJsonPath('data.media_id', $media->id)
                ->assertJsonPath('data.rating', $value)
                ->assertJsonPath('data.label', $label)
                ->assertJsonPath('data.media.title', "Media $value")
                ->assertJsonStructure([
                    'message',
                    'data' => [
                        'id',
                        'media_id',
                        'rating',
                        'label',
                        'media' => ['id', 'title', 'thumbnail_url'],
                        'created_at',
                        'updated_at',
                    ],
                ]);

            $this->assertDatabaseHas('ratings', [
                'user_id' => $user->id,
                'media_id' => $media->id,
                'rating' => $value,
            ]);
        }
    }

    public function test_store_ignores_user_id_from_request_body_or_query(): void
    {
        [$user, $headers] = $this->createUserAndToken('budi@mail.com', 'Budi');
        [$otherUser] = $this->createUserAndToken('ani@mail.com', 'Ani');
        $media = $this->createMedia();

        $this->postJson("/api/ratings?user_id={$otherUser->id}", [
            'media_id' => $media->id,
            'rating' => 5,
            'user_id' => $otherUser->id,
        ], $headers)->assertCreated();

        $this->assertDatabaseHas('ratings', [
            'user_id' => $user->id,
            'media_id' => $media->id,
            'rating' => 5,
        ]);

        $this->assertDatabaseMissing('ratings', [
            'user_id' => $otherUser->id,
            'media_id' => $media->id,
        ]);
    }

    public function test_rating_validation_rejects_out_of_range_and_non_integer(): void
    {
        [, $headers] = $this->createUserAndToken();
        $media = $this->createMedia();

        foreach ([0, 6, -1, 3.5, 'abc', true, null] as $invalid) {
            $this->postJson('/api/ratings', [
                'media_id' => $media->id,
                'rating' => $invalid,
            ], $headers)
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['rating']);
        }

        $this->postJson('/api/ratings', [
            'media_id' => 99999,
            'rating' => 4,
        ], $headers)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['media_id']);
    }

    public function test_duplicate_rating_for_same_user_and_media_is_rejected_and_unique_in_db(): void
    {
        [$user, $headers] = $this->createUserAndToken();
        $media = $this->createMedia();

        $this->postJson('/api/ratings', [
            'media_id' => $media->id,
            'rating' => 4,
        ], $headers)->assertCreated();

        $this->postJson('/api/ratings', [
            'media_id' => $media->id,
            'rating' => 5,
        ], $headers)->assertStatus(409);

        $this->assertSame(1, Rating::where('user_id', $user->id)->where('media_id', $media->id)->count());

        $this->expectException(QueryException::class);
        Rating::create([
            'user_id' => $user->id,
            'media_id' => $media->id,
            'rating' => 2,
        ]);
    }

    public function test_user_can_view_only_their_own_ratings(): void
    {
        [$userA, $headersA] = $this->createUserAndToken('a@mail.com', 'User A');
        [$userB, $headersB] = $this->createUserAndToken('b@mail.com', 'User B');
        $media1 = $this->createMedia('Frieren');
        $media2 = $this->createMedia('Solo Leveling');

        Rating::create(['user_id' => $userA->id, 'media_id' => $media1->id, 'rating' => 5]);
        Rating::create(['user_id' => $userB->id, 'media_id' => $media2->id, 'rating' => 2]);

        $resA = $this->getJson('/api/ratings/me', $headersA)->assertOk();
        $resA->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.media_id', $media1->id)
            ->assertJsonPath('data.0.rating', 5)
            ->assertJsonPath('data.0.label', 'Sangat Baik')
            ->assertJsonPath('data.0.media.title', 'Frieren');

        auth('api')->unsetToken();
        $this->app['auth']->forgetGuards();

        $resB = $this->getJson('/api/ratings/me', $headersB)->assertOk();
        $resB->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.media_id', $media2->id)
            ->assertJsonPath('data.0.rating', 2)
            ->assertJsonPath('data.0.label', 'Buruk');
    }

    public function test_user_can_update_own_rating_and_validation_applies(): void
    {
        [$user, $headers] = $this->createUserAndToken();
        $media = $this->createMedia();

        Rating::create(['user_id' => $user->id, 'media_id' => $media->id, 'rating' => 2]);

        $this->putJson("/api/ratings/{$media->id}", ['rating' => 4.5], $headers)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['rating']);

        $this->putJson("/api/ratings/{$media->id}", ['rating' => 0], $headers)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['rating']);

        $this->putJson("/api/ratings/{$media->id}", ['rating' => 5], $headers)
            ->assertOk()
            ->assertJsonPath('data.rating', 5)
            ->assertJsonPath('data.label', 'Sangat Baik');

        $this->assertDatabaseHas('ratings', [
            'user_id' => $user->id,
            'media_id' => $media->id,
            'rating' => 5,
        ]);
    }

    public function test_user_cannot_update_or_delete_another_users_rating(): void
    {
        [$userA] = $this->createUserAndToken('a@mail.com', 'User A');
        [, $headersB] = $this->createUserAndToken('b@mail.com', 'User B');
        $media = $this->createMedia();

        Rating::create(['user_id' => $userA->id, 'media_id' => $media->id, 'rating' => 4]);

        $this->putJson("/api/ratings/{$media->id}", ['rating' => 1], $headersB)->assertNotFound();
        $this->deleteJson("/api/ratings/{$media->id}", [], $headersB)->assertNotFound();

        $this->assertDatabaseHas('ratings', [
            'user_id' => $userA->id,
            'media_id' => $media->id,
            'rating' => 4,
        ]);
    }

    public function test_user_can_delete_own_rating_and_rate_again(): void
    {
        [$user, $headers] = $this->createUserAndToken();
        $media = $this->createMedia();

        Rating::create(['user_id' => $user->id, 'media_id' => $media->id, 'rating' => 3]);

        $this->deleteJson("/api/ratings/{$media->id}", [], $headers)->assertOk();
        $this->assertDatabaseMissing('ratings', [
            'user_id' => $user->id,
            'media_id' => $media->id,
        ]);

        $this->getJson('/api/ratings/me', $headers)->assertOk()->assertJsonCount(0, 'data');

        $this->postJson('/api/ratings', [
            'media_id' => $media->id,
            'rating' => 5,
        ], $headers)->assertCreated();
    }

    public function test_ratings_cascade_delete_when_user_or_media_is_deleted(): void
    {
        [$userA] = $this->createUserAndToken('a@mail.com', 'User A');
        [$userB] = $this->createUserAndToken('b@mail.com', 'User B');
        $media1 = $this->createMedia('Media One');
        $media2 = $this->createMedia('Media Two');

        Rating::create(['user_id' => $userA->id, 'media_id' => $media1->id, 'rating' => 4]);
        Rating::create(['user_id' => $userB->id, 'media_id' => $media2->id, 'rating' => 5]);

        $media1->delete();
        $this->assertDatabaseMissing('ratings', ['media_id' => $media1->id]);

        $userB->delete();
        $this->assertDatabaseMissing('ratings', ['user_id' => $userB->id]);
    }
}
