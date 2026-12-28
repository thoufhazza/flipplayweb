<?php

namespace App\Http\Requests;

use App\Models\Rating;
use Illuminate\Foundation\Http\FormRequest;

class UpdateRatingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array //ini
    {
        return [
            'rating' => Rating::ratingValidationRules(),
        ];
    }

    public function messages(): array
    {
        return Rating::ratingValidationMessages();
    }
}
