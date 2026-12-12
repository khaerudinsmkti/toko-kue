<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreOrderRequest;
use App\Models\Cake;
use App\Models\Order;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function store(StoreOrderRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $settings = StoreSetting::current();

        $bankAccounts = $settings->bank_accounts ?: StoreSetting::defaultBankAccounts();
        $selectedBank = collect($bankAccounts)->firstWhere('id', $validated['bank_id'])
            ?? $bankAccounts[0];

        $requestedItems = collect($validated['items']);
        $cakes = Cake::query()
            ->whereIn('id', $requestedItems->pluck('cake_id')->unique()->all())
            ->where('is_active', true)
            ->get()
            ->keyBy('id');

        $preparedItems = [];
        $subtotal = 0;

        foreach ($requestedItems as $entry) {
            /** @var Cake|null $cake */
            $cake = $cakes->get((int) $entry['cake_id']);
            if ($cake === null) {
                continue;
            }
            $qty = (int) $entry['quantity'];
            $lineTotal = $cake->price * $qty;
            $subtotal += $lineTotal;

            $preparedItems[] = [
                'cake_id' => $cake->id,
                'cake_name' => $cake->name,
                'unit_price' => $cake->price,
                'quantity' => $qty,
                'line_total' => $lineTotal,
            ];
        }

        if ($preparedItems === []) {
            return response()->json([
                'message' => 'Tidak ada produk kue aktif yang valid dalam pesanan.',
            ], 422);
        }

        $deliveryFee = 0;
        if ($validated['delivery_method'] === 'delivery') {
            $threshold = $settings->free_delivery_threshold;
            $deliveryFee = ($threshold > 0 && $subtotal >= $threshold)
                ? 0
                : $settings->delivery_fee;
        }

        $grandTotal = $subtotal + $deliveryFee;

        $order = DB::transaction(function () use (
            $validated,
            $selectedBank,
            $subtotal,
            $deliveryFee,
            $grandTotal,
            $preparedItems,
        ): Order {
            $order = Order::query()->create([
                'order_code' => $this->generateUniqueOrderCode(),
                'customer_name' => $validated['customer_name'],
                'customer_phone' => $validated['customer_phone'],
                'delivery_method' => $validated['delivery_method'],
                'delivery_date' => $validated['delivery_date'],
                'address' => $validated['delivery_method'] === 'delivery'
                    ? ($validated['address'] ?? '')
                    : null,
                'cake_note' => $validated['cake_note'] ?? null,
                'bank_name' => $selectedBank['bankName'],
                'bank_account_number' => $selectedBank['accountNumber'],
                'bank_account_holder' => $selectedBank['accountHolder'],
                'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee,
                'grand_total' => $grandTotal,
                'payment_status' => Order::STATUS_UNPAID,
            ]);

            $order->items()->createMany($preparedItems);

            return $order;
        });

        return response()->json([
            'orderCode' => $order->order_code,
            'subtotal' => $order->subtotal,
            'deliveryFee' => $order->delivery_fee,
            'grandTotal' => $order->grand_total,
            'paymentStatus' => $order->payment_status,
        ], 201);
    }

    private function generateUniqueOrderCode(): string
    {
        do {
            $code = 'MC-'.now()->format('ymd').'-'.random_int(1000, 9999);
        } while (Order::query()->where('order_code', $code)->exists());

        return $code;
    }
}
