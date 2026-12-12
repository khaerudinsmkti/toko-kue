<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Cake;
use App\Models\Category;
use App\Models\Order;
use App\Models\StoreSetting;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $settings = StoreSetting::current();

        $recentCakes = Cake::query()
            ->with('category:id,name')
            ->latest('updated_at')
            ->limit(5)
            ->get()
            ->map(fn (Cake $cake): array => $cake->toStorefrontArray())
            ->values()
            ->all();

        $recentOrders = Order::query()
            ->with('items')
            ->latest('created_at')
            ->limit(5)
            ->get()
            ->map(fn (Order $order): array => $order->toAdminArray())
            ->values()
            ->all();

        // Build 7-day sales chart data
        $startDate = now()->subDays(6)->startOfDay();
        $recentWindowOrders = Order::query()
            ->where('created_at', '>=', $startDate)
            ->where('payment_status', '!=', Order::STATUS_CANCELLED)
            ->get(['grand_total', 'payment_status', 'created_at']);

        $salesChart = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = Carbon::now()->subDays($i);
            $dayKey = $day->format('Y-m-d');

            $dayOrders = $recentWindowOrders->filter(
                fn (Order $order): bool => $order->created_at?->format('Y-m-d') === $dayKey,
            );

            $salesChart[] = [
                'date' => $dayKey,
                'label' => $day->translatedFormat('d M'),
                'paidRevenue' => (int) $dayOrders
                    ->where('payment_status', Order::STATUS_PAID)
                    ->sum('grand_total'),
                'unpaidRevenue' => (int) $dayOrders
                    ->where('payment_status', Order::STATUS_UNPAID)
                    ->sum('grand_total'),
                'ordersCount' => $dayOrders->count(),
            ];
        }

        return Inertia::render('dashboard', [
            'stats' => [
                'totalRevenue' => (int) Order::query()
                    ->where('payment_status', Order::STATUS_PAID)
                    ->sum('grand_total'),
                'pendingRevenue' => (int) Order::query()
                    ->where('payment_status', Order::STATUS_UNPAID)
                    ->sum('grand_total'),
                'totalOrders' => Order::query()->count(),
                'paidOrders' => Order::query()
                    ->where('payment_status', Order::STATUS_PAID)
                    ->count(),
                'unpaidOrders' => Order::query()
                    ->where('payment_status', Order::STATUS_UNPAID)
                    ->count(),
                'totalCakes' => Cake::query()->count(),
                'activeCakes' => Cake::query()->where('is_active', true)->count(),
                'totalCategories' => Category::query()->count(),
            ],
            'storeName' => $settings->store_name,
            'salesChart' => $salesChart,
            'recentOrders' => $recentOrders,
            'recentCakes' => $recentCakes,
        ]);
    }
}
