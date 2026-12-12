import { Head, Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    Banknote,
    BarChart3,
    CakeSlice,
    Clock,
    ExternalLink,
    Plus,
    ShoppingBag,
    SlidersHorizontal,
    Sparkles,
    Star,
} from 'lucide-react';
import {
    formatRupiah,
    type CakeProduct,
    type OrderRecord,
    type SalesChartPoint,
} from '@/data/cakes';
import { dashboard, home } from '@/routes';
import { index as adminCakesIndex } from '@/routes/admin/cakes';
import { index as adminOrdersIndex } from '@/routes/admin/orders';
import { edit as adminStoreSettingsEdit } from '@/routes/admin/store-settings';

interface DashboardProps {
    stats: {
        totalRevenue: number;
        pendingRevenue: number;
        totalOrders: number;
        paidOrders: number;
        unpaidOrders: number;
        totalCakes: number;
        activeCakes: number;
        totalCategories: number;
    };
    storeName: string;
    salesChart: SalesChartPoint[];
    recentOrders: OrderRecord[];
    recentCakes: CakeProduct[];
}

export default function Dashboard({
    stats,
    storeName,
    salesChart,
    recentOrders,
    recentCakes,
}: DashboardProps) {
    const maxDailyRevenue = Math.max(
        1,
        ...salesChart.map((d) => d.paidRevenue + d.unpaidRevenue),
    );

    const statCards = [
        {
            label: 'Total Penjualan (Lunas)',
            value: formatRupiah(stats.totalRevenue),
            sublabel: `${stats.paidOrders} pesanan sudah dibayar`,
            icon: Banknote,
            iconClass:
                'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
            isCurrency: true,
        },
        {
            label: 'Menunggu Pembayaran',
            value: formatRupiah(stats.pendingRevenue),
            sublabel: `${stats.unpaidOrders} pesanan belum dibayar`,
            icon: Clock,
            iconClass:
                'bg-amber-100/90 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300',
            isCurrency: true,
        },
        {
            label: 'Total Pesanan Masuk',
            value: String(stats.totalOrders),
            sublabel: `${stats.paidOrders} lunas • ${stats.unpaidOrders} pending`,
            icon: ShoppingBag,
            iconClass:
                'bg-blush text-caramel-dark dark:bg-caramel/20 dark:text-caramel',
            isCurrency: false,
        },
        {
            label: 'Katalog Kue Aktif',
            value: `${stats.activeCakes} / ${stats.totalCakes}`,
            sublabel: `${stats.totalCategories} kategori menu`,
            icon: CakeSlice,
            iconClass:
                'bg-espresso/10 text-espresso dark:bg-white/10 dark:text-cream',
            isCurrency: false,
        },
    ];

    return (
        <>
            <Head title="Dashboard Admin" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-7">
                {/* Editorial Espresso Hero Welcome Banner */}
                <section className="relative overflow-hidden rounded-3xl bg-espresso p-6 text-cream shadow-[0_20px_50px_-15px_rgba(44,30,26,0.3)] sm:p-8">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-caramel/25 blur-3xl"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#e7b98f]/15 blur-3xl"
                    />

                    <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                        <div className="max-w-2xl">
                            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#f0cfb0] uppercase backdrop-blur-sm">
                                <Sparkles className="h-3.5 w-3.5 text-caramel" />
                                <span>Atelier Control Center</span>
                            </div>
                            <h1 className="font-serif text-3xl leading-tight font-semibold tracking-tight text-white sm:text-4xl">
                                Selamat Datang di{' '}
                                <span className="text-[#e7b98f] italic">
                                    {storeName}
                                </span>
                            </h1>
                            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-cream/75">
                                Pantau statistik penjualan, konfirmasi status
                                pembayaran pelanggan, serta kelola katalog kue
                                dan tampilan website toko Anda.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <a
                                href={home().url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20"
                            >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>Lihat Website</span>
                            </a>
                            <Link
                                href={adminOrdersIndex()}
                                className="inline-flex items-center gap-2 rounded-full bg-caramel px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-black/20 transition-all hover:bg-caramel-dark active:scale-95"
                            >
                                <ShoppingBag className="h-4 w-4" />
                                <span>Kelola Pesanan</span>
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Sales Statistics Cards */}
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {statCards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <div
                                key={card.label}
                                className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-[0_8px_24px_rgba(44,30,26,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-caramel/40 hover:shadow-[0_14px_30px_rgba(44,30,26,0.07)]"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                        {card.label}
                                    </span>
                                    <div
                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${card.iconClass}`}
                                    >
                                        <Icon className="h-5 w-5" />
                                    </div>
                                </div>
                                <div className="mt-4">
                                    <div
                                        className={`font-serif leading-none font-bold text-foreground ${
                                            card.isCurrency
                                                ? 'text-2xl sm:text-3xl'
                                                : 'text-4xl'
                                        }`}
                                    >
                                        {card.value}
                                    </div>
                                    <p className="mt-1.5 text-xs text-muted-foreground">
                                        {card.sublabel}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </section>

                {/* Sales Chart + Recent Orders */}
                <section className="grid gap-6 lg:grid-cols-12">
                    {/* 7-Day Sales Bar Chart */}
                    <div className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-[0_8px_24px_rgba(44,30,26,0.03)] lg:col-span-7">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] text-caramel uppercase">
                                    <BarChart3 className="h-3.5 w-3.5" />
                                    Grafik Penjualan
                                </span>
                                <h2 className="mt-0.5 font-serif text-2xl font-semibold text-foreground">
                                    Omzet 7 Hari Terakhir
                                </h2>
                            </div>

                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-full bg-caramel" />
                                    Sudah Bayar
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-full border border-caramel/40 bg-blush" />
                                    Belum Bayar
                                </span>
                            </div>
                        </div>

                        {/* Interactive Vertical Bar Chart */}
                        <div className="mt-8 flex h-56 items-end justify-between gap-2 sm:gap-4">
                            {salesChart.map((point) => {
                                const totalDay =
                                    point.paidRevenue + point.unpaidRevenue;
                                const paidHeight =
                                    totalDay > 0
                                        ? Math.max(
                                              point.paidRevenue > 0 ? 8 : 0,
                                              Math.round(
                                                  (point.paidRevenue /
                                                      maxDailyRevenue) *
                                                      100,
                                              ),
                                          )
                                        : 0;
                                const unpaidHeight =
                                    totalDay > 0
                                        ? Math.max(
                                              point.unpaidRevenue > 0 ? 8 : 0,
                                              Math.round(
                                                  (point.unpaidRevenue /
                                                      maxDailyRevenue) *
                                                      100,
                                              ),
                                          )
                                        : 0;

                                return (
                                    <div
                                        key={point.date}
                                        className="group relative flex h-full flex-1 flex-col items-center justify-end gap-2"
                                    >
                                        {/* Hover Tooltip */}
                                        <div className="pointer-events-none absolute -top-14 left-1/2 z-20 hidden -translate-x-1/2 rounded-xl bg-espresso px-3 py-2 text-center text-[11px] whitespace-nowrap text-cream shadow-lg group-hover:block">
                                            <div className="font-semibold">
                                                {point.label} (
                                                {point.ordersCount} pesanan)
                                            </div>
                                            <div className="text-[#e7b98f]">
                                                Lunas:{' '}
                                                {formatRupiah(
                                                    point.paidRevenue,
                                                )}
                                            </div>
                                            {point.unpaidRevenue > 0 && (
                                                <div className="text-cream/70">
                                                    Pending:{' '}
                                                    {formatRupiah(
                                                        point.unpaidRevenue,
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Stacked Bar */}
                                        <div className="flex h-44 w-full max-w-12 flex-col justify-end overflow-hidden rounded-t-xl bg-muted/40 p-1">
                                            {totalDay === 0 ? (
                                                <div className="h-1.5 w-full rounded-full bg-border/80" />
                                            ) : (
                                                <div className="flex h-full w-full flex-col justify-end gap-0.5">
                                                    {unpaidHeight > 0 && (
                                                        <div
                                                            style={{
                                                                height: `${unpaidHeight}%`,
                                                            }}
                                                            className="w-full rounded-t-md bg-[#e8ccb8] transition-all duration-500"
                                                        />
                                                    )}
                                                    {paidHeight > 0 && (
                                                        <div
                                                            style={{
                                                                height: `${paidHeight}%`,
                                                            }}
                                                            className="w-full rounded-t-md bg-gradient-to-t from-espresso to-caramel transition-all duration-500 dark:from-caramel-dark dark:to-[#e7b98f]"
                                                        />
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <span className="text-[11px] font-medium text-muted-foreground">
                                            {point.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Recent Orders */}
                    <div className="flex flex-col rounded-3xl border border-border bg-card p-6 shadow-[0_8px_24px_rgba(44,30,26,0.03)] lg:col-span-5">
                        <div className="mb-4 flex items-end justify-between gap-2">
                            <div>
                                <span className="text-[11px] font-semibold tracking-[0.16em] text-caramel uppercase">
                                    Transaksi Masuk
                                </span>
                                <h2 className="mt-0.5 font-serif text-2xl font-semibold text-foreground">
                                    Pesanan Terbaru
                                </h2>
                            </div>
                            <Link
                                href={adminOrdersIndex()}
                                className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:border-caramel hover:text-caramel-dark"
                            >
                                Semua
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        {recentOrders.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border py-10 text-center">
                                <ShoppingBag className="mb-2 h-8 w-8 text-caramel/50" />
                                <p className="text-sm font-medium text-foreground">
                                    Belum ada pesanan masuk
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Pesanan dari checkout akan tampil di sini.
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2.5">
                                {recentOrders.map((order) => (
                                    <Link
                                        key={order.id}
                                        href={adminOrdersIndex()}
                                        className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/50 p-3.5 transition-all hover:border-caramel/40 hover:bg-background"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs font-bold text-foreground">
                                                    #{order.orderCode}
                                                </span>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                        order.paymentStatus ===
                                                        'paid'
                                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                            : order.paymentStatus ===
                                                                'cancelled'
                                                              ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                                              : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                                                    }`}
                                                >
                                                    {order.paymentStatus ===
                                                    'paid'
                                                        ? 'Sudah Bayar'
                                                        : order.paymentStatus ===
                                                            'cancelled'
                                                          ? 'Dibatalkan'
                                                          : 'Belum Bayar'}
                                                </span>
                                            </div>
                                            <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
                                                {order.customerName}
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                {order.items.length} produk •{' '}
                                                {order.createdAtFormatted}
                                            </div>
                                        </div>

                                        <div className="shrink-0 text-right font-bold text-foreground">
                                            {formatRupiah(order.grandTotal)}
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* Quick Actions + Recent Cakes */}
                <section className="grid gap-6 lg:grid-cols-12">
                    <div className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-[0_8px_24px_rgba(44,30,26,0.03)] lg:col-span-4">
                        <div>
                            <span className="text-[11px] font-semibold tracking-[0.16em] text-caramel uppercase">
                                Pintasan Cepat
                            </span>
                            <h2 className="mt-0.5 font-serif text-2xl font-semibold text-foreground">
                                Kelola Butik Anda
                            </h2>
                        </div>

                        <div className="flex flex-col gap-3">
                            <Link
                                href={adminCakesIndex()}
                                className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/60 p-4 transition-all hover:border-caramel/50 hover:bg-blush/40 dark:hover:bg-accent"
                            >
                                <div className="flex items-center gap-3.5">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-espresso text-cream transition-colors group-hover:bg-caramel-dark dark:bg-caramel">
                                        <CakeSlice className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-foreground">
                                            Katalog & Kategori Kue
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            Tambah menu, edit harga & foto kue
                                        </div>
                                    </div>
                                </div>
                                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-caramel-dark" />
                            </Link>

                            <Link
                                href={adminStoreSettingsEdit()}
                                className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/60 p-4 transition-all hover:border-caramel/50 hover:bg-blush/40 dark:hover:bg-accent"
                            >
                                <div className="flex items-center gap-3.5">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blush text-caramel-dark transition-colors group-hover:bg-caramel group-hover:text-white dark:bg-caramel/20 dark:text-caramel">
                                        <SlidersHorizontal className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-foreground">
                                            Tampilan & Info Toko
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            Hero, promo, WhatsApp & rekening
                                        </div>
                                    </div>
                                </div>
                                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-caramel-dark" />
                            </Link>
                        </div>
                    </div>

                    {/* Recent Cakes Showcase */}
                    <div className="rounded-3xl border border-border bg-card p-6 shadow-[0_8px_24px_rgba(44,30,26,0.03)] lg:col-span-8">
                        <div className="mb-5 flex items-end justify-between gap-4">
                            <div>
                                <span className="text-[11px] font-semibold tracking-[0.16em] text-caramel uppercase">
                                    Katalog Terbaru
                                </span>
                                <h2 className="mt-0.5 font-serif text-2xl font-semibold text-foreground">
                                    Produk Kue Terkini
                                </h2>
                            </div>
                            <Link
                                href={adminCakesIndex()}
                                className="inline-flex items-center gap-1 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-caramel hover:text-caramel-dark"
                            >
                                <span>Semua Produk</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        {recentCakes.length === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-12 text-center">
                                <CakeSlice className="mb-2 h-8 w-8 text-caramel/60" />
                                <p className="text-sm font-medium text-foreground">
                                    Belum ada produk kue di katalog
                                </p>
                                <Link
                                    href={adminCakesIndex()}
                                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-cream"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Tambah Kue Pertama
                                </Link>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3">
                                {recentCakes.map((cake) => (
                                    <div
                                        key={cake.id}
                                        className="group flex items-center justify-between gap-4 rounded-2xl border border-border/70 bg-background/40 p-3 transition-all hover:border-caramel/40 hover:bg-background"
                                    >
                                        <div className="flex min-w-0 items-center gap-3.5">
                                            <img
                                                src={cake.image}
                                                alt={cake.name}
                                                className="h-14 w-14 shrink-0 rounded-xl object-cover shadow-xs"
                                            />
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] font-semibold tracking-wider text-caramel uppercase">
                                                        {cake.category}
                                                    </span>
                                                    {cake.badge && (
                                                        <span className="rounded-full bg-blush px-2 py-0.5 text-[10px] font-semibold text-espresso-soft dark:bg-caramel/20 dark:text-caramel">
                                                            {cake.badge}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="truncate font-serif text-lg font-semibold text-foreground">
                                                    {cake.name}
                                                </div>
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <span>{cake.size}</span>
                                                    <span>•</span>
                                                    <span className="inline-flex items-center gap-0.5 font-medium text-foreground">
                                                        <Star className="h-3 w-3 fill-caramel text-caramel" />
                                                        {cake.rating.toFixed(1)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="shrink-0 text-right">
                                            <div className="text-sm font-bold text-foreground sm:text-base">
                                                {formatRupiah(cake.price)}
                                            </div>
                                            <span
                                                className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                    cake.isActive
                                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                        : 'bg-muted text-muted-foreground'
                                                }`}
                                            >
                                                {cake.isActive
                                                    ? 'Aktif'
                                                    : 'Disembunyikan'}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
