import {
    ChevronLeft,
    ChevronRight,
    Eye,
    Minus,
    Plus,
    ShoppingBag,
    Sparkles,
    Star,
    Users,
    X,
    ZoomIn,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ShareCakeBar } from '@/components/bakery/share-cake-bar';
import { ShimmerImage } from '@/components/bakery/shimmer-image';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatRupiah, formatViewCount, type CakeProduct } from '@/data/cakes';

interface CakeDetailModalProps {
    product: CakeProduct | null;
    storeName: string;
    viewsCount: number;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onAddToCart: (product: CakeProduct, quantity: number) => void;
}

export function CakeDetailModal({
    product,
    storeName,
    viewsCount,
    open,
    onOpenChange,
    onAddToCart,
}: CakeDetailModalProps) {
    const [quantity, setQuantity] = useState(1);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [isZooming, setIsZooming] = useState(false);
    const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
    const [lightboxOpen, setLightboxOpen] = useState(false);

    const gallery = useMemo(() => {
        if (!product) {
            return [];
        }
        if (product.images && product.images.length > 0) {
            return product.images;
        }
        return [product.image];
    }, [product]);

    useEffect(() => {
        if (open) {
            setQuantity(1);
            setActiveImageIndex(0);
            setIsZooming(false);
            setLightboxOpen(false);
        }
    }, [open, product?.id]);

    useEffect(() => {
        if (!lightboxOpen || gallery.length <= 1) {
            return;
        }
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') {
                setActiveImageIndex((idx) =>
                    idx === 0 ? gallery.length - 1 : idx - 1,
                );
            } else if (e.key === 'ArrowRight') {
                setActiveImageIndex((idx) =>
                    idx === gallery.length - 1 ? 0 : idx + 1,
                );
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [lightboxOpen, gallery.length]);

    const handleImageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.min(
            100,
            Math.max(0, ((e.clientX - rect.left) / rect.width) * 100),
        );
        const y = Math.min(
            100,
            Math.max(0, ((e.clientY - rect.top) / rect.height) * 100),
        );
        setZoomOrigin({ x, y });
    };

    if (!product) {
        return null;
    }

    const activeSrc = gallery[activeImageIndex] ?? product.image;

    const handlePrev = () => {
        setActiveImageIndex((idx) =>
            idx === 0 ? gallery.length - 1 : idx - 1,
        );
    };

    const handleNext = () => {
        setActiveImageIndex((idx) =>
            idx === gallery.length - 1 ? 0 : idx + 1,
        );
    };

    const handleAdd = () => {
        onAddToCart(product, quantity);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto border-[#e9dfd3] bg-cream p-0 text-espresso shadow-2xl sm:max-w-4xl sm:rounded-3xl lg:max-w-5xl">
                <div className="grid grid-cols-1 md:grid-cols-12">
                    {/* Left Gallery Column */}
                    <div className="flex flex-col bg-cream-dark/50 md:col-span-6">
                        <div
                            role="button"
                            tabIndex={0}
                            onClick={() => setLightboxOpen(true)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setLightboxOpen(true);
                                }
                            }}
                            onMouseEnter={() => setIsZooming(true)}
                            onMouseMove={handleImageMouseMove}
                            onMouseLeave={() => setIsZooming(false)}
                            aria-label="Buka gambar layar penuh"
                            className="relative aspect-square w-full cursor-zoom-in overflow-hidden bg-cream-dark md:min-h-[460px] md:flex-1"
                        >
                            <ShimmerImage
                                src={activeSrc}
                                alt={`${product.name} - Foto ${activeImageIndex + 1}`}
                                loading="eager"
                                className="transition-transform duration-200 ease-out will-change-transform"
                                imgStyle={{
                                    transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                                    transform: isZooming
                                        ? 'scale(1.85)'
                                        : 'scale(1)',
                                }}
                            />

                            {product.badge && (
                                <span
                                    className={`pointer-events-none absolute top-4 left-4 rounded-full bg-espresso/90 px-3 py-1 text-[11px] font-semibold tracking-wider text-cream uppercase shadow-sm backdrop-blur-sm transition-opacity duration-200 ${
                                        isZooming ? 'opacity-0' : 'opacity-100'
                                    }`}
                                >
                                    {product.badge}
                                </span>
                            )}

                            {/* Subtle Hover Zoom Hint */}
                            <span
                                className={`pointer-events-none absolute bottom-3 left-3 hidden items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-espresso shadow-xs backdrop-blur-sm transition-opacity duration-200 md:inline-flex ${
                                    isZooming ? 'opacity-0' : 'opacity-100'
                                }`}
                            >
                                <ZoomIn className="h-3.5 w-3.5 text-caramel" />
                                Zoom • Klik layar penuh
                            </span>

                            {gallery.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handlePrev();
                                        }}
                                        onMouseEnter={() => setIsZooming(false)}
                                        className="absolute top-1/2 left-3 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-espresso shadow-md backdrop-blur-sm transition-colors hover:bg-espresso hover:text-cream"
                                        aria-label="Foto sebelumnya"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleNext();
                                        }}
                                        onMouseEnter={() => setIsZooming(false)}
                                        className="absolute top-1/2 right-3 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-espresso shadow-md backdrop-blur-sm transition-colors hover:bg-espresso hover:text-cream"
                                        aria-label="Foto berikutnya"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>

                                    <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-espresso/80 px-2.5 py-0.5 text-[11px] font-semibold text-cream backdrop-blur-sm">
                                        {activeImageIndex + 1} /{' '}
                                        {gallery.length}
                                    </span>
                                </>
                            )}
                        </div>

                        {/* Thumbnail Strip */}
                        {gallery.length > 1 && (
                            <div className="flex gap-2 overflow-x-auto border-t border-[#e8ddd0] bg-white/75 p-3">
                                {gallery.map((src, index) => (
                                    <button
                                        key={`${src}-${index}`}
                                        type="button"
                                        onClick={() =>
                                            setActiveImageIndex(index)
                                        }
                                        className={`relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all ${
                                            index === activeImageIndex
                                                ? 'border-espresso shadow-xs'
                                                : 'border-transparent opacity-65 hover:opacity-100'
                                        }`}
                                        aria-label={`Pilih foto ${index + 1}`}
                                    >
                                        <ShimmerImage
                                            src={src}
                                            alt={`${product.name} thumbnail ${index + 1}`}
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Right Product Info Column */}
                    <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6">
                        <div>
                            <DialogHeader className="pr-8 text-left">
                                <div className="mb-1.5 flex flex-wrap items-center gap-2.5">
                                    <span className="text-xs font-semibold tracking-[0.16em] text-caramel uppercase">
                                        {product.category}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-espresso shadow-xs">
                                        <Star className="h-3.5 w-3.5 fill-caramel text-caramel" />
                                        {product.rating.toFixed(1)}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-stone-warm shadow-xs">
                                        <Eye className="h-3.5 w-3.5 text-caramel" />
                                        {formatViewCount(viewsCount)} dilihat
                                    </span>
                                </div>
                                <DialogTitle className="font-serif text-2xl leading-snug font-semibold text-espresso sm:text-3xl">
                                    {product.name}
                                </DialogTitle>
                                <DialogDescription className="pt-2 text-sm leading-relaxed text-stone-warm">
                                    {product.description}
                                </DialogDescription>
                            </DialogHeader>

                            {/* Specs */}
                            <div className="mt-5 grid grid-cols-2 gap-3">
                                <div className="rounded-2xl border border-[#e9dfd3] bg-white px-4 py-3">
                                    <span className="block text-[11px] font-medium text-stone-warm">
                                        Ukuran
                                    </span>
                                    <span className="mt-0.5 block text-sm font-semibold text-espresso">
                                        {product.size}
                                    </span>
                                </div>
                                <div className="rounded-2xl border border-[#e9dfd3] bg-white px-4 py-3">
                                    <span className="flex items-center gap-1 text-[11px] font-medium text-stone-warm">
                                        <Users className="h-3 w-3 text-caramel" />
                                        Porsi
                                    </span>
                                    <span className="mt-0.5 block text-sm font-semibold text-espresso">
                                        {product.servings}
                                    </span>
                                </div>
                            </div>

                            {/* Ingredients */}
                            {product.ingredients.length > 0 && (
                                <div className="mt-4">
                                    <span className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-espresso">
                                        <Sparkles className="h-3.5 w-3.5 text-caramel" />
                                        Bahan Utama
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                        {product.ingredients.map((item) => (
                                            <span
                                                key={item}
                                                className="rounded-full bg-blush px-3 py-1 text-xs font-medium text-espresso-soft"
                                            >
                                                {item}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Share to Social Media & WhatsApp */}
                            <div className="mt-5 rounded-2xl border border-[#eee4d8] bg-white/75 p-3.5">
                                <ShareCakeBar
                                    product={product}
                                    storeName={storeName}
                                />
                            </div>
                        </div>

                        {/* Price & Add to Cart */}
                        <div className="mt-5 flex flex-col gap-4 border-t border-[#e9dfd3] pt-5">
                            <div className="flex items-baseline justify-between gap-4">
                                <span className="text-xs font-medium text-stone-warm">
                                    Total Harga
                                </span>
                                <div className="text-right">
                                    {product.originalPrice && (
                                        <span className="mr-2 text-xs text-stone-warm/70 line-through">
                                            {formatRupiah(
                                                product.originalPrice *
                                                    quantity,
                                            )}
                                        </span>
                                    )}
                                    <span className="text-2xl font-bold tracking-tight text-espresso">
                                        {formatRupiah(product.price * quantity)}
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <div className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#dfd3c4] bg-white p-1">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setQuantity((q) =>
                                                Math.max(1, q - 1),
                                            )
                                        }
                                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-espresso transition-colors hover:bg-cream"
                                        aria-label="Kurangi jumlah"
                                    >
                                        <Minus className="h-4 w-4" />
                                    </button>
                                    <span className="min-w-8 text-center text-sm font-semibold text-espresso">
                                        {quantity}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setQuantity((q) => q + 1)
                                        }
                                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-espresso transition-colors hover:bg-cream"
                                        aria-label="Tambah jumlah"
                                    >
                                        <Plus className="h-4 w-4" />
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleAdd}
                                    className="inline-flex min-w-[180px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-semibold whitespace-nowrap text-cream shadow-md shadow-espresso/15 transition-all hover:bg-caramel-dark active:scale-[0.99]"
                                >
                                    <ShoppingBag className="h-4 w-4 shrink-0" />
                                    <span>Tambah ke Keranjang</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                {/* Fullscreen Lightbox Slider Popup */}
                <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
                    <DialogContent className="flex h-dvh w-screen max-w-none flex-col justify-between gap-0 rounded-none border-0 bg-black/95 p-0 text-white shadow-none sm:max-w-none [&>button:last-child]:hidden">
                        <DialogHeader className="sr-only">
                            <DialogTitle>{product.name}</DialogTitle>
                            <DialogDescription>
                                Galeri foto layar penuh {product.name}
                            </DialogDescription>
                        </DialogHeader>

                        {/* Top Bar */}
                        <div className="flex items-center justify-between px-5 py-4 sm:px-8">
                            <div className="min-w-0">
                                <h3 className="truncate font-serif text-lg font-semibold text-white sm:text-xl">
                                    {product.name}
                                </h3>
                                <span className="text-xs text-white/65">
                                    Foto {activeImageIndex + 1} dari{' '}
                                    {gallery.length}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setLightboxOpen(false)}
                                aria-label="Tutup layar penuh"
                                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Center Fullscreen Image Stage */}
                        <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 sm:px-16">
                            <img
                                src={activeSrc}
                                alt={`${product.name} - Layar Penuh ${activeImageIndex + 1}`}
                                className="max-h-[76vh] max-w-full rounded-xl object-contain shadow-2xl select-none"
                            />

                            {gallery.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={handlePrev}
                                        aria-label="Foto sebelumnya"
                                        className="absolute top-1/2 left-3 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/30 sm:left-6"
                                    >
                                        <ChevronLeft className="h-6 w-6" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleNext}
                                        aria-label="Foto berikutnya"
                                        className="absolute top-1/2 right-3 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/30 sm:right-6"
                                    >
                                        <ChevronRight className="h-6 w-6" />
                                    </button>
                                </>
                            )}
                        </div>

                        {/* Bottom Thumbnail Strip */}
                        <div className="flex items-center justify-center gap-2.5 overflow-x-auto px-4 py-4">
                            {gallery.length > 1 &&
                                gallery.map((src, index) => (
                                    <button
                                        key={`lightbox-${src}-${index}`}
                                        type="button"
                                        onClick={() =>
                                            setActiveImageIndex(index)
                                        }
                                        className={`h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all sm:h-16 sm:w-16 ${
                                            index === activeImageIndex
                                                ? 'scale-105 border-caramel opacity-100'
                                                : 'border-white/15 opacity-55 hover:opacity-100'
                                        }`}
                                        aria-label={`Tampilkan foto ${index + 1}`}
                                    >
                                        <img
                                            src={src}
                                            alt={`Thumbnail ${index + 1}`}
                                            className="h-full w-full object-cover"
                                        />
                                    </button>
                                ))}
                        </div>
                    </DialogContent>
                </Dialog>
            </DialogContent>
        </Dialog>
    );
}
