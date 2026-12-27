<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $mediaId = $this->route('media');

        return [
            'title' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('media', 'title')->ignore($mediaId),
            ],
            'type' => 'sometimes|required|string|max:100',
            'genre' => 'sometimes|required|string|max:100',
            'score' => 'sometimes|nullable|numeric|min:0|max:10',
            'episodes' => 'sometimes|nullable|integer|min:0',
            'thumbnail' => 'sometimes|nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ];
    }

    public function messages(): array
    {
        return [
            'title.unique' => 'Judul media sudah terdaftar.',
            'thumbnail.image' => 'Thumbnail harus berupa gambar.',
            'thumbnail.mimes' => 'Thumbnail harus berformat jpg, jpeg, png, atau webp.',
            'thumbnail.max' => 'Ukuran thumbnail maksimal 2 MB.',
            'thumbnail.uploaded' => 'Thumbnail gagal diunggah. Pastikan ukurannya maksimal 2 MB.',
        ];
    }
}
