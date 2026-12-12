import {
    Eye,
    Images,
    Minus,
    Plus,
    Share2,
    ShoppingBag,
    Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { ShimmerImage } from '@/components/bakery/shimmer-image';
import {
    formatRupiah,
    formatViewCount,
    getCakeShareText,
    getCakeShareUrl,
    type CakeProduct,
} from '@/data/cakes';

interface CakeCardProps {
    product: CakeProduct;
    storeName: string;
    viewsCount: number;
    quantityInCart: number;
    onAddToCart: (product: CakeProduct) => void;
    onUpdateQuantity: (productId: string, quantity: number) => void;
    onSelectDetail: (product: CakeProduct) => void;
}

const BADGE_STYLES: Record<NonNullable<CakeProduct['badge']>, string> = {
    'Best Seller': 'bg-espresso text-cream',
    Signature: 'bg-caramel text-white',
    Baru: 'bg-emerald-900/90 text-emerald-50',
    Favorit: 'bg-white/95 text-espresso',
};

export function CakeCard({
    product,
    storeName,
    viewsCount,
    quantityInCart,
    onAddToCart,
    onUpdateQuantity,
    onSelectDetail,
}: CakeCardProps) {
    const galleryCount = product.images?.length ?? 1;

    const handleQuickShare = async () => {
        const shareUrl = getCakeShareUrl(product);
        const shareText = getCakeShareText(product, storeName);

        if (typeof navigator !== 'undefined' && navigator.share) {
            try {
                await navigator.share({
                    title: `${product.name} — ${storeName}`,
                    text: shareText,
                    url: shareUrl,
                });
                return;
            } catch {
                return;
            }
        }

        try {
            await navigator.clipboard.writeText(shareUrl);
            toast.success(`Link "${product.name}" disalin! Siap dibagikan.`);
        } catch {
            onSelectDetail(product);
        }
    };

    return (
        <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#e9dfd3] bg-white shadow-[0_8px_30px_rgb(44,30,26,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(44,30,26,0.09)] sm:rounded-3xl">
            {/* Image Container */}
            <div className="relative aspect-square overflow-hidden bg-cream-dark">
                <button
                    type="button"
                    onClick={() => onSelectDetail(product)}
                    className="block h-full w-full cursor-pointer text-left focus:outline-none"
                    aria-label={`Lihat detail ${product.name}`}
                >
                    <ShimmerImage
                        src={product.image}
                        alt={product.name}
                        className="transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                </button>

                {/* Top Badges */}
                <div className="pointer-events-none absolute top-2 right-2 left-2 flex items-start justify-between gap-1.5 sm:top-3.5 sm:right-3.5 sm:left-3.5 sm:gap-2">
                    {product.badge ? (
                        <span
                            className={`rounded-full px-2 py-0.5 text-[9px] font-semibold tracking-wider uppercase shadow-sm backdrop-blur-sm sm:px-3 sm:py-1 sm:text-[11px] ${BADGE_STYLES[product.badge]}`}
                        >
                            {product.badge}
                        </span>
                    ) : (
                        <span />
                    )}

                    <span className="inline-flex items-center gap-0.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-espresso shadow-sm backdrop-blur-sm sm:gap-1 sm:px-2.5 sm:py-1 sm:text-xs">
                        <Star className="h-3 w-3 fill-caramel text-caramel sm:h-3.5 sm:w-3.5" />
                        {product.rating.toFixed(1)}
                    </span>
                </div>

                {/* Multi-Photo Indicator */}
                {galleryCount > 1 && (
                    <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-espresso/80 px-2 py-0.5 text-[10px] font-semibold text-cream shadow-sm backdrop-blur-sm sm:bottom-3.5 sm:left-3.5 sm:px-2.5 sm:py-1 sm:text-[11px]">
                        <Images className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                        {galleryCount} Foto
                    </span>
                )}

                {/* Quick Actions on Hover (Desktop) */}
                <div className="absolute right-3.5 bottom-3.5 hidden items-center gap-1.5 opacity-0 transition-all duration-200 group-hover:opacity-100 focus-within:opacity-100 sm:flex">
                    <button
                        type="button"
                        onClick={handleQuickShare}
                        title="Bagikan kue"
                        aria-label={`Bagikan ${product.name}`}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-espresso shadow-md backdrop-blur-sm transition-colors hover:bg-caramel hover:text-white"
                    >
                        <Share2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => onSelectDetail(product)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-xs font-medium text-espresso shadow-md backdrop-blur-sm transition-colors hover:bg-espresso hover:text-cream"
                    >
                        <Eye className="h-3.5 w-3.5" />
                        Detail
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="flex flex-1 flex-col p-3 sm:p-5">
                <div className="mb-1 flex items-center justify-between gap-1.5 sm:mb-1.5 sm:gap-2">
                    <span className="truncate text-[10px] font-semibold tracking-[0.12em] text-caramel uppercase sm:text-[11px] sm:tracking-[0.14em]">
                        {product.category}
                    </span>
                    <span
                        className="inline-flex shrink-0 items-center gap-0.5 text-[10px] text-stone-warm sm:gap-1 sm:text-xs"
                        title={`Dilihat ${viewsCount} kali`}
                    >
                        <Eye className="h-3 w-3 text-caramel/80 sm:h-3.5 sm:w-3.5" />
                        {formatViewCount(viewsCount)}
                    </span>
                </div>

                <button
                    type="button"
                    onClick={() => onSelectDetail(product)}
                    className="cursor-pointer text-left focus:outline-none"
                >
                    <h3 className="line-clamp-2 font-serif text-base leading-snug font-semibold text-espresso transition-colors group-hover:text-caramel-dark sm:text-xl">
                        {product.name}
                    </h3>
                </button>

                <p className="mt-1 hidden line-clamp-2 text-sm leading-relaxed text-stone-warm sm:mt-1.5 sm:block">
                    {product.description}
                </p>

                <div className="mt-1 truncate text-[11px] text-stone-warm/80 sm:mt-2 sm:text-xs">
                    {product.size}
                    <span className="hidden sm:inline">
                        {' '}
                        • {product.servings}
                    </span>
                </div>

                {/* Price & Action */}
                <div className="mt-auto flex flex-col gap-2 border-t border-[#f1e8dd] pt-3 sm:flex-row sm:items-end sm:justify-between sm:gap-3 sm:pt-4">
                    <div className="flex flex-col">
                        {product.originalPrice && (
                            <span className="text-[10px] text-stone-warm/70 line-through sm:text-xs">
                                {formatRupiah(product.originalPrice)}
                            </span>
                        )}
                        <span className="text-sm font-bold tracking-tight text-espresso sm:text-lg">
                            {formatRupiah(product.price)}
                        </span>
                    </div>

                    {quantityInCart > 0 ? (
                        <div className="inline-flex w-full items-center justify-between gap-1 rounded-full border border-espresso/15 bg-cream p-0.5 sm:w-auto sm:p-1">
                            <button
                                type="button"
                                onClick={() =>
                                    onUpdateQuantity(
                                        product.id,
                                        quantityInCart - 1,
                                    )
                                }
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white text-espresso shadow-xs transition-colors hover:bg-espresso hover:text-cream sm:h-8 sm:w-8"
                                aria-label={`Kurangi jumlah ${product.name}`}
                            >
                                <Minus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                            </button>
                            <span className="min-w-6 text-center text-xs font-semibold text-espresso sm:min-w-7 sm:text-sm">
                                {quantityInCart}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    onUpdateQuantity(
                                        product.id,
                                        quantityInCart + 1,
                                    )
                                }
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-espresso text-cream shadow-xs transition-colors hover:bg-caramel-dark sm:h-8 sm:w-8"
                                aria-label={`Tambah jumlah ${product.name}`}
                            >
                                <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => onAddToCart(product)}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-espresso px-3 py-2 text-[11px] font-semibold text-cream shadow-sm transition-all duration-200 hover:bg-caramel-dark active:scale-95 sm:w-auto sm:gap-2 sm:px-4 sm:py-2.5 sm:text-xs"
                        >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            <span>Tambah</span>
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
}
