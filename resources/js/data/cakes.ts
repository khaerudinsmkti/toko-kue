export type CakeBadge = 'Best Seller' | 'Signature' | 'Baru' | 'Favorit';

export interface CakeProduct {
    id: string;
    slug?: string;
    name: string;
    categoryId?: number;
    category: string;
    price: number;
    originalPrice?: number | null;
    size: string;
    servings: string;
    description: string;
    ingredients: string[];
    image: string;
    images?: string[];
    badge?: CakeBadge | null;
    rating: number;
    viewsCount?: number;
    isActive?: boolean;
    sortOrder?: number;
}

export interface CategoryItem {
    id: number;
    name: string;
    slug: string;
    sortOrder: number;
    isActive: boolean;
    cakesCount: number;
}

export type BankAccount = {
    id: string;
    bankName: string;
    bankCode: string;
    accountNumber: string;
    accountHolder: string;
};

export interface StoreSettings {
    storeName: string;
    storeLogo?: string | null;
    tagline: string;
    whatsappNumber: string;
    whatsappDisplay: string;
    instagram: string;
    address: string;
    openingHours: string;
    freeDeliveryThreshold: number;
    deliveryFee: number;
    showAnnouncement: boolean;
    announcementBar: string;
    heroBadge: string;
    heroTitle: string;
    heroTitleHighlight: string;
    heroDescription: string;
    heroImage: string;
    heroImages?: string[];
    heroFeaturedLabel: string;
    heroFeaturedTitle: string;
    heroFeaturedRating: number;
    bankAccounts: BankAccount[];
}

export interface CartItem {
    product: CakeProduct;
    quantity: number;
}

export interface CheckoutFormData {
    customerName: string;
    customerPhone: string;
    deliveryMethod: 'delivery' | 'pickup';
    deliveryDate: string;
    address: string;
    cakeNote: string;
    selectedBankId: string;
}

export type OrderPaymentStatus = 'unpaid' | 'paid' | 'cancelled';

export interface OrderItemRecord {
    id: number;
    cakeId: number | null;
    cakeName: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
}

export interface OrderRecord {
    id: number;
    orderCode: string;
    customerName: string;
    customerPhone: string;
    deliveryMethod: 'delivery' | 'pickup';
    deliveryDate: string;
    address: string;
    cakeNote: string;
    bankName: string;
    bankAccountNumber: string;
    bankAccountHolder: string;
    subtotal: number;
    deliveryFee: number;
    grandTotal: number;
    paymentStatus: OrderPaymentStatus;
    paidAt: string | null;
    createdAt: string | null;
    createdAtFormatted: string;
    items: OrderItemRecord[];
}

export interface SalesChartPoint {
    date: string;
    label: string;
    paidRevenue: number;
    unpaidRevenue: number;
    ordersCount: number;
}

export const DEFAULT_BANK_ACCOUNTS: BankAccount[] = [
    {
        id: 'bca',
        bankName: 'Bank BCA',
        bankCode: 'BCA',
        accountNumber: '8840 1928 4510',
        accountHolder: 'PT Maison Creme Patisserie',
    },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
    storeName: 'Maison Crème',
    storeLogo: null,
    tagline: 'Artisan Patisserie & Cake Boutique',
    whatsappNumber: '6281234567890',
    whatsappDisplay: '+62 812-3456-7890',
    instagram: '@maisoncreme.id',
    address: 'Jl. Senopati No. 48, Kebayoran Baru, Jakarta Selatan',
    openingHours: 'Setiap Hari, 09.00 – 20.00 WIB',
    freeDeliveryThreshold: 500000,
    deliveryFee: 25000,
    showAnnouncement: false,
    announcementBar: '',
    heroBadge: 'Dipanggang Fresh Setiap Hari • Jakarta',
    heroTitle: 'Kelembutan Kue Artisan untuk Setiap',
    heroTitleHighlight: 'Momen Istimewa',
    heroDescription:
        'Dirancang oleh pastry chef dengan mentega Prancis, cokelat Belgia pilihan, dan buah segar musiman. Pesan mudah, transfer langsung, dan konfirmasi instan via WhatsApp.',
    heroImage: '/images/cakes/hero-cake.jpg',
    heroImages: [
        '/images/cakes/hero-cake.jpg',
        '/images/cakes/chocolate-ganache.jpg',
        '/images/cakes/strawberry-shortcake.jpg',
    ],
    heroFeaturedLabel: "Chef's Signature",
    heroFeaturedTitle: 'Atelier Two-Tier Berry Celebration',
    heroFeaturedRating: 5.0,
    bankAccounts: DEFAULT_BANK_ACCOUNTS,
};

export function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

export function formatViewCount(count: number): string {
    if (count >= 1_000_000) {
        return `${(count / 1_000_000).toFixed(1).replace('.', ',')} jt`;
    }
    if (count >= 1_000) {
        return `${(count / 1_000).toFixed(1).replace('.', ',')} rb`;
    }
    return String(count);
}

export function getCakeShareUrl(product: CakeProduct): string {
    if (typeof window === 'undefined') {
        return '';
    }
    const identifier = product.slug || product.id;
    return `${window.location.origin}/?cake=${encodeURIComponent(identifier)}`;
}

export function getCakeShareText(
    product: CakeProduct,
    storeName: string,
): string {
    return `Lihat ${product.name} (${formatRupiah(product.price)}) dari ${storeName}! ${product.description}`;
}

export function generateOrderCode(): string {
    const now = new Date();
    const datePart = `${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    return `MC-${datePart}-${randomPart}`;
}

export function buildWhatsAppConfirmationUrl(params: {
    storeName: string;
    whatsappNumber: string;
    orderCode: string;
    items: CartItem[];
    subtotal: number;
    deliveryFee: number;
    grandTotal: number;
    form: CheckoutFormData;
    bank: BankAccount;
}): string {
    const {
        storeName,
        whatsappNumber,
        orderCode,
        items,
        subtotal,
        deliveryFee,
        grandTotal,
        form,
        bank,
    } = params;

    const itemLines = items
        .map(
            (item, index) =>
                `${index + 1}. ${item.product.name} (${item.quantity}x) — ${formatRupiah(item.product.price * item.quantity)}`,
        )
        .join('\n');

    const deliveryLabel =
        form.deliveryMethod === 'delivery'
            ? `Pengiriman Kurir (${form.address || '-'})`
            : 'Ambil Sendiri di Toko (Self Pick-up)';

    const lines = [
        `Halo *${storeName}*, saya ingin konfirmasi pembayaran pesanan kue saya:`,
        '',
        `*Kode Pesanan:* ${orderCode}`,
        `*Nama Pemesan:* ${form.customerName}`,
        `*No. WhatsApp:* ${form.customerPhone}`,
        `*Tanggal Kirim/Ambil:* ${form.deliveryDate}`,
        `*Metode:* ${deliveryLabel}`,
        form.cakeNote.trim()
            ? `*Catatan / Ucapan Kue:* ${form.cakeNote.trim()}`
            : null,
        '',
        '*Rincian Pesanan:*',
        itemLines,
        '',
        `Subtotal: ${formatRupiah(subtotal)}`,
        `Ongkos Kirim: ${deliveryFee === 0 ? 'Gratis' : formatRupiah(deliveryFee)}`,
        `*Total Pembayaran: ${formatRupiah(grandTotal)}*`,
        '',
        `*Transfer ke:* ${bank.bankName} — ${bank.accountNumber} (a.n. ${bank.accountHolder})`,
        '',
        'Berikut saya lampirkan bukti transfernya. Terima kasih!',
    ].filter((line): line is string => line !== null);

    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}
