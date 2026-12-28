<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\RatingController;
use App\Http\Controllers\UserCollectionController;
use Illuminate\Support\Facades\Route;

/*

*/
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});


Route::apiResource('media', MediaController::class)
    ->only(['index', 'show'])
    ->parameters(['media' => 'media']);

/*

*/
Route::middleware('auth:api')->group(function () { //ini


    Route::prefix('auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });

    Route::get('/users/{user}/collection', [UserCollectionController::class, 'show']);
    Route::post('/users/{user}/collection', [UserCollectionController::class, 'attach']);
    Route::delete('/users/{user}/collection/{media}', [UserCollectionController::class, 'detach']);

    Route::get('/ratings/me', [RatingController::class, 'myRatings']);
    Route::post('/ratings', [RatingController::class, 'store']);
    Route::match(['put', 'patch'], '/ratings/{media}', [RatingController::class, 'update']);
    Route::delete('/ratings/{media}', [RatingController::class, 'destroy']);


    Route::middleware('role:creator')->prefix('creator')->group(function () {
        Route::apiResource('media', MediaController::class)
            ->parameters(['media' => 'media'])
            ->names('creator.media');
    });
});
