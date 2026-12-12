<?php

namespace App\Http\Requests\Admin;

use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateOrderStatusRequest extends FormRequest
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
            'payment_status' => [
                'required',
                'string',
                Rule::in([
                    Order::STATUS_UNPAID,
                    Order::STATUS_PAID,
                    Order::STATUS_CANCELLED,
                ]),
            ],
        ];
    }
}
