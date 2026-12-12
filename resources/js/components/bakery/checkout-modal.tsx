import {
    Building2,
    Check,
    CheckCircle2,
    Copy,
    Landmark,
    Loader2,
    MapPin,
    MessageCircle,
    ShieldCheck,
    Store,
    Truck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    buildWhatsAppConfirmationUrl,
    DEFAULT_BANK_ACCOUNTS,
    formatRupiah,
    type CartItem,
    type CheckoutFormData,
    type StoreSettings,
} from '@/data/cakes';
import { store as storeOrder } from '@/routes/orders';

function getXsrfToken(): string {
    if (typeof document === 'undefined') {
        return '';
    }
    const match = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));
    return match ? decodeURIComponent(match.split('=')[1]) : '';
}

interface CheckoutModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    items: CartItem[];
    subtotal: number;
    storeSettings: StoreSettings;
    onOrderFinished: () => void;
}

function getDefaultDeliveryDate(): string {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
}

export function CheckoutModal({
    open,
    onOpenChange,
    items,
    subtotal,
    storeSettings,
    onOrderFinished,
}: CheckoutModalProps) {
    const bankAccounts =
        storeSettings.bankAccounts.length > 0
            ? storeSettings.bankAccounts
            : DEFAULT_BANK_ACCOUNTS;

    const [step, setStep] = useState<'form' | 'payment'>('form');
    const [orderCode, setOrderCode] = useState<string>('');
    const [submitting, setSubmitting] = useState(false);
    const [copiedField, setCopiedField] = useState<string | null>(null);
    const [form, setForm] = useState<CheckoutFormData>({
        customerName: '',
        customerPhone: '',
        deliveryMethod: 'delivery',
        deliveryDate: getDefaultDeliveryDate(),
        address: '',
        cakeNote: '',
        selectedBankId: bankAccounts[0].id,
    });

    useEffect(() => {
        if (open) {
            setStep('form');
            setCopiedField(null);
            setForm((prev) => ({
                ...prev,
                selectedBankId: bankAccounts.some(
                    (b) => b.id === prev.selectedBankId,
                )
                    ? prev.selectedBankId
                    : bankAccounts[0].id,
            }));
        }
    }, [open, bankAccounts]);

    const deliveryFee = useMemo(() => {
        if (form.deliveryMethod === 'pickup') {
            return 0;
        }
        if (
            storeSettings.freeDeliveryThreshold > 0 &&
            subtotal >= storeSettings.freeDeliveryThreshold
        ) {
            return 0;
        }
        return storeSettings.deliveryFee;
    }, [form.deliveryMethod, subtotal, storeSettings]);

    const grandTotal = subtotal + deliveryFee;

    const selectedBank = useMemo(
        () =>
            bankAccounts.find((b) => b.id === form.selectedBankId) ??
            bankAccounts[0],
        [bankAccounts, form.selectedBankId],
    );

    const handleCopy = async (text: string, label: string, key: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedField(key);
            toast.success(`${label} berhasil disalin!`);
            setTimeout(() => setCopiedField(null), 2200);
        } catch {
            toast.error('Gagal menyalin. Silakan salin secara manual.');
        }
    };

    const handleProceedToPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.customerName.trim() || !form.customerPhone.trim()) {
            toast.error('Mohon lengkapi nama dan nomor WhatsApp Anda.');
            return;
        }
        if (form.deliveryMethod === 'delivery' && !form.address.trim()) {
            toast.error('Mohon isi alamat pengiriman lengkap.');
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(storeOrder.url(), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    customer_name: form.customerName.trim(),
                    customer_phone: form.customerPhone.trim(),
                    delivery_method: form.deliveryMethod,
                    delivery_date: form.deliveryDate,
                    address:
                        form.deliveryMethod === 'delivery'
                            ? form.address.trim()
                            : null,
                    cake_note: form.cakeNote.trim() || null,
                    bank_id: selectedBank.id,
                    items: items.map((item) => ({
                        cake_id: Number(item.product.id),
                        quantity: item.quantity,
                    })),
                }),
            });

            if (!response.ok) {
                const err = (await response.json().catch(() => ({}))) as {
                    message?: string;
                };
                toast.error(
                    err.message ||
                        'Gagal menyimpan pesanan. Silakan periksa data Anda.',
                );
                return;
            }

            const created = (await response.json()) as {
                orderCode: string;
            };
            setOrderCode(created.orderCode);
            setStep('payment');
            toast.success(`Pesanan #${created.orderCode} berhasil dicatat!`);
        } catch {
            toast.error(
                'Terjadi kendala koneksi saat menyimpan pesanan. Coba lagi.',
            );
        } finally {
            setSubmitting(false);
        }
    };

    const whatsappUrl = useMemo(() => {
        if (!orderCode) {
            return '#';
        }
        return buildWhatsAppConfirmationUrl({
            storeName: storeSettings.storeName,
            whatsappNumber: storeSettings.whatsappNumber,
            orderCode,
            items,
            subtotal,
            deliveryFee,
            grandTotal,
            form,
            bank: selectedBank,
        });
    }, [
        storeSettings.storeName,
        storeSettings.whatsappNumber,
        orderCode,
        items,
        subtotal,
        deliveryFee,
        grandTotal,
        form,
        selectedBank,
    ]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto border-[#e9dfd3] bg-cream p-0 text-espresso sm:max-w-2xl sm:rounded-3xl">
                {step === 'form' ? (
                    <form
                        onSubmit={handleProceedToPayment}
                        className="flex flex-col"
                    >
                        <DialogHeader className="border-b border-[#e9dfd3] bg-white px-6 py-5 text-left">
                            <span className="text-[11px] font-semibold tracking-[0.16em] text-caramel uppercase">
                                Langkah 1 dari 2
                            </span>
                            <DialogTitle className="font-serif text-2xl font-semibold text-espresso">
                                Detail Pengiriman & Pemesan
                            </DialogTitle>
                            <DialogDescription className="text-xs text-stone-warm">
                                Lengkapi data di bawah untuk melihat total
                                pembayaran dan nomor rekening penjual.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="flex flex-col gap-5 p-6">
                            {/* Customer Info */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <label className="flex flex-col gap-1.5">
                                    <span className="text-xs font-semibold text-espresso">
                                        Nama Lengkap{' '}
                                        <span className="text-caramel">*</span>
                                    </span>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Contoh: Nadya Putri"
                                        value={form.customerName}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                customerName: e.target.value,
                                            }))
                                        }
                                        className="rounded-xl border border-[#dfd3c4] bg-white px-3.5 py-2.5 text-sm text-espresso placeholder:text-stone-warm/50 focus:border-caramel focus:ring-2 focus:ring-caramel/20 focus:outline-none"
                                    />
                                </label>

                                <label className="flex flex-col gap-1.5">
                                    <span className="text-xs font-semibold text-espresso">
                                        Nomor WhatsApp{' '}
                                        <span className="text-caramel">*</span>
                                    </span>
                                    <input
                                        type="tel"
                                        required
                                        placeholder="Contoh: 081234567890"
                                        value={form.customerPhone}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                customerPhone: e.target.value,
                                            }))
                                        }
                                        className="rounded-xl border border-[#dfd3c4] bg-white px-3.5 py-2.5 text-sm text-espresso placeholder:text-stone-warm/50 focus:border-caramel focus:ring-2 focus:ring-caramel/20 focus:outline-none"
                                    />
                                </label>
                            </div>

                            {/* Delivery Method */}
                            <div className="flex flex-col gap-2">
                                <span className="text-xs font-semibold text-espresso">
                                    Metode Penerimaan
                                </span>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setForm((prev) => ({
                                                ...prev,
                                                deliveryMethod: 'delivery',
                                            }))
                                        }
                                        className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                                            form.deliveryMethod === 'delivery'
                                                ? 'border-espresso bg-white shadow-xs ring-1 ring-espresso'
                                                : 'border-[#e5dacd] bg-white/60 hover:bg-white'
                                        }`}
                                    >
                                        <Truck className="h-5 w-5 shrink-0 text-caramel" />
                                        <div>
                                            <span className="block text-xs font-semibold text-espresso">
                                                Kirim Kurir
                                            </span>
                                            <span className="text-[11px] text-stone-warm">
                                                {storeSettings.freeDeliveryThreshold >
                                                    0 &&
                                                subtotal >=
                                                    storeSettings.freeDeliveryThreshold
                                                    ? 'Gratis Ongkir'
                                                    : formatRupiah(
                                                          storeSettings.deliveryFee,
                                                      )}
                                            </span>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setForm((prev) => ({
                                                ...prev,
                                                deliveryMethod: 'pickup',
                                            }))
                                        }
                                        className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                                            form.deliveryMethod === 'pickup'
                                                ? 'border-espresso bg-white shadow-xs ring-1 ring-espresso'
                                                : 'border-[#e5dacd] bg-white/60 hover:bg-white'
                                        }`}
                                    >
                                        <Store className="h-5 w-5 shrink-0 text-caramel" />
                                        <div>
                                            <span className="block text-xs font-semibold text-espresso">
                                                Ambil di Toko
                                            </span>
                                            <span className="text-[11px] text-emerald-700">
                                                Gratis (Self Pick-up)
                                            </span>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* Date & Address */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <label className="flex flex-col gap-1.5">
                                    <span className="text-xs font-semibold text-espresso">
                                        Tanggal Kirim / Ambil{' '}
                                        <span className="text-caramel">*</span>
                                    </span>
                                    <input
                                        type="date"
                                        required
                                        min={
                                            new Date()
                                                .toISOString()
                                                .split('T')[0]
                                        }
                                        value={form.deliveryDate}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                deliveryDate: e.target.value,
                                            }))
                                        }
                                        className="rounded-xl border border-[#dfd3c4] bg-white px-3.5 py-2.5 text-sm text-espresso focus:border-caramel focus:ring-2 focus:ring-caramel/20 focus:outline-none"
                                    />
                                </label>

                                <label className="flex flex-col gap-1.5">
                                    <span className="text-xs font-semibold text-espresso">
                                        Ucapan di Kue / Catatan (Opsional)
                                    </span>
                                    <input
                                        type="text"
                                        placeholder="Contoh: Happy Birthday Ibu!"
                                        value={form.cakeNote}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                cakeNote: e.target.value,
                                            }))
                                        }
                                        className="rounded-xl border border-[#dfd3c4] bg-white px-3.5 py-2.5 text-sm text-espresso placeholder:text-stone-warm/50 focus:border-caramel focus:ring-2 focus:ring-caramel/20 focus:outline-none"
                                    />
                                </label>
                            </div>

                            {form.deliveryMethod === 'delivery' && (
                                <label className="flex flex-col gap-1.5">
                                    <span className="flex items-center gap-1 text-xs font-semibold text-espresso">
                                        <MapPin className="h-3.5 w-3.5 text-caramel" />
                                        Alamat Pengiriman Lengkap{' '}
                                        <span className="text-caramel">*</span>
                                    </span>
                                    <textarea
                                        rows={2}
                                        required
                                        placeholder="Nama jalan, nomor rumah/apartemen, patokan..."
                                        value={form.address}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                address: e.target.value,
                                            }))
                                        }
                                        className="rounded-xl border border-[#dfd3c4] bg-white px-3.5 py-2.5 text-sm text-espresso placeholder:text-stone-warm/50 focus:border-caramel focus:ring-2 focus:ring-caramel/20 focus:outline-none"
                                    />
                                </label>
                            )}

                            {/* Bank Selection */}
                            <div className="flex flex-col gap-2">
                                <span className="flex items-center gap-1.5 text-xs font-semibold text-espresso">
                                    <Landmark className="h-3.5 w-3.5 text-caramel" />
                                    Pilih Bank Tujuan Transfer
                                </span>
                                <div className="grid grid-cols-3 gap-2.5">
                                    {bankAccounts.map((bank) => (
                                        <button
                                            key={bank.id}
                                            type="button"
                                            onClick={() =>
                                                setForm((prev) => ({
                                                    ...prev,
                                                    selectedBankId: bank.id,
                                                }))
                                            }
                                            className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-xs font-semibold transition-all ${
                                                form.selectedBankId === bank.id
                                                    ? 'border-espresso bg-espresso text-cream shadow-xs'
                                                    : 'border-[#dfd3c4] bg-white text-espresso hover:border-caramel'
                                            }`}
                                        >
                                            {bank.bankCode}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Order Summary */}
                            <div className="rounded-2xl border border-[#e8ddd0] bg-white p-4">
                                <h4 className="mb-3 text-xs font-semibold tracking-wider text-stone-warm uppercase">
                                    Ringkasan Pesanan ({items.length} produk)
                                </h4>
                                <ul className="flex flex-col gap-2 border-b border-[#f1e8dd] pb-3 text-sm">
                                    {items.map(({ product, quantity }) => (
                                        <li
                                            key={product.id}
                                            className="flex items-center justify-between gap-2"
                                        >
                                            <span className="truncate text-espresso-soft">
                                                {quantity}× {product.name}
                                            </span>
                                            <span className="shrink-0 font-medium text-espresso">
                                                {formatRupiah(
                                                    product.price * quantity,
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                <div className="mt-3 flex flex-col gap-1.5 text-sm">
                                    <div className="flex justify-between text-stone-warm">
                                        <span>Subtotal</span>
                                        <span>{formatRupiah(subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between text-stone-warm">
                                        <span>Ongkos Kirim</span>
                                        <span
                                            className={
                                                deliveryFee === 0
                                                    ? 'font-medium text-emerald-700'
                                                    : ''
                                            }
                                        >
                                            {deliveryFee === 0
                                                ? 'Gratis'
                                                : formatRupiah(deliveryFee)}
                                        </span>
                                    </div>
                                    <div className="mt-1 flex items-center justify-between border-t border-[#f1e8dd] pt-2.5 text-base font-bold text-espresso">
                                        <span>Total Belanja</span>
                                        <span className="text-lg text-caramel-dark">
                                            {formatRupiah(grandTotal)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3.5 text-sm font-semibold text-cream shadow-md transition-all hover:bg-caramel-dark active:scale-[0.99] disabled:opacity-60"
                            >
                                {submitting && (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                )}
                                <span>
                                    {submitting
                                        ? 'Menyimpan Pesanan...'
                                        : 'Lanjut ke Pembayaran & Lihat Rekening'}
                                </span>
                            </button>
                        </div>
                    </form>
                ) : (
                    /* STEP 2: PAYMENT & WHATSAPP CONFIRMATION */
                    <div className="flex flex-col">
                        <DialogHeader className="border-b border-[#e9dfd3] bg-white px-6 py-5 text-left">
                            <div className="mb-1 flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Pesanan Siap Dibayar
                                </span>
                                <span className="font-mono text-xs font-semibold text-stone-warm">
                                    #{orderCode}
                                </span>
                            </div>
                            <DialogTitle className="font-serif text-2xl font-semibold text-espresso">
                                Transfer & Konfirmasi Pembayaran
                            </DialogTitle>
                            <DialogDescription className="text-xs text-stone-warm">
                                Silakan transfer sesuai total belanja ke
                                rekening penjual di bawah ini, lalu kirim bukti
                                transfer via WhatsApp.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="flex flex-col gap-5 p-6">
                            {/* Total Belanja Highlight */}
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-espresso p-5 text-cream shadow-md">
                                <div>
                                    <span className="text-xs tracking-wider text-cream/70 uppercase">
                                        Total Belanja Anda
                                    </span>
                                    <div className="mt-0.5 font-serif text-3xl font-bold tracking-tight">
                                        {formatRupiah(grandTotal)}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleCopy(
                                            String(grandTotal),
                                            'Nominal total belanja',
                                            'total',
                                        )
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-semibold text-cream transition-colors hover:bg-white/25"
                                >
                                    {copiedField === 'total' ? (
                                        <>
                                            <Check className="h-3.5 w-3.5" />
                                            Tersalin
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3.5 w-3.5" />
                                            Salin Nominal
                                        </>
                                    )}
                                </button>
                            </div>

                            {/* Seller Bank Account Card */}
                            <div className="rounded-2xl border border-[#e3d6c7] bg-white p-5 shadow-xs">
                                <div className="mb-3 flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-2 text-xs font-semibold tracking-wider text-caramel uppercase">
                                        <Building2 className="h-4 w-4" />
                                        Nomor Rekening Penjual
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                        {bankAccounts.map((b) => (
                                            <button
                                                key={b.id}
                                                type="button"
                                                onClick={() =>
                                                    setForm((prev) => ({
                                                        ...prev,
                                                        selectedBankId: b.id,
                                                    }))
                                                }
                                                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                                    b.id === selectedBank.id
                                                        ? 'bg-espresso text-cream'
                                                        : 'bg-cream text-stone-warm hover:bg-blush'
                                                }`}
                                            >
                                                {b.bankCode}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="rounded-xl border border-[#eee4d8] bg-cream/70 p-4">
                                    <div className="text-xs font-medium text-stone-warm">
                                        {selectedBank.bankName}
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-mono text-2xl font-bold tracking-wider text-espresso">
                                            {selectedBank.accountNumber}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleCopy(
                                                    selectedBank.accountNumber.replace(
                                                        /\s+/g,
                                                        '',
                                                    ),
                                                    `Nomor rekening ${selectedBank.bankName}`,
                                                    'rek',
                                                )
                                            }
                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-espresso px-3.5 py-1.5 text-xs font-semibold text-cream transition-colors hover:bg-caramel-dark"
                                        >
                                            {copiedField === 'rek' ? (
                                                <>
                                                    <Check className="h-3.5 w-3.5" />
                                                    Disalin
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="h-3.5 w-3.5" />
                                                    Salin Rekening
                                                </>
                                            )}
                                        </button>
                                    </div>
                                    <div className="mt-2 text-xs text-stone-warm">
                                        Atas Nama:{' '}
                                        <strong className="font-semibold text-espresso">
                                            {selectedBank.accountHolder}
                                        </strong>
                                    </div>
                                </div>

                                <div className="mt-3 flex items-start gap-2 text-xs text-stone-warm">
                                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                                    <span>
                                        Setelah melakukan transfer, klik tombol{' '}
                                        <strong>
                                            Konfirmasi Pembayaran via WhatsApp
                                        </strong>{' '}
                                        di bawah agar pesanan Anda segera kami
                                        proses.
                                    </span>
                                </div>
                            </div>

                            {/* Compact Order Summary */}
                            <div className="rounded-2xl border border-[#ece2d6] bg-white/80 p-4 text-xs text-stone-warm">
                                <div className="mb-2 flex justify-between font-semibold text-espresso">
                                    <span>Pemesan: {form.customerName}</span>
                                    <span>Tanggal: {form.deliveryDate}</span>
                                </div>
                                <p className="line-clamp-2">
                                    Pesanan:{' '}
                                    {items
                                        .map(
                                            (i) =>
                                                `${i.quantity}× ${i.product.name}`,
                                        )
                                        .join(', ')}
                                </p>
                            </div>

                            {/* WhatsApp Confirmation CTA */}
                            <div className="flex flex-col gap-2.5">
                                <a
                                    href={whatsappUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[#25D366] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-[#25D366]/25 transition-all hover:bg-[#1fb858] active:scale-[0.99]"
                                >
                                    <MessageCircle className="h-5 w-5 fill-white/15" />
                                    <span>
                                        Konfirmasi Pembayaran via WhatsApp
                                    </span>
                                </a>

                                <div className="flex items-center justify-between gap-3 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => setStep('form')}
                                        className="cursor-pointer text-xs font-medium text-stone-warm underline-offset-4 hover:text-espresso hover:underline"
                                    >
                                        ← Ubah Data Pemesan
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onOrderFinished();
                                            onOpenChange(false);
                                        }}
                                        className="cursor-pointer text-xs font-semibold text-caramel-dark underline-offset-4 hover:underline"
                                    >
                                        Selesai & Kosongkan Keranjang
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
