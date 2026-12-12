<?php

namespace Database\Factories;

use App\Models\Order;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $subtotal = fake()->numberBetween(200000, 950000);
        $deliveryFee = $subtotal >= 500000 ? 0 : 25000;

        return [
            'order_code' => 'MC-'.now()->format('ymd').'-'.fake()->unique()->numberBetween(1000, 9999),
            'customer_name' => fake()->name(),
            'customer_phone' => '0812'.fake()->numerify('########'),
            'delivery_method' => 'delivery',
            'delivery_date' => now()->addDay()->format('Y-m-d'),
            'address' => fake()->address(),
            'cake_note' => 'Happy Birthday!',
            'bank_name' => 'Bank BCA',
            'bank_account_number' => '8840 1928 4510',
            'bank_account_holder' => 'PT Maison Creme Patisserie',
            'subtotal' => $subtotal,
            'delivery_fee' => $deliveryFee,
            'grand_total' => $subtotal + $deliveryFee,
            'payment_status' => Order::STATUS_UNPAID,
            'paid_at' => null,
        ];
    }

    public function paid(): static
    {
        return $this->state(fn (): array => [
            'payment_status' => Order::STATUS_PAID,
            'paid_at' => now(),
        ]);
    }
}
