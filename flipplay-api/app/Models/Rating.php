<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Rating extends Model
{
    use HasFactory;

    public const LABELS = [
        1 => 'Sangat Buruk', //ini
        2 => 'Buruk',
        3 => 'Cukup',
        4 => 'Baik',
        5 => 'Sangat Baik',
    ];

    public static function ratingValidationRules(): array
    {
        return [
            'required',
            function (string $attribute, mixed $value, \Closure $fail): void {
                if (is_bool($value) || is_float($value) || filter_var($value, FILTER_VALIDATE_INT) === false) {
                    $fail('Nilai rating harus berupa bilangan bulat.');
                }
            },
            'integer',
            'min:1',
            'max:5',
        ];
    }

    public static function ratingValidationMessages(): array
    {
        return [
            'rating.required' => 'Nilai rating wajib diisi.',
            'rating.integer' => 'Nilai rating harus berupa bilangan bulat.',
            'rating.min' => 'Nilai rating minimal 1.',
            'rating.max' => 'Nilai rating maksimal 5.',
        ];
    }

    protected $fillable = [
        'user_id',
        'media_id',
        'rating',
    ];

    protected $casts = [
        'user_id' => 'integer',
        'media_id' => 'integer',
        'rating' => 'integer',
    ];

    public function label(): ?string
    {
        return self::LABELS[$this->rating] ?? null;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }
}
