<?php

namespace Tests\Feature;

use App\Models\Media;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CorsAndSeedTest extends TestCase
{
    use RefreshDatabase;

    private function preflight(string $origin)
    {
        return $this->call('OPTIONS', '/api/auth/login', [], [], [], [
            'HTTP_ORIGIN' => $origin,
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'authorization,content-type',
        ]);
    }

    public function test_cors_allows_configured_frontend_origin(): void
    {
        $res = $this->preflight('http://127.0.0.1:5501');

        $res->assertSuccessful();
        $this->assertSame('http://127.0.0.1:5501', $res->headers->get('Access-Control-Allow-Origin'));
        $this->assertStringContainsStringIgnoringCase('authorization', (string) $res->headers->get('Access-Control-Allow-Headers'));
    }

    public function test_cors_rejects_unknown_origin(): void
    {
        $res = $this->preflight('https://situs-asing.example');

        $this->assertNull($res->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_seeders_are_idempotent_and_create_demo_accounts(): void
    {
        $this->seed();
        $this->seed(); // dijalankan dua kali tidak boleh error / duplikat

        $this->assertDatabaseHas('users', ['email' => 'creator@flipplay.test', 'role' => 'creator']);
        $this->assertDatabaseHas('users', ['email' => 'user@flipplay.test', 'role' => 'user']);
        $this->assertSame(5, Media::count());

        $this->postJson('/api/auth/login', ['email' => 'user@flipplay.test', 'password' => 'user12345'])->assertOk();
        $this->postJson('/api/auth/login', ['email' => 'creator@flipplay.test', 'password' => 'creator123'])->assertOk();
    }
}
