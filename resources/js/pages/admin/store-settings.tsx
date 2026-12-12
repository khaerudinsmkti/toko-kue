import { Head, router } from '@inertiajs/react';
import {
    Images,
    Landmark,
    Loader2,
    Megaphone,
    Plus,
    Save,
    Sparkles,
    Star,
    Store,
    Trash2,
    Truck,
    Upload,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ShimmerImage } from '@/components/bakery/shimmer-image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { BankAccount, StoreSettings } from '@/data/cakes';
import { compressImageFile, formatFileSize } from '@/lib/image-compress';
import { dashboard } from '@/routes';
import {
    edit as adminStoreSettingsEdit,
    update as updateStoreSettings,
} from '@/routes/admin/store-settings';

interface StoreSettingsPageProps {
    settings: StoreSettings;
}

interface PendingHeroImage {
    id: string;
    file: File;
    previewUrl: string;
    originalSize: number;
    compressedSize: number;
}

const MAX_HERO_IMAGES = 6;

export default function AdminStoreSettings({
    settings,
}: StoreSettingsPageProps) {
    const [saving, setSaving] = useState(false);
    const [compressingHero, setCompressingHero] = useState(false);
    const [storeLogoFile, setStoreLogoFile] = useState<File | null>(null);
    const [storeLogoPreview, setStoreLogoPreview] = useState<string | null>(
        settings.storeLogo ?? null,
    );
    const [removeStoreLogo, setRemoveStoreLogo] = useState(false);
    const [existingHeroImages, setExistingHeroImages] = useState<string[]>(() =>
        settings.heroImages && settings.heroImages.length > 0
            ? settings.heroImages
            : [settings.heroImage],
    );
    const [pendingHeroUploads, setPendingHeroUploads] = useState<
        PendingHeroImage[]
    >([]);
    const [heroUrlInput, setHeroUrlInput] = useState('');

    const [form, setForm] = useState({
        store_name: settings.storeName,
        tagline: settings.tagline,
        whatsapp_number: settings.whatsappNumber,
        whatsapp_display: settings.whatsappDisplay,
        instagram: settings.instagram,
        address: settings.address,
        opening_hours: settings.openingHours,
        free_delivery_threshold: String(settings.freeDeliveryThreshold),
        delivery_fee: String(settings.deliveryFee),
        show_announcement: settings.showAnnouncement,
        announcement_bar: settings.announcementBar,
        hero_badge: settings.heroBadge,
        hero_title: settings.heroTitle,
        hero_title_highlight: settings.heroTitleHighlight,
        hero_description: settings.heroDescription,
        hero_featured_label: settings.heroFeaturedLabel,
        hero_featured_title: settings.heroFeaturedTitle,
        hero_featured_rating: String(settings.heroFeaturedRating),
        bank_accounts: settings.bankAccounts,
    });

    const totalHeroCount =
        existingHeroImages.length + pendingHeroUploads.length;

    const handleStoreLogoSelect = async (
        e: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) {
            return;
        }
        try {
            const compressed = await compressImageFile(file, 512, 0.86);
            setStoreLogoFile(compressed.file);
            setStoreLogoPreview(compressed.previewUrl);
            setRemoveStoreLogo(false);
            toast.success(
                `Logo dikompresi: ${formatFileSize(compressed.originalSize)} → ${formatFileSize(compressed.compressedSize)}`,
            );
        } catch {
            toast.error('Gagal memproses gambar logo.');
        }
    };

    const handleRemoveLogo = () => {
        setStoreLogoFile(null);
        setStoreLogoPreview(null);
        setRemoveStoreLogo(true);
    };

    const handleHeroFilesSelect = async (
        e: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const selected = Array.from(e.target.files ?? []);
        e.target.value = '';
        if (selected.length === 0) {
            return;
        }

        const slots = MAX_HERO_IMAGES - totalHeroCount;
        if (slots <= 0) {
            toast.error(`Maksimal ${MAX_HERO_IMAGES} foto untuk slider Hero.`);
            return;
        }

        const toProcess = selected.slice(0, slots);
        setCompressingHero(true);
        try {
            const results = await Promise.all(
                toProcess.map((file) => compressImageFile(file, 1600, 0.84)),
            );
            const totalOrig = results.reduce((s, r) => s + r.originalSize, 0);
            const totalComp = results.reduce(
                (s, r) => s + r.compressedSize,
                0,
            );

            setPendingHeroUploads((prev) => [
                ...prev,
                ...results.map((res, idx) => ({
                    id: `hero-${Date.now()}-${idx}`,
                    ...res,
                })),
            ]);

            toast.success(
                `${results.length} foto Hero dikompresi: ${formatFileSize(totalOrig)} → ${formatFileSize(totalComp)}`,
            );
        } catch {
            toast.error('Sebagian foto Hero gagal dikompresi.');
        } finally {
            setCompressingHero(false);
        }
    };

    const promoteHeroToFirst = (url: string) => {
        setExistingHeroImages((prev) => [
            url,
            ...prev.filter((item) => item !== url),
        ]);
    };

    const removeExistingHero = (url: string) => {
        setExistingHeroImages((prev) => prev.filter((item) => item !== url));
    };

    const removePendingHero = (id: string) => {
        setPendingHeroUploads((prev) => prev.filter((item) => item.id !== id));
    };

    const addHeroUrl = () => {
        const trimmed = heroUrlInput.trim();
        if (!trimmed) {
            return;
        }
        if (totalHeroCount >= MAX_HERO_IMAGES) {
            toast.error(`Maksimal ${MAX_HERO_IMAGES} foto untuk slider Hero.`);
            return;
        }
        if (!existingHeroImages.includes(trimmed)) {
            setExistingHeroImages((prev) => [...prev, trimmed]);
        }
        setHeroUrlInput('');
    };

    const addBankAccount = () => {
        const newBank: BankAccount = {
            id: `bank-${Date.now()}`,
            bankName: '',
            bankCode: '',
            accountNumber: '',
            accountHolder: form.store_name,
        };
        setForm((prev) => ({
            ...prev,
            bank_accounts: [...prev.bank_accounts, newBank],
        }));
    };

    const updateBankField = (
        index: number,
        field: keyof BankAccount,
        value: string,
    ) => {
        setForm((prev) => ({
            ...prev,
            bank_accounts: prev.bank_accounts.map((bank, i) =>
                i === index ? { ...bank, [field]: value } : bank,
            ),
        }));
    };

    const removeBankAccount = (index: number) => {
        if (form.bank_accounts.length <= 1) {
            toast.error('Minimal harus ada 1 rekening bank penjual.');
            return;
        }
        setForm((prev) => ({
            ...prev,
            bank_accounts: prev.bank_accounts.filter((_, i) => i !== index),
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        router.post(
            updateStoreSettings.url(),
            {
                ...form,
                show_announcement: form.show_announcement ? 1 : 0,
                remove_store_logo: removeStoreLogo ? 1 : 0,
                ...(storeLogoFile ? { store_logo_file: storeLogoFile } : {}),
                existing_hero_images: existingHeroImages,
                hero_image_files: pendingHeroUploads.map((item) => item.file),
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: (page) => {
                    setPendingHeroUploads([]);
                    setStoreLogoFile(null);
                    setRemoveStoreLogo(false);
                    const freshSettings = (
                        page.props as { settings?: StoreSettings }
                    ).settings;
                    if (freshSettings?.heroImages) {
                        setExistingHeroImages(freshSettings.heroImages);
                    }
                    if (freshSettings !== undefined) {
                        setStoreLogoPreview(freshSettings.storeLogo ?? null);
                    }
                    toast.success(
                        'Pengaturan toko & tampilan berhasil disimpan!',
                    );
                },
                onError: () => {
                    toast.error(
                        'Gagal menyimpan. Periksa kembali format nomor WhatsApp (hanya angka, contoh: 62812...) dan kolom wajib.',
                    );
                },
                onFinish: () => setSaving(false),
            },
        );
    };

    return (
        <>
            <Head title="Pengaturan Tampilan & Toko" />

            <form
                onSubmit={handleSubmit}
                className="flex flex-1 flex-col gap-6 p-4 md:p-6"
            >
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Pengaturan Tampilan & Toko
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Ubah identitas toko, banner promo, teks & foto Hero,
                            ongkos kirim, nomor WhatsApp, serta rekening
                            transfer penjual.
                        </p>
                    </div>
                    <Button type="submit" disabled={saving}>
                        <Save className="mr-1.5 h-4 w-4" />
                        {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                    </Button>
                </div>

                {/* Section 1: Identitas & Kontak */}
                <section className="rounded-xl border border-border bg-card p-6">
                    <div className="mb-4 flex items-center gap-2 font-semibold">
                        <Store className="h-4 w-4 text-primary" />
                        <h2>Identitas & Kontak Toko</h2>
                    </div>

                    {/* Store Logo Uploader */}
                    <div className="mb-5 flex flex-col gap-4 rounded-xl border border-border bg-muted/30 p-4 sm:flex-row sm:items-center">
                        {storeLogoPreview ? (
                            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-caramel/40 bg-white shadow-xs">
                                <img
                                    src={storeLogoPreview}
                                    alt="Preview Logo Toko"
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-espresso font-serif text-3xl font-bold text-cream shadow-xs">
                                {form.store_name
                                    .trim()
                                    .charAt(0)
                                    .toUpperCase() || 'M'}
                            </div>
                        )}

                        <div className="flex flex-1 flex-col gap-2">
                            <div>
                                <div className="text-sm font-semibold">
                                    Logo Toko
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Tampil di navbar publik, footer, sidebar
                                    admin, dan halaman login. Disarankan rasio
                                    1:1 (PNG/WebP/JPG).
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <label
                                    htmlFor="store-logo-file"
                                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent"
                                >
                                    <Upload className="h-3.5 w-3.5" />
                                    Upload Logo Baru
                                </label>
                                <input
                                    id="store-logo-file"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleStoreLogoSelect}
                                    className="hidden"
                                />
                                {storeLogoPreview && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={handleRemoveLogo}
                                        className="h-8 text-xs text-destructive hover:text-destructive"
                                    >
                                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                        Hapus Logo
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="store_name">Nama Toko *</Label>
                            <Input
                                id="store_name"
                                required
                                value={form.store_name}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        store_name: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="tagline">Tagline *</Label>
                            <Input
                                id="tagline"
                                required
                                value={form.tagline}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        tagline: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="whatsapp_number">
                                Nomor WhatsApp Penjual (Format 628...) *
                            </Label>
                            <Input
                                id="whatsapp_number"
                                required
                                value={form.whatsapp_number}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        whatsapp_number: e.target.value.replace(
                                            /\D/g,
                                            '',
                                        ),
                                    }))
                                }
                                placeholder="6281234567890"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="whatsapp_display">
                                Tampilan Nomor WhatsApp *
                            </Label>
                            <Input
                                id="whatsapp_display"
                                required
                                value={form.whatsapp_display}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        whatsapp_display: e.target.value,
                                    }))
                                }
                                placeholder="+62 812-3456-7890"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="instagram">Instagram</Label>
                            <Input
                                id="instagram"
                                value={form.instagram}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        instagram: e.target.value,
                                    }))
                                }
                                placeholder="@maisoncreme.id"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="opening_hours">Jam Buka *</Label>
                            <Input
                                id="opening_hours"
                                required
                                value={form.opening_hours}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        opening_hours: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                            <Label htmlFor="address">Alamat Toko *</Label>
                            <Input
                                id="address"
                                required
                                value={form.address}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        address: e.target.value,
                                    }))
                                }
                            />
                        </div>
                    </div>
                </section>

                {/* Section 2: Pengumuman & Tampilan Hero */}
                <section className="rounded-xl border border-border bg-card p-6">
                    <div className="mb-4 flex items-center gap-2 font-semibold">
                        <Sparkles className="h-4 w-4 text-primary" />
                        <h2>Tampilan Hero & Banner Promo</h2>
                    </div>

                    {/* Announcement Bar */}
                    <div className="mb-5 rounded-xl border border-border bg-muted/30 p-4">
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                            <input
                                type="checkbox"
                                checked={form.show_announcement}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        show_announcement: e.target.checked,
                                    }))
                                }
                                className="h-4 w-4 rounded border-input"
                            />
                            <Megaphone className="h-4 w-4 text-primary" />
                            <span>
                                Tampilkan Banner Pengumuman / Promo di Bagian
                                Paling Atas Website
                            </span>
                        </label>
                        {form.show_announcement && (
                            <div className="mt-3">
                                <Input
                                    value={form.announcement_bar}
                                    onChange={(e) =>
                                        setForm((p) => ({
                                            ...p,
                                            announcement_bar: e.target.value,
                                        }))
                                    }
                                    placeholder="Contoh: Promo Spesial! Gratis ongkir minimal belanja Rp 500.000 area Jakarta."
                                />
                            </div>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="hero_badge">
                                Badge Atas Hero *
                            </Label>
                            <Input
                                id="hero_badge"
                                required
                                value={form.hero_badge}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        hero_badge: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="hero_title">Judul Hero *</Label>
                            <Input
                                id="hero_title"
                                required
                                value={form.hero_title}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        hero_title: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="hero_title_highlight">
                                Kata Sorotan Hero (Italic Emas) *
                            </Label>
                            <Input
                                id="hero_title_highlight"
                                required
                                value={form.hero_title_highlight}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        hero_title_highlight: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="hero_featured_title">
                                Judul Kartu Signature di Foto Hero *
                            </Label>
                            <Input
                                id="hero_featured_title"
                                required
                                value={form.hero_featured_title}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        hero_featured_title: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="hero_featured_label">
                                Label Kartu Signature *
                            </Label>
                            <Input
                                id="hero_featured_label"
                                required
                                value={form.hero_featured_label}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        hero_featured_label: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="hero_featured_rating">
                                Rating Kartu Signature (1–5) *
                            </Label>
                            <Input
                                id="hero_featured_rating"
                                type="number"
                                step="0.1"
                                min={1}
                                max={5}
                                required
                                value={form.hero_featured_rating}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        hero_featured_rating: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                            <Label htmlFor="hero_description">
                                Deskripsi Hero *
                            </Label>
                            <textarea
                                id="hero_description"
                                rows={3}
                                required
                                value={form.hero_description}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        hero_description: e.target.value,
                                    }))
                                }
                                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                            />
                        </div>

                        {/* Multi-Photo Hero Slider Manager */}
                        <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/30 p-4 sm:col-span-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label className="flex items-center gap-1.5 text-sm font-semibold">
                                    <Images className="h-4 w-4 text-caramel" />
                                    Galeri Foto Hero Slider ({totalHeroCount}/
                                    {MAX_HERO_IMAGES})
                                </Label>

                                <label
                                    htmlFor="hero-image-files"
                                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent ${
                                        totalHeroCount >= MAX_HERO_IMAGES ||
                                        compressingHero
                                            ? 'pointer-events-none opacity-50'
                                            : ''
                                    }`}
                                >
                                    {compressingHero ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Upload className="h-3.5 w-3.5" />
                                    )}
                                    <span>
                                        {compressingHero
                                            ? 'Mengompresi...'
                                            : 'Upload Foto Hero (Bisa Banyak)'}
                                    </span>
                                </label>
                                <input
                                    id="hero-image-files"
                                    type="file"
                                    multiple
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleHeroFilesSelect}
                                    className="hidden"
                                />
                            </div>

                            <p className="text-xs text-muted-foreground">
                                Jika lebih dari 1 foto, banner Hero di halaman
                                utama akan otomatis bergeser (auto-slider)
                                setiap 4,5 detik.
                            </p>

                            {totalHeroCount > 0 ? (
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                                    {existingHeroImages.map((url, idx) => (
                                        <div
                                            key={url}
                                            className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-background"
                                        >
                                            <ShimmerImage
                                                src={url}
                                                alt={`Hero Slide ${idx + 1}`}
                                            />
                                            {idx === 0 ? (
                                                <span className="absolute top-1.5 left-1.5 rounded-full bg-espresso/90 px-2 py-0.5 text-[10px] font-semibold text-cream">
                                                    Slide 1
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        promoteHeroToFirst(url)
                                                    }
                                                    title="Jadikan Slide 1"
                                                    className="absolute top-1.5 left-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/90 text-espresso opacity-0 shadow-xs transition-opacity group-hover:opacity-100 hover:bg-caramel hover:text-white"
                                                >
                                                    <Star className="h-3 w-3" />
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeExistingHero(url)
                                                }
                                                aria-label="Hapus foto hero"
                                                className="absolute top-1.5 right-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-red-600"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ))}

                                    {pendingHeroUploads.map((item, idx) => (
                                        <div
                                            key={item.id}
                                            className="relative aspect-[4/3] overflow-hidden rounded-xl border-2 border-caramel/60 bg-background"
                                        >
                                            <img
                                                src={item.previewUrl}
                                                alt={`Upload Hero Baru ${idx + 1}`}
                                                className="h-full w-full object-cover"
                                            />
                                            <span className="absolute bottom-1.5 left-1.5 rounded-full bg-emerald-900/90 px-2 py-0.5 text-[10px] font-semibold text-emerald-50">
                                                {formatFileSize(
                                                    item.compressedSize,
                                                )}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removePendingHero(item.id)
                                                }
                                                aria-label="Batalkan upload foto hero"
                                                className="absolute top-1.5 right-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-red-600"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="rounded-lg border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
                                    Belum ada foto Hero. Upload foto atau
                                    masukkan URL di bawah.
                                </p>
                            )}

                            <div className="flex gap-2">
                                <Input
                                    value={heroUrlInput}
                                    onChange={(e) =>
                                        setHeroUrlInput(e.target.value)
                                    }
                                    placeholder="Atau tambahkan URL foto (/images/cakes/...)"
                                    className="text-xs"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={addHeroUrl}
                                    disabled={
                                        !heroUrlInput.trim() ||
                                        totalHeroCount >= MAX_HERO_IMAGES
                                    }
                                >
                                    Tambah URL
                                </Button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Section 3: Pengiriman & Ongkir */}
                <section className="rounded-xl border border-border bg-card p-6">
                    <div className="mb-4 flex items-center gap-2 font-semibold">
                        <Truck className="h-4 w-4 text-primary" />
                        <h2>Pengaturan Ongkos Kirim</h2>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="delivery_fee">
                                Biaya Ongkir Kurir (Rp) *
                            </Label>
                            <Input
                                id="delivery_fee"
                                type="number"
                                min={0}
                                required
                                value={form.delivery_fee}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        delivery_fee: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="free_delivery_threshold">
                                Minimal Belanja Gratis Ongkir (Rp) *
                            </Label>
                            <Input
                                id="free_delivery_threshold"
                                type="number"
                                min={0}
                                required
                                value={form.free_delivery_threshold}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        free_delivery_threshold: e.target.value,
                                    }))
                                }
                            />
                        </div>
                    </div>
                </section>

                {/* Section 4: Rekening Bank Penjual */}
                <section className="rounded-xl border border-border bg-card p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold">
                            <Landmark className="h-4 w-4 text-primary" />
                            <h2>Nomor Rekening Penjual (Halaman Checkout)</h2>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addBankAccount}
                        >
                            <Plus className="mr-1.5 h-3.5 w-3.5" />
                            Tambah Rekening
                        </Button>
                    </div>

                    <div className="flex flex-col gap-4">
                        {form.bank_accounts.map((bank, index) => (
                            <div
                                key={bank.id}
                                className="grid gap-3 rounded-xl border border-border bg-muted/20 p-4 sm:grid-cols-12"
                            >
                                <div className="flex flex-col gap-1 sm:col-span-3">
                                    <Label className="text-xs">
                                        Nama Bank *
                                    </Label>
                                    <Input
                                        required
                                        value={bank.bankName}
                                        onChange={(e) =>
                                            updateBankField(
                                                index,
                                                'bankName',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Bank BCA"
                                    />
                                </div>
                                <div className="flex flex-col gap-1 sm:col-span-2">
                                    <Label className="text-xs">Kode *</Label>
                                    <Input
                                        required
                                        value={bank.bankCode}
                                        onChange={(e) =>
                                            updateBankField(
                                                index,
                                                'bankCode',
                                                e.target.value.toUpperCase(),
                                            )
                                        }
                                        placeholder="BCA"
                                    />
                                </div>
                                <div className="flex flex-col gap-1 sm:col-span-3">
                                    <Label className="text-xs">
                                        Nomor Rekening *
                                    </Label>
                                    <Input
                                        required
                                        value={bank.accountNumber}
                                        onChange={(e) =>
                                            updateBankField(
                                                index,
                                                'accountNumber',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="8840 1928 4510"
                                    />
                                </div>
                                <div className="flex flex-col gap-1 sm:col-span-3">
                                    <Label className="text-xs">
                                        Atas Nama *
                                    </Label>
                                    <Input
                                        required
                                        value={bank.accountHolder}
                                        onChange={(e) =>
                                            updateBankField(
                                                index,
                                                'accountHolder',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="PT Maison Creme"
                                    />
                                </div>
                                <div className="flex items-end justify-end sm:col-span-1">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => removeBankAccount(index)}
                                        className="text-destructive hover:text-destructive"
                                        aria-label="Hapus rekening"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Bottom Save Button */}
                <div className="flex justify-end pb-6">
                    <Button type="submit" disabled={saving}>
                        <Save className="mr-1.5 h-4 w-4" />
                        {saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
                    </Button>
                </div>
            </form>
        </>
    );
}

AdminStoreSettings.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Tampilan & Toko', href: adminStoreSettingsEdit() },
    ],
};
