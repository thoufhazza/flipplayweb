<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;

class AuthController extends Controller
{
    private function guard(): JWTGuard
    {
        /** @var JWTGuard $guard */
        $guard = auth('api');

        return $guard;
    }

    public function register(RegisterRequest $request): JsonResponse
    {

        $user = User::create($request->safe()->only(['name', 'email', 'password']));
        $user->refresh();

        return response()->json([
            'message' => 'User registered successfully',
            'user' => $user,
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $token = $this->guard()->attempt($request->only('email', 'password'));

        if (! $token) {
            return response()->json(['message' => 'Invalid email or password'], 401);
        }

        return response()->json([
            'message' => 'Login successfully',
            'user' => $this->guard()->user(),
            'token' => $token,
            'token_type' => 'bearer',
            'expires_in' => $this->guard()->factory()->getTTL() * 60,
        ]);
    }

    public function me(): JsonResponse
    {
        return response()->json(['user' => $this->guard()->user()], 200);
    }

    public function logout(): JsonResponse
    {
        $this->guard()->logout(); // token dimasukkan ke blacklist

        return response()->json(['message' => 'Successfully logged out']);
    }
}
