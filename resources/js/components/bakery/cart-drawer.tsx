import {
    ArrowRight,
    Minus,
    Plus,
    ShoppingBag,
    Trash2,
    Truck,
} from 'lucide-react';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { formatRupiah, type CartItem, type StoreSettings } from '@/data/cakes';

interface CartDrawerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    items: CartItem[];
    subtotal: number;
    storeSettings: StoreSettings;
    onUpdateQuantity: (productId: string, quantity: number) => void;
    onRemoveItem: (productId: string) => void;
    onClearCart: () => void;
    onProceedToCheckout: () => void;
}

export function CartDrawer({
    open,
    onOpenChange,
    items,
    subtotal,
    storeSettings,
    onUpdateQuantity,
    onRemoveItem,
    onClearCart,
    onProceedToCheckout,
}: CartDrawerProps) {
    const threshold = storeSettings.freeDeliveryThreshold;
    const remainingForFreeDelivery = Math.max(0, threshold - subtotal);
    const freeDeliveryProgress =
        threshold > 0 ? Math.min(100, (subtotal / threshold) * 100) : 100;

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="right"
                className="flex w-full flex-col border-l border-[#e8ddd0] bg-cream p-0 text-espresso sm:max-w-md"
            >
                <SheetHeader className="border-b border-[#e8ddd0] bg-white/80 px-6 py-5 backdrop-blur-sm">
                    <div className="flex items-center justify-between pr-6">
                        <SheetTitle className="flex items-center gap-2.5 font-serif text-2xl font-semibold text-espresso">
                            <ShoppingBag className="h-5 w-5 text-caramel" />
                            Keranjang Belanja
                        </SheetTitle>
                        {items.length > 0 && (
                            <button
                                type="button"
                                onClick={onClearCart}
                                className="cursor-pointer text-xs font-medium text-stone-warm underline-offset-4 transition-colors hover:text-red-700 hover:underline"
                            >
                                Kosongkan
                            </button>
                        )}
                    </div>
                    <SheetDescription className="text-left text-xs text-stone-warm">
                        {items.length === 0
                            ? 'Pilih kue favorit Anda untuk mulai memesan.'
                            : `${items.reduce((acc, i) => acc + i.quantity, 0)} item siap diproses ke checkout.`}
                    </SheetDescription>
                </SheetHeader>

                {items.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-blush text-caramel">
                            <ShoppingBag className="h-9 w-9" />
                        </div>
                        <h3 className="font-serif text-2xl font-semibold text-espresso">
                            Keranjang Masih Kosong
                        </h3>
                        <p className="mt-2 max-w-xs text-sm text-stone-warm">
                            Jelajahi koleksi kue artisan kami yang dipanggang
                            segar setiap hari dengan bahan premium pilihan.
                        </p>
                        <button
                            type="button"
                            onClick={() => onOpenChange(false)}
                            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-cream transition-colors hover:bg-caramel-dark"
                        >
                            Jelajahi Katalog Kue
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Free Delivery Banner */}
                        {threshold > 0 && (
                            <div className="border-b border-[#e8ddd0] bg-blush/60 px-6 py-3">
                                <div className="flex items-center gap-2 text-xs font-medium text-espresso">
                                    <Truck className="h-4 w-4 shrink-0 text-caramel-dark" />
                                    {remainingForFreeDelivery > 0 ? (
                                        <span>
                                            Tambah{' '}
                                            <strong className="font-semibold">
                                                {formatRupiah(
                                                    remainingForFreeDelivery,
                                                )}
                                            </strong>{' '}
                                            lagi untuk gratis ongkir!
                                        </span>
                                    ) : (
                                        <span className="font-semibold text-emerald-800">
                                            Selamat! Anda mendapatkan gratis
                                            ongkir.
                                        </span>
                                    )}
                                </div>
                                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                                    <div
                                        className="h-full rounded-full bg-caramel transition-all duration-500"
                                        style={{
                                            width: `${freeDeliveryProgress}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Cart Items List */}
                        <div className="flex-1 overflow-y-auto px-6 py-4">
                            <ul className="flex flex-col gap-4">
                                {items.map(({ product, quantity }) => (
                                    <li
                                        key={product.id}
                                        className="flex gap-3.5 rounded-2xl border border-[#ece2d6] bg-white p-3.5 shadow-xs"
                                    >
                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            className="h-20 w-20 shrink-0 rounded-xl object-cover"
                                        />
                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <span className="text-[10px] font-semibold tracking-wider text-caramel uppercase">
                                                        {product.category}
                                                    </span>
                                                    <h4 className="truncate font-serif text-base font-semibold text-espresso">
                                                        {product.name}
                                                    </h4>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onRemoveItem(product.id)
                                                    }
                                                    className="cursor-pointer rounded-full p-1 text-stone-warm/70 transition-colors hover:bg-red-50 hover:text-red-600"
                                                    aria-label={`Hapus ${product.name}`}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>

                                            <span className="text-xs text-stone-warm">
                                                {formatRupiah(product.price)} /
                                                item
                                            </span>

                                            <div className="mt-auto flex items-center justify-between pt-2">
                                                <div className="inline-flex items-center gap-1 rounded-full border border-[#e5dacd] bg-cream p-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onUpdateQuantity(
                                                                product.id,
                                                                quantity - 1,
                                                            )
                                                        }
                                                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white text-espresso transition-colors hover:bg-espresso hover:text-cream"
                                                        aria-label={`Kurangi ${product.name}`}
                                                    >
                                                        <Minus className="h-3 w-3" />
                                                    </button>
                                                    <span className="min-w-6 text-center text-xs font-semibold text-espresso">
                                                        {quantity}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onUpdateQuantity(
                                                                product.id,
                                                                quantity + 1,
                                                            )
                                                        }
                                                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-espresso text-cream transition-colors hover:bg-caramel-dark"
                                                        aria-label={`Tambah ${product.name}`}
                                                    >
                                                        <Plus className="h-3 w-3" />
                                                    </button>
                                                </div>

                                                <span className="text-sm font-bold text-espresso">
                                                    {formatRupiah(
                                                        product.price *
                                                            quantity,
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Footer Checkout CTA */}
                        <div className="border-t border-[#e8ddd0] bg-white px-6 py-5">
                            <div className="mb-4 flex flex-col gap-1.5 text-sm">
                                <div className="flex items-center justify-between text-stone-warm">
                                    <span>Subtotal</span>
                                    <span className="font-medium text-espresso">
                                        {formatRupiah(subtotal)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-xs text-stone-warm">
                                    <span>Estimasi Ongkir</span>
                                    <span>
                                        {remainingForFreeDelivery === 0 ||
                                        storeSettings.deliveryFee === 0
                                            ? 'Gratis'
                                            : formatRupiah(
                                                  storeSettings.deliveryFee,
                                              )}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={onProceedToCheckout}
                                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3.5 text-sm font-semibold text-cream shadow-md transition-all hover:bg-caramel-dark active:scale-[0.99]"
                            >
                                <span>Lanjut ke Checkout</span>
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        </div>
                    </>
                )}
            </SheetContent>
        </Sheet>
    );
}
