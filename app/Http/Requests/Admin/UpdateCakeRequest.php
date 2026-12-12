<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCakeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:160'],
            'price' => ['required', 'integer', 'min:0'],
            'original_price' => ['nullable', 'integer', 'min:0'],
            'size' => ['required', 'string', 'max:100'],
            'servings' => ['required', 'string', 'max:100'],
            'description' => ['required', 'string', 'max:1000'],
            'ingredients' => ['nullable', 'string', 'max:500'],
            'badge' => ['nullable', 'string', 'in:Best Seller,Signature,Baru,Favorit'],
            'rating' => ['required', 'numeric', 'min:1', 'max:5'],
            'is_active' => ['required', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'image_file' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'image_files' => ['nullable', 'array', 'max:6'],
            'image_files.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'existing_images' => ['nullable', 'array', 'max:6'],
            'existing_images.*' => ['string', 'max:500'],
        ];
    }
}
