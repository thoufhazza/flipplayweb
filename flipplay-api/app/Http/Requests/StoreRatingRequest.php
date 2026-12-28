<?php

namespace App\Http\Requests;

use App\Models\Rating;
use Illuminate\Foundation\Http\FormRequest;

class StoreRatingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array //ini
    {
        return [
            'media_id' => ['required', 'integer', 'exists:media,id'],
            'rating' => Rating::ratingValidationRules(),
        ];
    }

    public function messages(): array
    {
        return array_merge([
            'media_id.required' => 'Media wajib dipilih.',
            'media_id.integer' => 'ID media tidak valid.',
            'media_id.exists' => 'Media tidak ditemukan.',
        ], Rating::ratingValidationMessages());
    }
}
