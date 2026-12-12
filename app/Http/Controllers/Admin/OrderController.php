<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateOrderStatusRequest;
use App\Models\Order;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $period = (string) $request->query('period', 'all');
        if (! in_array($period, ['all', 'daily', 'weekly', 'monthly', 'yearly'], true)) {
            $period = 'all';
        }

        $startDate = $this->parseDateParam($request->query('start_date'));
        $endDate = $this->parseDateParam($request->query('end_date'));

        $status = (string) $request->query('status', 'all');
        if (! in_array($status, ['all', Order::STATUS_UNPAID, Order::STATUS_PAID, Order::STATUS_CANCELLED], true)) {
            $status = 'all';
        }

        $search = trim((string) $request->query('search', ''));

        $perPage = (int) $request->query('per_page', 10);
        if (! in_array($perPage, [10, 25, 50], true)) {
            $perPage = 10;
        }

        $baseQuery = Order::query();

        if ($startDate !== null || $endDate !== null) {
            $period = 'custom';
            if ($startDate !== null) {
                $baseQuery->where('created_at', '>=', $startDate->copy()->startOfDay());
            }
            if ($endDate !== null) {
                $baseQuery->where('created_at', '<=', $endDate->copy()->endOfDay());
            }
        } else {
            $startAt = match ($period) {
                'daily' => now()->startOfDay(),
                'weekly' => now()->startOfWeek(),
                'monthly' => now()->startOfMonth(),
                'yearly' => now()->startOfYear(),
                default => null,
            };

            if ($startAt !== null) {
                $baseQuery->where('created_at', '>=', $startAt);
            }
        }

        if ($search !== '') {
            $baseQuery->where(function ($q) use ($search): void {
                $q->where('order_code', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%");
            });
        }

        $summary = [
            'totalOrders' => (clone $baseQuery)->count(),
            'unpaidOrders' => (clone $baseQuery)->where('payment_status', Order::STATUS_UNPAID)->count(),
            'paidOrders' => (clone $baseQuery)->where('payment_status', Order::STATUS_PAID)->count(),
            'paidRevenue' => (int) (clone $baseQuery)->where('payment_status', Order::STATUS_PAID)->sum('grand_total'),
        ];

        $listQuery = clone $baseQuery;
        if ($status !== 'all') {
            $listQuery->where('payment_status', $status);
        }

        $paginator = $listQuery
            ->with('items')
            ->latest('created_at')
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (Order $order): array => $order->toAdminArray());

        return Inertia::render('admin/orders/index', [
            'orders' => [
                'data' => $paginator->items(),
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'perPage' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'prevPageUrl' => $paginator->previousPageUrl(),
                'nextPageUrl' => $paginator->nextPageUrl(),
                'links' => collect($paginator->linkCollection())->map(fn (array $link): array => [
                    'url' => $link['url'],
                    'label' => $link['label'],
                    'active' => (bool) $link['active'],
                ])->values()->all(),
            ],
            'summary' => $summary,
            'filters' => [
                'period' => $period,
                'startDate' => $startDate?->format('Y-m-d') ?? '',
                'endDate' => $endDate?->format('Y-m-d') ?? '',
                'status' => $status,
                'search' => $search,
                'perPage' => $perPage,
            ],
        ]);
    }

    public function updateStatus(UpdateOrderStatusRequest $request, Order $order): RedirectResponse
    {
        $status = $request->validated('payment_status');

        $order->update([
            'payment_status' => $status,
            'paid_at' => $status === Order::STATUS_PAID ? ($order->paid_at ?? now()) : null,
        ]);

        return back();
    }

    public function destroy(Order $order): RedirectResponse
    {
        $order->delete();

        return back();
    }

    private function parseDateParam(mixed $value): ?Carbon
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        try {
            return Carbon::createFromFormat('Y-m-d', trim($value));
        } catch (\Throwable) {
            return null;
        }
    }
}
