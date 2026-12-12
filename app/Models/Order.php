<?php

namespace App\Models;

use Database\Factories\OrderFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    /** @use HasFactory<OrderFactory> */
    use HasFactory;

    public const STATUS_UNPAID = 'unpaid';

    public const STATUS_PAID = 'paid';

    public const STATUS_CANCELLED = 'cancelled';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'order_code',
        'customer_name',
        'customer_phone',
        'delivery_method',
        'delivery_date',
        'address',
        'cake_note',
        'bank_name',
        'bank_account_number',
        'bank_account_holder',
        'subtotal',
        'delivery_fee',
        'grand_total',
        'payment_status',
        'paid_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'delivery_date' => 'date:Y-m-d',
            'subtotal' => 'integer',
            'delivery_fee' => 'integer',
            'grand_total' => 'integer',
            'paid_at' => 'datetime',
        ];
    }

    /**
     * @return HasMany<OrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * Format order for Inertia admin pages.
     *
     * @return array<string, mixed>
     */
    public function toAdminArray(): array
    {
        return [
            'id' => $this->id,
            'orderCode' => $this->order_code,
            'customerName' => $this->customer_name,
            'customerPhone' => $this->customer_phone,
            'deliveryMethod' => $this->delivery_method,
            'deliveryDate' => $this->delivery_date?->format('Y-m-d') ?? '',
            'address' => $this->address ?? '',
            'cakeNote' => $this->cake_note ?? '',
            'bankName' => $this->bank_name,
            'bankAccountNumber' => $this->bank_account_number,
            'bankAccountHolder' => $this->bank_account_holder,
            'subtotal' => $this->subtotal,
            'deliveryFee' => $this->delivery_fee,
            'grandTotal' => $this->grand_total,
            'paymentStatus' => $this->payment_status,
            'paidAt' => $this->paid_at?->toIso8601String(),
            'createdAt' => $this->created_at?->toIso8601String(),
            'createdAtFormatted' => $this->created_at?->format('d M Y, H:i') ?? '',
            'items' => $this->relationLoaded('items')
                ? $this->items->map(fn (OrderItem $item): array => [
                    'id' => $item->id,
                    'cakeId' => $item->cake_id,
                    'cakeName' => $item->cake_name,
                    'unitPrice' => $item->unit_price,
                    'quantity' => $item->quantity,
                    'lineTotal' => $item->line_total,
                ])->values()->all()
                : [],
        ];
    }
}
