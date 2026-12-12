<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'customer_name' => ['required', 'string', 'max:120'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'delivery_method' => ['required', 'string', 'in:delivery,pickup'],
            'delivery_date' => ['required', 'date'],
            'address' => ['nullable', 'required_if:delivery_method,delivery', 'string', 'max:500'],
            'cake_note' => ['nullable', 'string', 'max:250'],
            'bank_id' => ['required', 'string', 'max:60'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.cake_id' => ['required', 'integer', 'exists:cakes,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:50'],
        ];
    }
}
