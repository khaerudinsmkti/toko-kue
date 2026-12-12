import { Head, router } from '@inertiajs/react';
import {
    Banknote,
    Calendar,
    CalendarRange,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Eye,
    Landmark,
    MapPin,
    MessageCircle,
    RotateCcw,
    Search,
    ShoppingBag,
    Store,
    Trash2,
    Truck,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    formatRupiah,
    type OrderPaymentStatus,
    type OrderRecord,
} from '@/data/cakes';
import { dashboard } from '@/routes';
import {
    destroy as destroyOrder,
    index as adminOrdersIndex,
    updateStatus as updateOrderStatus,
} from '@/routes/admin/orders';

type OrderPeriod =
    | 'all'
    | 'daily'
    | 'weekly'
    | 'monthly'
    | 'yearly'
    | 'custom';

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginatedOrders {
    data: OrderRecord[];
    currentPage: number;
    lastPage: number;
    perPage: number;
    total: number;
    from: number | null;
    to: number | null;
    prevPageUrl: string | null;
    nextPageUrl: string | null;
    links: PaginationLink[];
}

interface AdminOrdersProps {
    orders: PaginatedOrders;
    summary: {
        totalOrders: number;
        unpaidOrders: number;
        paidOrders: number;
        paidRevenue: number;
    };
    filters: {
        period: OrderPeriod;
        startDate: string;
        endDate: string;
        status: 'all' | OrderPaymentStatus;
        search: string;
        perPage: number;
    };
}

const PERIOD_OPTIONS: Array<{
    key: Exclude<OrderPeriod, 'custom'>;
    label: string;
}> = [
    { key: 'all', label: 'Semua Waktu' },
    { key: 'daily', label: 'Harian' },
    { key: 'weekly', label: 'Mingguan' },
    { key: 'monthly', label: 'Bulanan' },
    { key: 'yearly', label: 'Tahunan' },
];

const STATUS_META: Record<
    OrderPaymentStatus,
    { label: string; badgeClass: string }
> = {
    unpaid: {
        label: 'Belum Bayar',
        badgeClass:
            'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200',
    },
    paid: {
        label: 'Sudah Bayar',
        badgeClass:
            'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    },
    cancelled: {
        label: 'Dibatalkan',
        badgeClass:
            'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300',
    },
};

function normalizeWhatsAppPhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.startsWith('0')) {
        return `62${digits.slice(1)}`;
    }
    return digits;
}

export default function AdminOrdersIndex({
    orders,
    summary,
    filters,
}: AdminOrdersProps) {
    const [startDate, setStartDate] = useState(filters.startDate);
    const [endDate, setEndDate] = useState(filters.endDate);
    const [searchQuery, setSearchQuery] = useState(filters.search);
    const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

    const selectedOrder =
        orders.data.find((o) => o.id === selectedOrderId) ?? null;

    const navigateWithFilters = (
        overrides: Partial<{
            period: string;
            start_date: string;
            end_date: string;
            status: string;
            search: string;
            per_page: number;
            page: number;
        }>,
    ) => {
        const next: Record<string, string | number> = {};

        const period = overrides.period ?? filters.period;
        const nextStart = overrides.start_date ?? filters.startDate;
        const nextEnd = overrides.end_date ?? filters.endDate;
        const nextStatus = overrides.status ?? filters.status;
        const nextSearch = overrides.search ?? searchQuery.trim();
        const nextPerPage = overrides.per_page ?? filters.perPage;

        if (nextStart) {
            next.start_date = nextStart;
        }
        if (nextEnd) {
            next.end_date = nextEnd;
        }
        if (
            !nextStart &&
            !nextEnd &&
            period &&
            period !== 'all' &&
            period !== 'custom'
        ) {
            next.period = period;
        }
        if (nextStatus && nextStatus !== 'all') {
            next.status = nextStatus;
        }
        if (nextSearch) {
            next.search = nextSearch;
        }
        if (nextPerPage && nextPerPage !== 10) {
            next.per_page = nextPerPage;
        }
        if (overrides.page && overrides.page > 1) {
            next.page = overrides.page;
        }

        router.get(
            adminOrdersIndex.url({ query: next }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const handlePeriodChange = (period: Exclude<OrderPeriod, 'custom'>) => {
        setStartDate('');
        setEndDate('');
        navigateWithFilters({
            period,
            start_date: '',
            end_date: '',
            page: 1,
        });
    };

    const handleApplyDateRange = (e: React.FormEvent) => {
        e.preventDefault();
        if (startDate && endDate && startDate > endDate) {
            toast.error(
                'Tanggal awal tidak boleh lebih besar dari tanggal akhir.',
            );
            return;
        }
        navigateWithFilters({
            period: 'custom',
            start_date: startDate,
            end_date: endDate,
            page: 1,
        });
    };

    const handleResetDateRange = () => {
        setStartDate('');
        setEndDate('');
        navigateWithFilters({
            period: 'all',
            start_date: '',
            end_date: '',
            page: 1,
        });
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        navigateWithFilters({ search: searchQuery.trim(), page: 1 });
    };

    const handleChangeStatus = (
        order: OrderRecord,
        nextStatus: OrderPaymentStatus,
    ) => {
        router.patch(
            updateOrderStatus.url(order.id),
            { payment_status: nextStatus },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        `Status pesanan #${order.orderCode} diubah menjadi "${STATUS_META[nextStatus].label}".`,
                    );
                },
                onError: () => {
                    toast.error('Gagal memperbarui status pesanan.');
                },
            },
        );
    };

    const handleDeleteOrder = (order: OrderRecord) => {
        if (
            !window.confirm(
                `Hapus pesanan #${order.orderCode} atas nama ${order.customerName}?`,
            )
        ) {
            return;
        }
        router.delete(destroyOrder.url(order.id), {
            preserveScroll: true,
            onSuccess: () => {
                if (selectedOrderId === order.id) {
                    setSelectedOrderId(null);
                }
                toast.success(`Pesanan #${order.orderCode} dihapus.`);
            },
        });
    };

    const visitPageUrl = (url: string | null) => {
        if (!url) {
            return;
        }
        router.get(url, {}, { preserveState: true, preserveScroll: true });
    };

    const pageNumberLinks = orders.links.slice(1, -1);

    return (
        <>
            <Head title="Kelola Pesanan Pelanggan" />

            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                {/* Header + Period Pills */}
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                    <div>
                        <h1 className="font-serif text-3xl font-semibold tracking-tight">
                            Pesanan Pelanggan
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola transaksi masuk, cek detail pesanan, dan ubah
                            status pembayaran.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-xs">
                        <span className="inline-flex items-center gap-1.5 px-2.5 text-xs font-medium text-muted-foreground">
                            <CalendarRange className="h-3.5 w-3.5 text-caramel" />
                            Periode:
                        </span>
                        {PERIOD_OPTIONS.map((option) => (
                            <button
                                key={option.key}
                                type="button"
                                onClick={() => handlePeriodChange(option.key)}
                                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                                    filters.period === option.key
                                        ? 'bg-espresso text-cream shadow-xs dark:bg-caramel dark:text-white'
                                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                                }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Date Range Filter Bar */}
                <form
                    onSubmit={handleApplyDateRange}
                    className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs"
                >
                    <div className="flex flex-col gap-1">
                        <label
                            htmlFor="filter-start-date"
                            className="text-xs font-medium text-muted-foreground"
                        >
                            Dari Tanggal
                        </label>
                        <Input
                            id="filter-start-date"
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="h-9 w-44"
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label
                            htmlFor="filter-end-date"
                            className="text-xs font-medium text-muted-foreground"
                        >
                            Sampai Tanggal
                        </label>
                        <Input
                            id="filter-end-date"
                            type="date"
                            value={endDate}
                            min={startDate || undefined}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="h-9 w-44"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <Button type="submit" size="sm" className="h-9">
                            Terapkan Rentang
                        </Button>
                        {(filters.startDate ||
                            filters.endDate ||
                            startDate ||
                            endDate) && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleResetDateRange}
                                className="h-9"
                            >
                                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                Reset
                            </Button>
                        )}
                    </div>
                </form>

                {/* Summary Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-border bg-card p-5">
                        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                            <span>Pendapatan (Sudah Bayar)</span>
                            <Banknote className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div className="mt-2 font-serif text-2xl font-bold text-foreground">
                            {formatRupiah(summary.paidRevenue)}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-5">
                        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                            <span>Menunggu Pembayaran</span>
                            <Clock className="h-4 w-4 text-amber-600" />
                        </div>
                        <div className="mt-2 font-serif text-3xl font-bold text-foreground">
                            {summary.unpaidOrders}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-5">
                        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                            <span>Sudah Dibayar</span>
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div className="mt-2 font-serif text-3xl font-bold text-foreground">
                            {summary.paidOrders}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-5">
                        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                            <span>Total Pesanan</span>
                            <ShoppingBag className="h-4 w-4 text-caramel" />
                        </div>
                        <div className="mt-2 font-serif text-3xl font-bold text-foreground">
                            {summary.totalOrders}
                        </div>
                    </div>
                </div>

                {/* Status Filter, Search & Per-Page Bar */}
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                    <div className="flex flex-wrap gap-2">
                        {(
                            [
                                { key: 'all', label: 'Semua' },
                                { key: 'unpaid', label: 'Belum Bayar' },
                                { key: 'paid', label: 'Sudah Bayar' },
                                { key: 'cancelled', label: 'Dibatalkan' },
                            ] as const
                        ).map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() =>
                                    navigateWithFilters({
                                        status: tab.key,
                                        page: 1,
                                    })
                                }
                                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                                    filters.status === tab.key
                                        ? 'bg-espresso text-cream dark:bg-caramel dark:text-white'
                                        : 'border border-border bg-card text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <form
                            onSubmit={handleSearchSubmit}
                            className="relative flex-1 sm:w-64 sm:flex-initial"
                        >
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari kode / nama / WA..."
                                className="h-9 pl-9"
                            />
                        </form>

                        <select
                            value={filters.perPage}
                            onChange={(e) =>
                                navigateWithFilters({
                                    per_page: Number(e.target.value),
                                    page: 1,
                                })
                            }
                            aria-label="Jumlah data per halaman"
                            className="h-9 cursor-pointer rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground"
                        >
                            <option value={10}>10 / halaman</option>
                            <option value={25}>25 / halaman</option>
                            <option value={50}>50 / halaman</option>
                        </select>
                    </div>
                </div>

                {/* Clean Compact Orders Table */}
                <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                <tr>
                                    <th className="px-4 py-3.5">Pesanan</th>
                                    <th className="px-4 py-3.5">Pelanggan</th>
                                    <th className="px-4 py-3.5">Item Kue</th>
                                    <th className="px-4 py-3.5">Total</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/80">
                                {orders.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-4 py-12 text-center text-muted-foreground"
                                        >
                                            Tidak ada pesanan yang cocok dengan
                                            filter ini.
                                        </td>
                                    </tr>
                                ) : (
                                    orders.data.map((order) => {
                                        const statusMeta =
                                            STATUS_META[order.paymentStatus];
                                        const firstItem = order.items[0];
                                        const extraCount = Math.max(
                                            0,
                                            order.items.length - 1,
                                        );

                                        return (
                                            <tr
                                                key={order.id}
                                                className="transition-colors hover:bg-muted/25"
                                            >
                                                {/* Order Code & Date */}
                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    <div className="font-mono text-xs font-bold text-foreground">
                                                        #{order.orderCode}
                                                    </div>
                                                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                                                        {
                                                            order.createdAtFormatted
                                                        }
                                                    </div>
                                                </td>

                                                {/* Customer */}
                                                <td className="px-4 py-3.5">
                                                    <div className="font-semibold text-foreground">
                                                        {order.customerName}
                                                    </div>
                                                    <a
                                                        href={`https://wa.me/${normalizeWhatsAppPhone(order.customerPhone)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                                                    >
                                                        <MessageCircle className="h-3 w-3" />
                                                        {order.customerPhone}
                                                    </a>
                                                </td>

                                                {/* Compact Items Summary */}
                                                <td className="max-w-xs px-4 py-3.5">
                                                    {firstItem ? (
                                                        <div className="truncate text-xs font-medium text-foreground">
                                                            {firstItem.quantity}
                                                            ×{' '}
                                                            {firstItem.cakeName}
                                                            {extraCount > 0 && (
                                                                <span className="ml-1 text-caramel">
                                                                    +
                                                                    {extraCount}{' '}
                                                                    lainnya
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">
                                                            -
                                                        </span>
                                                    )}
                                                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                                                        {order.deliveryMethod ===
                                                        'pickup'
                                                            ? 'Ambil Toko'
                                                            : 'Kurir'}{' '}
                                                        • {order.deliveryDate}
                                                    </div>
                                                </td>

                                                {/* Total & Bank */}
                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    <div className="font-bold text-foreground">
                                                        {formatRupiah(
                                                            order.grandTotal,
                                                        )}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {order.bankName}
                                                    </div>
                                                </td>

                                                {/* Status Badge */}
                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                                                    >
                                                        {statusMeta.label}
                                                    </span>
                                                </td>

                                                {/* Compact Actions */}
                                                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        {order.paymentStatus !==
                                                            'paid' && (
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                onClick={() =>
                                                                    handleChangeStatus(
                                                                        order,
                                                                        'paid',
                                                                    )
                                                                }
                                                                title="Tandai Sudah Bayar"
                                                                className="h-8 bg-emerald-700 px-2.5 text-xs text-white hover:bg-emerald-800"
                                                            >
                                                                <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                                                                Lunas
                                                            </Button>
                                                        )}

                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() =>
                                                                setSelectedOrderId(
                                                                    order.id,
                                                                )
                                                            }
                                                            title="Lihat Detail Pesanan"
                                                            className="h-8 px-2.5 text-xs"
                                                        >
                                                            <Eye className="h-3.5 w-3.5" />
                                                        </Button>

                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                handleDeleteOrder(
                                                                    order,
                                                                )
                                                            }
                                                            title="Hapus Pesanan"
                                                            className="h-8 px-2 text-muted-foreground hover:text-destructive"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pagination Bar */}
                {orders.total > 0 && (
                    <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-3.5 sm:flex-row">
                        <span className="text-xs text-muted-foreground">
                            Menampilkan{' '}
                            <strong className="text-foreground">
                                {orders.from ?? 0}–{orders.to ?? 0}
                            </strong>{' '}
                            dari{' '}
                            <strong className="text-foreground">
                                {orders.total}
                            </strong>{' '}
                            pesanan (Halaman {orders.currentPage} dari{' '}
                            {orders.lastPage})
                        </span>

                        {orders.lastPage > 1 && (
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={!orders.prevPageUrl}
                                    onClick={() =>
                                        visitPageUrl(orders.prevPageUrl)
                                    }
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>

                                {pageNumberLinks.map((link, idx) => (
                                    <Button
                                        key={`${link.label}-${idx}`}
                                        type="button"
                                        size="sm"
                                        variant={
                                            link.active ? 'default' : 'outline'
                                        }
                                        disabled={!link.url}
                                        onClick={() => visitPageUrl(link.url)}
                                        className="min-w-8 px-2.5"
                                    >
                                        {link.label}
                                    </Button>
                                ))}

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={!orders.nextPageUrl}
                                    onClick={() =>
                                        visitPageUrl(orders.nextPageUrl)
                                    }
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Order Detail Modal */}
            <Dialog
                open={selectedOrder !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setSelectedOrderId(null);
                    }
                }}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                    {selectedOrder && (
                        <>
                            <DialogHeader>
                                <div className="flex items-center gap-2.5">
                                    <DialogTitle className="font-mono text-lg">
                                        #{selectedOrder.orderCode}
                                    </DialogTitle>
                                    <span
                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_META[selectedOrder.paymentStatus].badgeClass}`}
                                    >
                                        {
                                            STATUS_META[
                                                selectedOrder.paymentStatus
                                            ].label
                                        }
                                    </span>
                                </div>
                                <DialogDescription>
                                    Dipesan pada{' '}
                                    {selectedOrder.createdAtFormatted}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="mt-2 flex flex-col gap-4 text-sm">
                                {/* Customer Info */}
                                <div className="rounded-xl border border-border bg-muted/30 p-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <div className="font-semibold text-foreground">
                                                {selectedOrder.customerName}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {selectedOrder.customerPhone}
                                            </div>
                                        </div>
                                        <a
                                            href={`https://wa.me/${normalizeWhatsAppPhone(selectedOrder.customerPhone)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1fb858]"
                                        >
                                            <MessageCircle className="h-3.5 w-3.5" />
                                            Chat WA
                                        </a>
                                    </div>

                                    <div className="mt-3 flex flex-col gap-1.5 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                                        <div className="flex items-center gap-2">
                                            {selectedOrder.deliveryMethod ===
                                            'delivery' ? (
                                                <Truck className="h-3.5 w-3.5 text-caramel" />
                                            ) : (
                                                <Store className="h-3.5 w-3.5 text-caramel" />
                                            )}
                                            <span className="font-medium text-foreground">
                                                {selectedOrder.deliveryMethod ===
                                                'delivery'
                                                    ? 'Pengiriman Kurir'
                                                    : 'Ambil Sendiri di Toko'}
                                            </span>
                                            <span>•</span>
                                            <Calendar className="h-3.5 w-3.5" />
                                            <span>
                                                {selectedOrder.deliveryDate}
                                            </span>
                                        </div>

                                        {selectedOrder.address && (
                                            <div className="flex items-start gap-2">
                                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-caramel" />
                                                <span>
                                                    {selectedOrder.address}
                                                </span>
                                            </div>
                                        )}

                                        {selectedOrder.cakeNote && (
                                            <div className="mt-1 rounded-lg bg-background px-3 py-2 text-foreground">
                                                <span className="font-semibold text-caramel">
                                                    Ucapan Kue:
                                                </span>{' '}
                                                {selectedOrder.cakeNote}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Items */}
                                <div className="rounded-xl border border-border p-4">
                                    <h4 className="mb-2.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        Rincian Pesanan
                                    </h4>
                                    <ul className="flex flex-col gap-2">
                                        {selectedOrder.items.map((item) => (
                                            <li
                                                key={item.id}
                                                className="flex items-center justify-between gap-2 text-sm"
                                            >
                                                <span>
                                                    {item.quantity}×{' '}
                                                    {item.cakeName}
                                                </span>
                                                <span className="font-medium">
                                                    {formatRupiah(
                                                        item.lineTotal,
                                                    )}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="mt-3 flex flex-col gap-1 border-t border-border/70 pt-3 text-xs">
                                        <div className="flex justify-between text-muted-foreground">
                                            <span>Subtotal</span>
                                            <span>
                                                {formatRupiah(
                                                    selectedOrder.subtotal,
                                                )}
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-muted-foreground">
                                            <span>Ongkos Kirim</span>
                                            <span>
                                                {selectedOrder.deliveryFee === 0
                                                    ? 'Gratis'
                                                    : formatRupiah(
                                                          selectedOrder.deliveryFee,
                                                      )}
                                            </span>
                                        </div>
                                        <div className="mt-1 flex justify-between text-base font-bold text-foreground">
                                            <span>Total Belanja</span>
                                            <span>
                                                {formatRupiah(
                                                    selectedOrder.grandTotal,
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Bank */}
                                <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 px-4 py-3 text-xs">
                                    <Landmark className="h-4 w-4 shrink-0 text-caramel" />
                                    <span>
                                        Tujuan Transfer:{' '}
                                        <strong>
                                            {selectedOrder.bankName}
                                        </strong>{' '}
                                        — {selectedOrder.bankAccountNumber} (a.n.{' '}
                                        {selectedOrder.bankAccountHolder})
                                    </span>
                                </div>

                                {/* Status Actions */}
                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                                    <div className="flex flex-wrap gap-2">
                                        {selectedOrder.paymentStatus !==
                                            'paid' && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={() =>
                                                    handleChangeStatus(
                                                        selectedOrder,
                                                        'paid',
                                                    )
                                                }
                                                className="bg-emerald-700 text-white hover:bg-emerald-800"
                                            >
                                                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                                Tandai Sudah Bayar
                                            </Button>
                                        )}
                                        {selectedOrder.paymentStatus !==
                                            'unpaid' && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    handleChangeStatus(
                                                        selectedOrder,
                                                        'unpaid',
                                                    )
                                                }
                                            >
                                                <Clock className="mr-1.5 h-3.5 w-3.5" />
                                                Belum Bayar
                                            </Button>
                                        )}
                                        {selectedOrder.paymentStatus !==
                                            'cancelled' && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    handleChangeStatus(
                                                        selectedOrder,
                                                        'cancelled',
                                                    )
                                                }
                                                className="text-destructive hover:text-destructive"
                                            >
                                                <XCircle className="mr-1.5 h-3.5 w-3.5" />
                                                Batalkan
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

AdminOrdersIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Pesanan', href: adminOrdersIndex() },
    ],
};
