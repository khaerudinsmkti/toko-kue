<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateStoreSettingRequest extends FormRequest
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
            'store_name' => ['required', 'string', 'max:120'],
            'store_logo_file' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'remove_store_logo' => ['nullable', 'boolean'],
            'tagline' => ['required', 'string', 'max:160'],
            'whatsapp_number' => ['required', 'string', 'regex:/^[0-9]{8,20}$/'],
            'whatsapp_display' => ['required', 'string', 'max:40'],
            'instagram' => ['nullable', 'string', 'max:80'],
            'address' => ['required', 'string', 'max:300'],
            'opening_hours' => ['required', 'string', 'max:120'],
            'free_delivery_threshold' => ['required', 'integer', 'min:0'],
            'delivery_fee' => ['required', 'integer', 'min:0'],

            'show_announcement' => ['required', 'boolean'],
            'announcement_bar' => ['nullable', 'string', 'max:250'],

            'hero_badge' => ['required', 'string', 'max:120'],
            'hero_title' => ['required', 'string', 'max:160'],
            'hero_title_highlight' => ['required', 'string', 'max:100'],
            'hero_description' => ['required', 'string', 'max:600'],
            'hero_image_file' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'hero_image_files' => ['nullable', 'array', 'max:6'],
            'hero_image_files.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'existing_hero_images' => ['nullable', 'array', 'max:6'],
            'existing_hero_images.*' => ['string', 'max:500'],
            'hero_image_url' => ['nullable', 'string', 'max:500'],
            'hero_featured_label' => ['required', 'string', 'max:80'],
            'hero_featured_title' => ['required', 'string', 'max:160'],
            'hero_featured_rating' => ['required', 'numeric', 'min:1', 'max:5'],

            'bank_accounts' => ['required', 'array', 'min:1'],
            'bank_accounts.*.id' => ['required', 'string', 'max:60'],
            'bank_accounts.*.bankName' => ['required', 'string', 'max:80'],
            'bank_accounts.*.bankCode' => ['required', 'string', 'max:20'],
            'bank_accounts.*.accountNumber' => ['required', 'string', 'max:50'],
            'bank_accounts.*.accountHolder' => ['required', 'string', 'max:120'],
        ];
    }
}
