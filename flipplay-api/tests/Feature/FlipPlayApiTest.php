<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Database\Seeders\CreatorSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FlipPlayApiTest extends TestCase
{
    use RefreshDatabase;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    private function register(array $over = []): \Illuminate\Testing\TestResponse
    {
        return $this->postJson('/api/auth/register', array_merge([
            'name' => 'Budi', 'email' => 'budi@mail.com', 'password' => 'rahasia123',
        ], $over));
    }

    private function tokenFor(string $email, string $password): string
    {
        return $this->postJson('/api/auth/login', compact('email', 'password'))->json('token');
    }

    private function userToken(): string
    {
        $this->register();
        return $this->tokenFor('budi@mail.com', 'rahasia123');
    }

    private function creatorToken(): string
    {
        $this->seed(CreatorSeeder::class);
        return $this->tokenFor('creator@flipplay.test', 'creator123');
    }

    private function png(string $name = 'thumb.png'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode(self::PNG));
    }

    // File asli (bukan fake) agar tipe dideteksi dari ISI file, seperti upload sungguhan.
    private function realFile(string $name, string $content): UploadedFile
    {
        $tmp = tempnam(sys_get_temp_dir(), 'up');
        file_put_contents($tmp, $content);

        return new UploadedFile($tmp, $name, null, null, true);
    }

    private function auth(string $token): array
    {
        return ['Authorization' => "Bearer $token", 'Accept' => 'application/json'];
    }

    // ---------- 1. Autentikasi JWT ----------

    public function test_register_success_defaults_to_user_role(): void
    {
        $this->register()->assertCreated()->assertJsonPath('user.role', 'user');
        $this->assertDatabaseHas('users', ['email' => 'budi@mail.com', 'role' => 'user']);
    }

    public function test_register_cannot_set_role(): void
    {
        $this->register(['role' => 'creator'])->assertCreated()->assertJsonPath('user.role', 'user');
    }

    public function test_register_validation_fails(): void
    {
        $this->register(['email' => 'bukan-email', 'password' => '123'])->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);
        $this->register();
        $this->register()->assertUnprocessable()->assertJsonValidationErrors(['email']);
    }

    public function test_login_success_returns_token_and_hides_password(): void
    {
        $this->register();
        $res = $this->postJson('/api/auth/login', ['email' => 'budi@mail.com', 'password' => 'rahasia123'])
            ->assertOk()->assertJsonStructure(['message', 'user', 'token']);
        $this->assertArrayNotHasKey('password', $res->json('user'));
    }

    public function test_login_wrong_password_401_and_validation_422(): void
    {
        $this->register();
        $this->postJson('/api/auth/login', ['email' => 'budi@mail.com', 'password' => 'salah'])->assertUnauthorized();
        $this->postJson('/api/auth/login', [])->assertUnprocessable();
    }

    public function test_me_requires_token_and_returns_profile(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson('/api/auth/me', ['Authorization' => 'Bearer token.palsu.abc'])->assertUnauthorized();
        $token = $this->userToken();
        $this->getJson('/api/auth/me', $this->auth($token))->assertOk()->assertJsonPath('user.email', 'budi@mail.com');
    }

    public function test_logged_out_token_cannot_be_reused(): void
    {
        $token = $this->userToken();
        $this->postJson('/api/auth/logout', [], $this->auth($token))->assertOk();
        $this->getJson('/api/auth/me', $this->auth($token))->assertUnauthorized();
    }

    // ---------- 2. Public vs protected ----------

    public function test_public_media_routes_open_without_token(): void
    {
        $m = Media::create(['title' => 'AoT', 'type' => 'anime', 'genre' => 'action']);
        $this->getJson('/api/media')->assertOk();
        $this->getJson("/api/media/{$m->id}")->assertOk()->assertJsonPath('data.title', 'AoT');
    }

    public function test_protected_routes_reject_without_token(): void
    {
        $this->getJson('/api/creator/media')->assertUnauthorized();
        $this->postJson('/api/creator/media', [])->assertUnauthorized();
        $this->getJson('/api/users/1/collection')->assertUnauthorized();
    }

    // ---------- 3. RBAC ----------

    public function test_user_role_is_forbidden_on_creator_studio(): void
    {
        $t = $this->userToken();
        $m = Media::create(['title' => 'X', 'type' => 'anime', 'genre' => 'g']);
        $this->getJson('/api/creator/media', $this->auth($t))->assertForbidden();
        $this->postJson('/api/creator/media', ['title' => 'Y', 'type' => 'a', 'genre' => 'g'], $this->auth($t))->assertForbidden();
        $this->patchJson("/api/creator/media/{$m->id}", ['title' => 'Z'], $this->auth($t))->assertForbidden();
        $this->deleteJson("/api/creator/media/{$m->id}", [], $this->auth($t))->assertForbidden();
        $this->assertDatabaseHas('media', ['title' => 'X']);
    }

    // ---------- 4. Creator Studio CRUD ----------

    public function test_creator_full_crud(): void
    {
        $h = $this->auth($this->creatorToken());

        $id = $this->postJson('/api/creator/media', [
            'title' => 'Solo Leveling', 'type' => 'anime', 'genre' => 'Action', 'score' => 8.5, 'episodes' => 12,
        ], $h)->assertCreated()->json('data.id');

        $this->getJson('/api/creator/media', $h)->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/creator/media/$id", $h)->assertOk();
        $this->patchJson("/api/creator/media/$id", ['score' => 9.1], $h)->assertOk()->assertJsonPath('data.score', 9.1);
        $this->deleteJson("/api/creator/media/$id", [], $h)->assertOk();
        $this->getJson("/api/creator/media/$id", $h)->assertNotFound();
    }

    public function test_creator_validation_errors(): void
    {
        $h = $this->auth($this->creatorToken());
        $this->postJson('/api/creator/media', [], $h)->assertUnprocessable()->assertJsonValidationErrors(['title', 'type', 'genre']);
        $this->postJson('/api/creator/media', ['title' => 'A', 'type' => 'a', 'genre' => 'g', 'score' => 11], $h)
            ->assertUnprocessable()->assertJsonValidationErrors(['score']);
    }

    // ---------- 5. File upload ----------

    public function test_upload_thumbnail_is_stored_on_public_disk_and_url_returned(): void
    {
        Storage::fake('public');
        $h = $this->auth($this->creatorToken());

        $res = $this->post('/api/creator/media', [
            'title' => 'Dengan Gambar', 'type' => 'anime', 'genre' => 'g', 'thumbnail' => $this->png(),
        ], $h)->assertCreated();

        $path = $res->json('data.thumbnail_path');
        $this->assertStringStartsWith('thumbnails/', $path);
        $this->assertNotNull($res->json('data.thumbnail_url'));
        $this->assertTrue(Storage::disk('public')->exists($path));
    }

    public function test_upload_rejects_wrong_type_and_too_large(): void
    {
        Storage::fake('public');
        $h = $this->auth($this->creatorToken());

        $this->post('/api/creator/media', [
            'title' => 'A', 'type' => 'a', 'genre' => 'g',
            'thumbnail' => UploadedFile::fake()->createWithContent('shell.php', '<?php echo 1;'),
        ], $h)->assertUnprocessable()->assertJsonValidationErrors(['thumbnail']);

        $this->post('/api/creator/media', [
            'title' => 'B', 'type' => 'a', 'genre' => 'g',
            'thumbnail' => $this->realFile('doc.png', 'bukan gambar sungguhan'), // ekstensi .png, isi teks
        ], $h)->assertUnprocessable()->assertJsonValidationErrors(['thumbnail']);

        $big = UploadedFile::fake()->createWithContent('big.png', base64_decode(self::PNG) . str_repeat('0', 3 * 1024 * 1024));
        $this->post('/api/creator/media', ['title' => 'C', 'type' => 'a', 'genre' => 'g', 'thumbnail' => $big], $h)
            ->assertUnprocessable()->assertJsonValidationErrors(['thumbnail']);
    }

    public function test_update_replaces_old_thumbnail_and_delete_removes_file(): void
    {
        Storage::fake('public');
        $h = $this->auth($this->creatorToken());

        $r = $this->post('/api/creator/media', ['title' => 'T', 'type' => 'a', 'genre' => 'g', 'thumbnail' => $this->png()], $h);
        $id = $r->json('data.id');
        $old = $r->json('data.thumbnail_path');

        // PATCH multipart harus lewat POST + _method (batasan PHP/Laravel)
        $new = $this->post("/api/creator/media/$id", ['_method' => 'PATCH', 'thumbnail' => $this->png('baru.png')], $h)
            ->assertOk()->json('data.thumbnail_path');

        $this->assertFalse(Storage::disk('public')->exists($old));
        $this->assertTrue(Storage::disk('public')->exists($new));

        $this->deleteJson("/api/creator/media/$id", [], $h)->assertOk();
        $this->assertFalse(Storage::disk('public')->exists($new));
    }

    // ---------- Koleksi pengguna (modul 4) ----------

    public function test_collection_is_private_to_owner(): void
    {
        $this->register();
        $other = User::create(['name' => 'Ani', 'email' => 'ani@mail.com', 'password' => 'rahasia123']);
        $me = User::where('email', 'budi@mail.com')->first();
        $m = Media::create(['title' => 'AoT', 'type' => 'anime', 'genre' => 'g']);
        $h = $this->auth($this->tokenFor('budi@mail.com', 'rahasia123'));

        $this->postJson("/api/users/{$me->id}/collection", ['media_id' => $m->id], $h)->assertOk();
        $this->postJson("/api/users/{$me->id}/collection", ['media_id' => $m->id], $h)->assertStatus(409);
        $this->getJson("/api/users/{$me->id}/collection", $h)->assertOk()->assertJsonCount(1, 'data.collection');
        $this->getJson("/api/users/{$other->id}/collection", $h)->assertForbidden();
        $this->deleteJson("/api/users/{$me->id}/collection/{$m->id}", [], $h)->assertOk();
    }
}
