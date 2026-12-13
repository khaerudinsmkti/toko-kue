import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUp,
    Award,
    CakeSlice,
    ChefHat,
    ChevronLeft,
    ChevronRight,
    Clock,
    CreditCard,
    Home,
    Instagram,
    LayoutDashboard,
    MapPin,
    MessageCircle,
    Search,
    ShoppingBag,
    Sparkles,
    Star,
    Truck,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CakeCard } from '@/components/bakery/cake-card';
import { CakeDetailModal } from '@/components/bakery/cake-detail-modal';
import { CartDrawer } from '@/components/bakery/cart-drawer';
import { CheckoutModal } from '@/components/bakery/checkout-modal';
import { ShimmerImage } from '@/components/bakery/shimmer-image';
import {
    DEFAULT_STORE_SETTINGS,
    formatRupiah,
    type CakeProduct,
    type StoreSettings,
} from '@/data/cakes';
import { useCart } from '@/hooks/use-cart';
import { dashboard, login } from '@/routes';
import { view as recordCakeView } from '@/routes/cakes';

type SortOption = 'featured' | 'views-desc' | 'price-asc' | 'price-desc';

const INITIAL_CATALOG_COUNT = 12;
const LOAD_MORE_STEP = 6;

function getXsrfToken(): string {
    if (typeof document === 'undefined') {
        return '';
    }
    const match = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));
    return match ? decodeURIComponent(match.split('=')[1]) : '';
}

interface WelcomeProps {
    categories?: string[];
    cakes?: CakeProduct[];
    storeSettings?: StoreSettings;
}

const ORDER_STEPS = [
    {
        step: '01',
        icon: Sparkles,
        title: 'Pilih Kue Favorit',
        description:
            'Telusuri katalog berdasarkan kategori dan tambahkan kue pilihan Anda ke keranjang.',
    },
    {
        step: '02',
        icon: ShoppingBag,
        title: 'Checkout Pesanan',
        description:
            'Isi detail pemesan, tanggal pengiriman, serta ucapan khusus pada kue Anda.',
    },
    {
        step: '03',
        icon: CreditCard,
        title: 'Transfer ke Rekening',
        description:
            'Salin nomor rekening penjual dan lakukan transfer sesuai total belanja.',
    },
    {
        step: '04',
        icon: MessageCircle,
        title: 'Konfirmasi WhatsApp',
        description:
            'Klik tombol konfirmasi untuk mengirim detail pesanan & bukti transfer ke WhatsApp kami.',
    },
];

export default function Welcome({
    categories = [],
    cakes = [],
    storeSettings = DEFAULT_STORE_SETTINGS,
}: WelcomeProps) {
    const { auth } = usePage().props;
    const cart = useCart(cakes);

    const allCategories = useMemo(() => ['Semua', ...categories], [categories]);

    const [activeCategory, setActiveCategory] = useState<string>('Semua');
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState<SortOption>('featured');
    const [visibleCount, setVisibleCount] = useState(INITIAL_CATALOG_COUNT);
    const [selectedProduct, setSelectedProduct] = useState<CakeProduct | null>(
        null,
    );
    const [detailOpen, setDetailOpen] = useState(false);
    const [cartOpen, setCartOpen] = useState(false);
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [showBackToTop, setShowBackToTop] = useState(false);
    const [heroSlideIndex, setHeroSlideIndex] = useState(0);
    const [heroPaused, setHeroPaused] = useState(false);

    const heroSlides = useMemo(() => {
        if (storeSettings.heroImages && storeSettings.heroImages.length > 0) {
            return storeSettings.heroImages;
        }
        return [storeSettings.heroImage];
    }, [storeSettings.heroImages, storeSettings.heroImage]);

    useEffect(() => {
        if (heroSlides.length <= 1 || heroPaused) {
            return;
        }
        const timer = window.setInterval(() => {
            setHeroSlideIndex((prev) => (prev + 1) % heroSlides.length);
        }, 4500);
        return () => window.clearInterval(timer);
    }, [heroSlides.length, heroPaused]);
    const [viewCounts, setViewCounts] = useState<Record<string, number>>(() => {
        const map: Record<string, number> = {};
        for (const cake of cakes) {
            map[cake.id] = cake.viewsCount ?? 0;
        }
        return map;
    });

    const trackCakeView = useCallback(async (product: CakeProduct) => {
        const numericId = Number(product.id);
        if (!Number.isFinite(numericId)) {
            return;
        }
        try {
            const response = await fetch(recordCakeView.url(numericId), {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
                credentials: 'same-origin',
            });
            if (response.ok) {
                const payload = (await response.json()) as {
                    viewsCount?: number;
                };
                if (typeof payload.viewsCount === 'number') {
                    setViewCounts((prev) => ({
                        ...prev,
                        [product.id]: payload.viewsCount as number,
                    }));
                }
            }
        } catch {
            // Silently ignore network errors for analytics counter
        }
    }, []);

    const categoryCounts = useMemo(() => {
        const counts: Record<string, number> = {
            Semua: cakes.length,
        };
        for (const cat of categories) {
            counts[cat] = 0;
        }
        for (const cake of cakes) {
            counts[cake.category] = (counts[cake.category] ?? 0) + 1;
        }
        return counts;
    }, [cakes, categories]);

    const filteredProducts = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        const filtered = cakes.filter((product) => {
            const matchesCategory =
                activeCategory === 'Semua' ||
                product.category === activeCategory;
            const matchesQuery =
                query === '' ||
                product.name.toLowerCase().includes(query) ||
                product.description.toLowerCase().includes(query) ||
                product.category.toLowerCase().includes(query);
            return matchesCategory && matchesQuery;
        });

        if (sortBy === 'views-desc') {
            return [...filtered].sort(
                (a, b) =>
                    (viewCounts[b.id] ?? b.viewsCount ?? 0) -
                    (viewCounts[a.id] ?? a.viewsCount ?? 0),
            );
        }
        if (sortBy === 'price-asc') {
            return [...filtered].sort((a, b) => a.price - b.price);
        }
        if (sortBy === 'price-desc') {
            return [...filtered].sort((a, b) => b.price - a.price);
        }
        return filtered;
    }, [cakes, activeCategory, searchQuery, sortBy, viewCounts]);

    useEffect(() => {
        setVisibleCount(INITIAL_CATALOG_COUNT);
    }, [activeCategory, searchQuery, sortBy]);

    const visibleProducts = useMemo(
        () => filteredProducts.slice(0, visibleCount),
        [filteredProducts, visibleCount],
    );

    const remainingCount = Math.max(
        0,
        filteredProducts.length - visibleProducts.length,
    );

    const handleAddToCart = (product: CakeProduct, quantity = 1) => {
        cart.addItem(product, quantity);
        toast.success(`${product.name} ditambahkan ke keranjang`, {
            action: {
                label: 'Lihat Keranjang',
                onClick: () => setCartOpen(true),
            },
        });
    };

    const handleOpenDetail = useCallback(
        (product: CakeProduct) => {
            setSelectedProduct(product);
            setDetailOpen(true);
            void trackCakeView(product);
        },
        [trackCakeView],
    );

    useEffect(() => {
        const handleScroll = () => {
            setShowBackToTop(window.scrollY > 360);
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined' || cakes.length === 0) {
            return;
        }
        const cakeParam = new URLSearchParams(window.location.search).get(
            'cake',
        );
        if (!cakeParam) {
            return;
        }
        const matched = cakes.find(
            (c) => c.slug === cakeParam || c.id === cakeParam,
        );
        if (matched) {
            handleOpenDetail(matched);
        }
    }, [cakes, handleOpenDetail]);

    const handleProceedToCheckout = () => {
        setCartOpen(false);
        setCheckoutOpen(true);
    };

    const handleOrderFinished = () => {
        cart.clearCart();
        toast.success(
            'Terima kasih! Kami menantikan konfirmasi pembayaran Anda di WhatsApp.',
        );
    };

    const brandInitial =
        storeSettings.storeName.trim().charAt(0).toUpperCase() || 'M';

    return (
        <>
            <Head
                title={`${storeSettings.storeName} — ${storeSettings.tagline}`}
            />

            <div className="min-h-screen bg-cream pb-20 text-espresso selection:bg-caramel/25 selection:text-espresso md:pb-0">
                {/* Optional Promo Announcement Bar (Admin Controlled) */}
                {storeSettings.showAnnouncement &&
                    storeSettings.announcementBar.trim() !== '' && (
                        <div className="bg-espresso px-4 py-2 text-center text-xs font-medium text-cream">
                            {storeSettings.announcementBar}
                        </div>
                    )}

                {/* Sticky Glassmorphic Navbar */}
                <header className="sticky top-0 z-40 border-b border-[#e9dfd3]/80 bg-cream/85 backdrop-blur-md">
                    <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
                        <a
                            href="#beranda"
                            className="group flex items-center gap-2.5"
                        >
                            {storeSettings.storeLogo ? (
                                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-[#e5d8c8] bg-white shadow-xs transition-transform group-hover:scale-105">
                                    <img
                                        src={storeSettings.storeLogo}
                                        alt={storeSettings.storeName}
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                            ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-espresso font-serif text-lg font-bold text-cream shadow-xs transition-transform group-hover:scale-105">
                                    {brandInitial}
                                </div>
                            )}
                            <div className="flex flex-col">
                                <span className="font-serif text-xl leading-none font-bold tracking-tight text-espresso">
                                    {storeSettings.storeName}
                                </span>
                                <span className="text-[10px] font-medium tracking-[0.18em] text-caramel uppercase">
                                    {storeSettings.tagline}
                                </span>
                            </div>
                        </a>

                        <nav className="hidden items-center gap-8 text-sm font-medium text-espresso-soft md:flex">
                            <a
                                href="#beranda"
                                className="transition-colors hover:text-caramel-dark"
                            >
                                Beranda
                            </a>
                            <a
                                href="#katalog"
                                className="transition-colors hover:text-caramel-dark"
                            >
                                Katalog Kue
                            </a>
                            <a
                                href="#cara-pesan"
                                className="transition-colors hover:text-caramel-dark"
                            >
                                Cara Pesan
                            </a>
                            <a
                                href="#kontak"
                                className="transition-colors hover:text-caramel-dark"
                            >
                                Kontak
                            </a>
                        </nav>

                        <div className="flex items-center gap-2.5">
                            {auth?.user && (
                                <Link
                                    href={dashboard()}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd3c4] bg-white px-3.5 py-2 text-xs font-semibold text-espresso transition-colors hover:border-espresso"
                                >
                                    <LayoutDashboard className="h-3.5 w-3.5 text-caramel" />
                                    <span className="hidden sm:inline">
                                        Admin
                                    </span>
                                </Link>
                            )}

                            <button
                                type="button"
                                onClick={() => setCartOpen(true)}
                                className="relative inline-flex cursor-pointer items-center gap-2 rounded-full bg-espresso px-4 py-2.5 text-xs font-semibold text-cream shadow-sm transition-all hover:bg-caramel-dark active:scale-95 sm:px-5"
                                aria-label="Buka keranjang belanja"
                            >
                                <ShoppingBag className="h-4 w-4" />
                                <span className="hidden sm:inline">
                                    Keranjang
                                </span>
                                {cart.totalItems > 0 && (
                                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-caramel px-1.5 text-[11px] font-bold text-white">
                                        {cart.totalItems}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>
                </header>

                {/* Hero Section */}
                <section
                    id="beranda"
                    className="relative overflow-hidden pt-10 pb-16 sm:pt-14 sm:pb-24"
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-caramel/10 blur-3xl"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-blush blur-3xl"
                    />

                    <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
                        {/* Left Editorial Copy */}
                        <div className="lg:col-span-6">
                            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#e5d8c8] bg-white/80 px-4 py-1.5 text-xs font-medium text-espresso-soft shadow-xs backdrop-blur-sm">
                                <Sparkles className="h-3.5 w-3.5 text-caramel" />
                                <span>{storeSettings.heroBadge}</span>
                            </div>

                            <h1 className="font-serif text-4xl leading-[1.08] font-semibold tracking-tight text-espresso sm:text-5xl lg:text-6xl">
                                {storeSettings.heroTitle}{' '}
                                <span className="text-caramel italic">
                                    {storeSettings.heroTitleHighlight}
                                </span>
                            </h1>

                            <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-warm sm:text-lg">
                                {storeSettings.heroDescription}
                            </p>

                            <div className="mt-8 flex flex-wrap items-center gap-3.5">
                                <a
                                    href="#katalog"
                                    className="inline-flex items-center gap-2 rounded-full bg-espresso px-7 py-3.5 text-sm font-semibold text-cream shadow-lg shadow-espresso/15 transition-all hover:bg-caramel-dark active:scale-95"
                                >
                                    <span>Jelajahi Katalog Kue</span>
                                    <ArrowRight className="h-4 w-4" />
                                </a>

                                <a
                                    href={`https://wa.me/${storeSettings.whatsappNumber}?text=${encodeURIComponent(`Halo ${storeSettings.storeName}, saya ingin konsultasi pesanan custom cake.`)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 rounded-full border border-[#d9c8b4] bg-white/90 px-6 py-3.5 text-sm font-semibold text-espresso transition-all hover:border-espresso hover:bg-white"
                                >
                                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                                    <span>Tanya Custom Cake</span>
                                </a>
                            </div>

                            {/* Trust Stats */}
                            <div className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-[#e8ddd0] pt-6">
                                <div>
                                    <div className="font-serif text-2xl font-bold text-espresso">
                                        100%
                                    </div>
                                    <div className="text-xs text-stone-warm">
                                        Mentega Premium
                                    </div>
                                </div>
                                <div>
                                    <div className="font-serif text-2xl font-bold text-espresso">
                                        4.9★
                                    </div>
                                    <div className="text-xs text-stone-warm">
                                        1.200+ Ulasan
                                    </div>
                                </div>
                                <div>
                                    <div className="font-serif text-2xl font-bold text-espresso">
                                        Same-Day
                                    </div>
                                    <div className="text-xs text-stone-warm">
                                        Kurir Khusus Kue
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Framed Auto-Playing Patisserie Hero Slider */}
                        <div className="relative lg:col-span-6">
                            <div
                                onMouseEnter={() => setHeroPaused(true)}
                                onMouseLeave={() => setHeroPaused(false)}
                                className="group relative overflow-hidden rounded-[2rem] border border-[#e8ddd0] bg-white p-3 shadow-[0_25px_60px_-15px_rgba(44,30,26,0.14)]"
                            >
                                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-cream-dark">
                                    {heroSlides.map((slideSrc, idx) => (
                                        <div
                                            key={`${slideSrc}-${idx}`}
                                            className={`absolute inset-0 transition-all duration-700 ease-in-out ${
                                                idx === heroSlideIndex
                                                    ? 'z-10 scale-100 opacity-100'
                                                    : 'pointer-events-none z-0 scale-105 opacity-0'
                                            }`}
                                        >
                                            <ShimmerImage
                                                src={slideSrc}
                                                alt={`${storeSettings.heroFeaturedTitle} - Slide ${idx + 1}`}
                                                loading={
                                                    idx === 0 ? 'eager' : 'lazy'
                                                }
                                            />
                                        </div>
                                    ))}

                                    {/* Slider Controls (when > 1 slide) */}
                                    {heroSlides.length > 1 && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setHeroSlideIndex((prev) =>
                                                        prev === 0
                                                            ? heroSlides.length -
                                                              1
                                                            : prev - 1,
                                                    )
                                                }
                                                aria-label="Slide sebelumnya"
                                                className="absolute top-1/2 left-3 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/85 text-espresso opacity-0 shadow-md backdrop-blur-sm transition-all group-hover:opacity-100 hover:bg-espresso hover:text-cream"
                                            >
                                                <ChevronLeft className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setHeroSlideIndex(
                                                        (prev) =>
                                                            (prev + 1) %
                                                            heroSlides.length,
                                                    )
                                                }
                                                aria-label="Slide berikutnya"
                                                className="absolute top-1/2 right-3 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/85 text-espresso opacity-0 shadow-md backdrop-blur-sm transition-all group-hover:opacity-100 hover:bg-espresso hover:text-cream"
                                            >
                                                <ChevronRight className="h-4 w-4" />
                                            </button>

                                            {/* Slide Dots Indicator */}
                                            <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 rounded-full bg-espresso/60 px-2.5 py-1.5 backdrop-blur-md">
                                                {heroSlides.map((_, idx) => (
                                                    <button
                                                        key={`hero-dot-${idx}`}
                                                        type="button"
                                                        onClick={() =>
                                                            setHeroSlideIndex(
                                                                idx,
                                                            )
                                                        }
                                                        aria-label={`Pilih slide ${idx + 1}`}
                                                        className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                                                            idx ===
                                                            heroSlideIndex
                                                                ? 'w-5 bg-white'
                                                                : 'w-1.5 bg-white/45 hover:bg-white/80'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>

                                {/* Floating Signature Pill */}
                                <div className="absolute right-6 bottom-6 left-6 z-20 flex items-center justify-between gap-4 rounded-2xl border border-white/60 bg-white/90 px-4 py-3 shadow-lg backdrop-blur-md sm:right-8 sm:bottom-8 sm:left-8">
                                    <div>
                                        <span className="text-[10px] font-semibold tracking-[0.16em] text-caramel uppercase">
                                            {storeSettings.heroFeaturedLabel}
                                        </span>
                                        <p className="font-serif text-lg font-semibold text-espresso">
                                            {storeSettings.heroFeaturedTitle}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1 rounded-full bg-cream px-3 py-1.5 text-xs font-bold text-espresso">
                                        <Star className="h-3.5 w-3.5 fill-caramel text-caramel" />
                                        {Number(
                                            storeSettings.heroFeaturedRating,
                                        ).toFixed(1)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Value Proposition Strip */}
                <section className="border-y border-[#eae0d5] bg-white/70 py-10">
                    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
                        <div className="flex items-start gap-4">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blush text-caramel-dark">
                                <ChefHat className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="font-serif text-lg font-semibold text-espresso">
                                    Resep Artisan & Tanpa Pengawet
                                </h2>
                                <p className="mt-1 text-xs leading-relaxed text-stone-warm">
                                    Setiap kue dibuat fresh di dapur kami
                                    menggunakan bahan alami berkualitas tinggi.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blush text-caramel-dark">
                                <Truck className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="font-serif text-lg font-semibold text-espresso">
                                    Pengiriman Aman & Gratis Ongkir
                                </h2>
                                <p className="mt-1 text-xs leading-relaxed text-stone-warm">
                                    Gratis ongkir untuk pembelian minimal{' '}
                                    {formatRupiah(
                                        storeSettings.freeDeliveryThreshold,
                                    )}{' '}
                                    dengan kemasan berpendingin.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blush text-caramel-dark">
                                <Award className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="font-serif text-lg font-semibold text-espresso">
                                    Kartu Ucapan & Lilin Gratis
                                </h2>
                                <p className="mt-1 text-xs leading-relaxed text-stone-warm">
                                    Tulis ucapan spesial Anda saat checkout dan
                                    kami sematkan pada kotak hantaran elegan.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Main Cake Catalog Section */}
                <section id="katalog" className="py-16 sm:py-24">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
                            <div>
                                <span className="text-xs font-semibold tracking-[0.2em] text-caramel uppercase">
                                    Koleksi Kami
                                </span>
                                <h2 className="mt-2 font-serif text-3xl font-semibold text-espresso sm:text-4xl">
                                    Katalog Kue Pilihan
                                </h2>
                                <p className="mt-2 max-w-xl text-sm text-stone-warm">
                                    Pilih kategori favorit Anda, lihat detail
                                    komposisi, dan masukkan langsung ke
                                    keranjang belanja.
                                </p>
                            </div>

                            {/* Search & Sort Controls */}
                            <div className="flex w-full flex-col gap-2.5 sm:flex-row md:w-auto">
                                <div className="relative flex-1 sm:w-64">
                                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-warm" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) =>
                                            setSearchQuery(e.target.value)
                                        }
                                        placeholder="Cari kue atau rasa..."
                                        className="w-full rounded-full border border-[#e3d7c9] bg-white py-2.5 pr-9 pl-10 text-sm text-espresso placeholder:text-stone-warm/60 focus:border-caramel focus:ring-2 focus:ring-caramel/20 focus:outline-none"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-stone-warm hover:text-espresso"
                                            aria-label="Hapus pencarian"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>

                                <select
                                    value={sortBy}
                                    onChange={(e) =>
                                        setSortBy(e.target.value as SortOption)
                                    }
                                    aria-label="Urutkan produk"
                                    className="cursor-pointer rounded-full border border-[#e3d7c9] bg-white px-4 py-2.5 text-sm font-medium text-espresso focus:border-caramel focus:ring-2 focus:ring-caramel/20 focus:outline-none"
                                >
                                    <option value="featured">
                                        Urutkan: Rekomendasi
                                    </option>
                                    <option value="views-desc">
                                        Paling Banyak Dilihat
                                    </option>
                                    <option value="price-asc">
                                        Harga: Terendah
                                    </option>
                                    <option value="price-desc">
                                        Harga: Tertinggi
                                    </option>
                                </select>
                            </div>
                        </div>

                        {/* Category Filter Pills */}
                        <div className="mt-8 flex flex-wrap gap-2.5">
                            {allCategories.map((category) => {
                                const isActive = activeCategory === category;
                                return (
                                    <button
                                        key={category}
                                        type="button"
                                        onClick={() =>
                                            setActiveCategory(category)
                                        }
                                        className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-200 ${
                                            isActive
                                                ? 'bg-espresso text-cream shadow-md shadow-espresso/15'
                                                : 'border border-[#e4d8ca] bg-white text-espresso-soft hover:border-caramel hover:text-espresso'
                                        }`}
                                    >
                                        <span>{category}</span>
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                isActive
                                                    ? 'bg-white/20 text-cream'
                                                    : 'bg-cream text-stone-warm'
                                            }`}
                                        >
                                            {categoryCounts[category] ?? 0}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Product Grid */}
                        {filteredProducts.length === 0 ? (
                            <div className="mt-12 flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#dcccb9] bg-white/60 px-6 py-16 text-center">
                                <Search className="mb-3 h-10 w-10 text-caramel/60" />
                                <h3 className="font-serif text-2xl font-semibold text-espresso">
                                    Kue tidak ditemukan
                                </h3>
                                <p className="mt-1 max-w-sm text-sm text-stone-warm">
                                    Coba gunakan kata kunci lain atau lihat
                                    semua kategori kue kami.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveCategory('Semua');
                                        setSearchQuery('');
                                    }}
                                    className="mt-5 cursor-pointer rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-cream transition-colors hover:bg-caramel-dark"
                                >
                                    Tampilkan Semua Kue
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                                    {visibleProducts.map((product) => (
                                        <CakeCard
                                            key={product.id}
                                            product={product}
                                            storeName={storeSettings.storeName}
                                            viewsCount={
                                                viewCounts[product.id] ??
                                                product.viewsCount ??
                                                0
                                            }
                                            quantityInCart={cart.getItemQuantity(
                                                product.id,
                                            )}
                                            onAddToCart={(p) =>
                                                handleAddToCart(p, 1)
                                            }
                                            onUpdateQuantity={
                                                cart.updateQuantity
                                            }
                                            onSelectDetail={handleOpenDetail}
                                        />
                                    ))}
                                </div>

                                {remainingCount > 0 && (
                                    <div className="mt-10 flex flex-col items-center gap-2.5 text-center">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setVisibleCount(
                                                    (prev) =>
                                                        prev + LOAD_MORE_STEP,
                                                )
                                            }
                                            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-espresso/20 bg-white px-7 py-3 text-sm font-semibold text-espresso shadow-sm transition-all hover:border-espresso hover:bg-espresso hover:text-cream active:scale-95"
                                        >
                                            <span>
                                                Muat Lebih Banyak (+
                                                {Math.min(
                                                    LOAD_MORE_STEP,
                                                    remainingCount,
                                                )}
                                                )
                                            </span>
                                            <ArrowRight className="h-4 w-4" />
                                        </button>
                                        <span className="text-xs text-stone-warm">
                                            Menampilkan {visibleProducts.length}{' '}
                                            dari {filteredProducts.length} kue
                                        </span>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </section>

                {/* How to Order Section */}
                <section
                    id="cara-pesan"
                    className="border-t border-[#eae0d5] bg-white/80 py-16 sm:py-24"
                >
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mx-auto max-w-2xl text-center">
                            <span className="text-xs font-semibold tracking-[0.2em] text-caramel uppercase">
                                Alur Pemesanan
                            </span>
                            <h2 className="mt-2 font-serif text-3xl font-semibold text-espresso sm:text-4xl">
                                Mudah, Cepat & Transparan
                            </h2>
                            <p className="mt-2 text-sm text-stone-warm">
                                Dari memilih kue hingga konfirmasi pembayaran ke
                                WhatsApp penjual hanya dalam hitungan menit.
                            </p>
                        </div>

                        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            {ORDER_STEPS.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <div
                                        key={item.step}
                                        className="relative flex flex-col rounded-3xl border border-[#ece2d6] bg-cream/60 p-6 transition-all hover:border-caramel/40 hover:bg-white hover:shadow-md"
                                    >
                                        <div className="mb-5 flex items-center justify-between">
                                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-espresso text-cream">
                                                <Icon className="h-5 w-5" />
                                            </div>
                                            <span className="font-serif text-3xl font-bold text-caramel/35">
                                                {item.step}
                                            </span>
                                        </div>
                                        <h3 className="font-serif text-xl font-semibold text-espresso">
                                            {item.title}
                                        </h3>
                                        <p className="mt-2 text-sm leading-relaxed text-stone-warm">
                                            {item.description}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Boutique Espresso Footer */}
                <footer id="kontak" className="bg-espresso text-cream/90">
                    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
                        <div>
                            <div className="flex items-center gap-2.5">
                                {storeSettings.storeLogo ? (
                                    <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white">
                                        <img
                                            src={storeSettings.storeLogo}
                                            alt={storeSettings.storeName}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                ) : (
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-caramel font-serif text-lg font-bold text-white">
                                        {brandInitial}
                                    </div>
                                )}
                                <div>
                                    <div className="font-serif text-xl font-bold text-white">
                                        {storeSettings.storeName}
                                    </div>
                                    <div className="text-[10px] tracking-[0.18em] text-caramel uppercase">
                                        {storeSettings.tagline}
                                    </div>
                                </div>
                            </div>
                            <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream/70">
                                Menghadirkan kue artisan bercita rasa autentik
                                untuk ulang tahun, perayaan, dan hantaran
                                eksklusif.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 text-sm">
                            <h3 className="font-serif text-lg font-semibold text-white">
                                Kunjungi Butik Kami
                            </h3>
                            <div className="flex items-start gap-2.5 text-cream/75">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-caramel" />
                                <span>{storeSettings.address}</span>
                            </div>
                            <div className="flex items-center gap-2.5 text-cream/75">
                                <Clock className="h-4 w-4 shrink-0 text-caramel" />
                                <span>{storeSettings.openingHours}</span>
                            </div>
                            {storeSettings.instagram && (
                                <div className="flex items-center gap-2.5 text-cream/75">
                                    <Instagram className="h-4 w-4 shrink-0 text-caramel" />
                                    <span>{storeSettings.instagram}</span>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col gap-3 text-sm">
                            <h3 className="font-serif text-lg font-semibold text-white">
                                Pembayaran & Layanan
                            </h3>
                            <p className="text-cream/75">
                                Menerima transfer bank resmi ke rekening:
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {storeSettings.bankAccounts.map((bank) => (
                                    <span
                                        key={bank.id}
                                        className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-cream"
                                    >
                                        {bank.bankName}
                                    </span>
                                ))}
                            </div>
                            <a
                                href={`https://wa.me/${storeSettings.whatsappNumber}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 inline-flex w-fit items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#1fb858]"
                            >
                                <MessageCircle className="h-4 w-4" />
                                <span>
                                    WhatsApp {storeSettings.whatsappDisplay}
                                </span>
                            </a>
                        </div>
                    </div>

                    <div className="border-t border-white/10 py-5">
                        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-cream/55 sm:flex-row sm:px-6 lg:px-8">
                            <span>
                                © {new Date().getFullYear()}{' '}
                                {storeSettings.storeName}. Dibuat dengan cinta &
                                bahan artisan pilihan.
                            </span>
                            <Link
                                href={auth?.user ? dashboard() : login()}
                                className="transition-colors hover:text-cream"
                            >
                                {auth?.user
                                    ? 'Buka Panel Admin'
                                    : 'Login Admin'}
                            </Link>
                        </div>
                    </div>
                </footer>

                {/* Mobile App-Style Bottom Navigation Bar */}
                <nav
                    aria-label="Navigasi mobile"
                    className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#e8ddd0] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(44,30,26,0.08)] backdrop-blur-md md:hidden"
                >
                    <div className="mx-auto grid max-w-md grid-cols-5 items-center px-1 py-2">
                        <a
                            href="#beranda"
                            className="flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-espresso-soft transition-colors hover:text-caramel-dark active:scale-95"
                        >
                            <Home className="h-5 w-5" />
                            <span className="text-[10px] font-semibold">
                                Beranda
                            </span>
                        </a>

                        <a
                            href="#katalog"
                            className="flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-espresso-soft transition-colors hover:text-caramel-dark active:scale-95"
                        >
                            <CakeSlice className="h-5 w-5" />
                            <span className="text-[10px] font-semibold">
                                Katalog
                            </span>
                        </a>

                        <button
                            type="button"
                            onClick={() => setCartOpen(true)}
                            className="relative flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl py-1 text-espresso transition-colors hover:text-caramel-dark active:scale-95"
                        >
                            <div className="relative -mt-4 flex h-9 w-9 items-center justify-center rounded-full bg-espresso text-cream shadow-md shadow-espresso/25 ring-4 ring-white">
                                <ShoppingBag className="h-4 w-4" />
                                {cart.totalItems > 0 && (
                                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-caramel px-1 text-[10px] font-bold text-white shadow-xs">
                                        {cart.totalItems}
                                    </span>
                                )}
                            </div>
                            <span className="text-[10px] font-bold text-espresso">
                                Keranjang
                            </span>
                        </button>

                        <a
                            href="#cara-pesan"
                            className="flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-espresso-soft transition-colors hover:text-caramel-dark active:scale-95"
                        >
                            <Sparkles className="h-5 w-5" />
                            <span className="text-[10px] font-semibold">
                                Cara Pesan
                            </span>
                        </a>

                        <a
                            href={`https://wa.me/${storeSettings.whatsappNumber}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-emerald-700 transition-colors hover:text-emerald-800 active:scale-95"
                        >
                            <MessageCircle className="h-5 w-5" />
                            <span className="text-[10px] font-semibold">
                                WhatsApp
                            </span>
                        </a>
                    </div>
                </nav>

                {/* Floating Back-to-Top Button */}
                <button
                    type="button"
                    onClick={() =>
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                    }
                    aria-label="Kembali ke atas"
                    title="Kembali ke atas"
                    className={`fixed right-4 bottom-20 z-30 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-espresso text-cream shadow-lg shadow-espresso/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-caramel-dark active:scale-95 md:right-5 md:bottom-6 ${
                        showBackToTop
                            ? 'translate-y-0 opacity-100'
                            : 'pointer-events-none translate-y-4 opacity-0'
                    }`}
                >
                    <ArrowUp className="h-5 w-5" />
                </button>

                {/* Modals & Drawers */}
                <CakeDetailModal
                    product={selectedProduct}
                    storeName={storeSettings.storeName}
                    viewsCount={
                        selectedProduct
                            ? (viewCounts[selectedProduct.id] ??
                              selectedProduct.viewsCount ??
                              0)
                            : 0
                    }
                    open={detailOpen}
                    onOpenChange={setDetailOpen}
                    onAddToCart={handleAddToCart}
                />

                <CartDrawer
                    open={cartOpen}
                    onOpenChange={setCartOpen}
                    items={cart.items}
                    subtotal={cart.subtotal}
                    storeSettings={storeSettings}
                    onUpdateQuantity={cart.updateQuantity}
                    onRemoveItem={cart.removeItem}
                    onClearCart={() => {
                        cart.clearCart();
                        toast.info('Keranjang belanja dikosongkan.');
                    }}
                    onProceedToCheckout={handleProceedToCheckout}
                />

                <CheckoutModal
                    open={checkoutOpen}
                    onOpenChange={setCheckoutOpen}
                    items={cart.items}
                    subtotal={cart.subtotal}
                    storeSettings={storeSettings}
                    onOrderFinished={handleOrderFinished}
                />
            </div>
        </>
    );
}
