import { Head, router, useForm } from '@inertiajs/react';
import {
    CakeSlice,
    ChevronLeft,
    ChevronRight,
    Eye,
    Images,
    Loader2,
    Pencil,
    Plus,
    Search,
    Star,
    Tags,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ShimmerImage } from '@/components/bakery/shimmer-image';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    formatRupiah,
    formatViewCount,
    type CakeBadge,
    type CakeProduct,
    type CategoryItem,
} from '@/data/cakes';
import { compressImageFile, formatFileSize } from '@/lib/image-compress';
import { dashboard } from '@/routes';
import {
    destroy as destroyCake,
    index as adminCakesIndex,
    store as storeCake,
    update as updateCake,
} from '@/routes/admin/cakes';
import {
    destroy as destroyCategory,
    store as storeCategory,
    update as updateCategory,
} from '@/routes/admin/categories';

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginatedList<T> {
    data: T[];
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

interface AdminCakesPageProps {
    allCategories: Array<{ id: number; name: string }>;
    categories: PaginatedList<CategoryItem>;
    cakes: PaginatedList<CakeProduct>;
    filters: {
        search: string;
        categoryId: string;
        perPage: number;
    };
}

interface PendingUploadImage {
    id: string;
    file: File;
    previewUrl: string;
    originalSize: number;
    compressedSize: number;
}

const MAX_GALLERY_IMAGES = 6;

const BADGE_OPTIONS: Array<{ value: '' | CakeBadge; label: string }> = [
    { value: '', label: 'Tanpa Badge' },
    { value: 'Best Seller', label: 'Best Seller' },
    { value: 'Signature', label: 'Signature' },
    { value: 'Baru', label: 'Baru' },
    { value: 'Favorit', label: 'Favorit' },
];

export default function AdminCakesIndex({
    allCategories,
    categories,
    cakes,
    filters,
}: AdminCakesPageProps) {
    const [activeTab, setActiveTab] = useState<'cakes' | 'categories'>('cakes');
    const [searchQuery, setSearchQuery] = useState(filters.search);

    // Cake Modal State
    const [cakeModalOpen, setCakeModalOpen] = useState(false);
    const [editingCake, setEditingCake] = useState<CakeProduct | null>(null);
    const [existingImages, setExistingImages] = useState<string[]>([]);
    const [pendingUploads, setPendingUploads] = useState<PendingUploadImage[]>(
        [],
    );
    const [compressing, setCompressing] = useState(false);

    const cakeForm = useForm<{
        category_id: string;
        name: string;
        price: string;
        original_price: string;
        size: string;
        servings: string;
        description: string;
        ingredients: string;
        badge: '' | CakeBadge;
        rating: string;
        is_active: boolean;
        sort_order: string;
        image_url: string;
    }>({
        category_id: allCategories[0] ? String(allCategories[0].id) : '',
        name: '',
        price: '',
        original_price: '',
        size: 'Diameter 18 cm',
        servings: '8–10 potong',
        description: '',
        ingredients: '',
        badge: '',
        rating: '4.9',
        is_active: true,
        sort_order: '0',
        image_url: '',
    });

    // Category Modal State
    const [categoryModalOpen, setCategoryModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(
        null,
    );

    const categoryForm = useForm<{
        name: string;
        sort_order: string;
        is_active: boolean;
    }>({
        name: '',
        sort_order: '0',
        is_active: true,
    });

    const navigateWithFilters = (
        overrides: Partial<{
            search: string;
            category_id: string;
            per_page: number;
            page: number;
        }>,
    ) => {
        const next: Record<string, string | number> = {};
        const nextSearch = overrides.search ?? searchQuery.trim();
        const nextCat = overrides.category_id ?? filters.categoryId;
        const nextPerPage = overrides.per_page ?? filters.perPage;

        if (nextSearch) {
            next.search = nextSearch;
        }
        if (nextCat && nextCat !== 'all') {
            next.category_id = nextCat;
        }
        if (nextPerPage && nextPerPage !== 10) {
            next.per_page = nextPerPage;
        }
        if (overrides.page && overrides.page > 1) {
            next.page = overrides.page;
        }

        router.get(adminCakesIndex.url({ query: next }), {}, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const visitPageUrl = (url: string | null) => {
        if (!url) {
            return;
        }
        router.get(url, {}, { preserveState: true, preserveScroll: true });
    };

    const totalGalleryCount = existingImages.length + pendingUploads.length;

    const openCreateCake = () => {
        setEditingCake(null);
        cakeForm.clearErrors();
        cakeForm.setData({
            category_id: allCategories[0] ? String(allCategories[0].id) : '',
            name: '',
            price: '',
            original_price: '',
            size: 'Diameter 18 cm',
            servings: '8–10 potong',
            description: '',
            ingredients: '',
            badge: '',
            rating: '4.9',
            is_active: true,
            sort_order: String(cakes.total + 1),
            image_url: '',
        });
        setExistingImages([]);
        setPendingUploads([]);
        setCakeModalOpen(true);
    };

    const openEditCake = (cake: CakeProduct) => {
        setEditingCake(cake);
        cakeForm.clearErrors();
        cakeForm.setData({
            category_id: cake.categoryId ? String(cake.categoryId) : '',
            name: cake.name,
            price: String(cake.price),
            original_price: cake.originalPrice
                ? String(cake.originalPrice)
                : '',
            size: cake.size,
            servings: cake.servings,
            description: cake.description,
            ingredients: cake.ingredients.join(', '),
            badge: cake.badge ?? '',
            rating: String(cake.rating),
            is_active: cake.isActive ?? true,
            sort_order: String(cake.sortOrder ?? 0),
            image_url: '',
        });
        setExistingImages(
            cake.images && cake.images.length > 0 ? cake.images : [cake.image],
        );
        setPendingUploads([]);
        setCakeModalOpen(true);
    };

    const handleMultiImageSelect = async (
        e: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const selectedFiles = Array.from(e.target.files ?? []);
        e.target.value = '';

        if (selectedFiles.length === 0) {
            return;
        }

        const remainingSlots = MAX_GALLERY_IMAGES - totalGalleryCount;
        if (remainingSlots <= 0) {
            toast.error(`Maksimal ${MAX_GALLERY_IMAGES} foto per produk kue.`);
            return;
        }

        const filesToProcess = selectedFiles.slice(0, remainingSlots);
        if (selectedFiles.length > remainingSlots) {
            toast.info(
                `Hanya ${remainingSlots} foto pertama yang ditambahkan (maks. ${MAX_GALLERY_IMAGES} foto).`,
            );
        }

        setCompressing(true);
        try {
            const results = await Promise.all(
                filesToProcess.map((file) =>
                    compressImageFile(file, 1200, 0.82),
                ),
            );

            const totalOriginal = results.reduce(
                (sum, r) => sum + r.originalSize,
                0,
            );
            const totalCompressed = results.reduce(
                (sum, r) => sum + r.compressedSize,
                0,
            );

            setPendingUploads((prev) => [
                ...prev,
                ...results.map((res, idx) => ({
                    id: `upload-${Date.now()}-${idx}`,
                    ...res,
                })),
            ]);

            toast.success(
                `${results.length} foto dikompresi: ${formatFileSize(totalOriginal)} → ${formatFileSize(totalCompressed)}`,
            );
        } catch {
            toast.error('Sebagian gambar gagal dikompresi.');
        } finally {
            setCompressing(false);
        }
    };

    const removeExistingImage = (url: string) => {
        setExistingImages((prev) => prev.filter((item) => item !== url));
    };

    const promoteExistingToPrimary = (url: string) => {
        setExistingImages((prev) => [
            url,
            ...prev.filter((item) => item !== url),
        ]);
    };

    const removePendingUpload = (id: string) => {
        setPendingUploads((prev) => prev.filter((item) => item.id !== id));
    };

    const addImageUrlToGallery = () => {
        const trimmed = cakeForm.data.image_url.trim();
        if (!trimmed) {
            return;
        }
        if (totalGalleryCount >= MAX_GALLERY_IMAGES) {
            toast.error(`Maksimal ${MAX_GALLERY_IMAGES} foto per produk kue.`);
            return;
        }
        if (!existingImages.includes(trimmed)) {
            setExistingImages((prev) => [...prev, trimmed]);
        }
        cakeForm.setData('image_url', '');
    };

    const submitCake = (e: React.FormEvent) => {
        e.preventDefault();

        const payload = {
            category_id: cakeForm.data.category_id,
            name: cakeForm.data.name,
            price: cakeForm.data.price,
            original_price: cakeForm.data.original_price || null,
            size: cakeForm.data.size,
            servings: cakeForm.data.servings,
            description: cakeForm.data.description,
            ingredients: cakeForm.data.ingredients,
            badge: cakeForm.data.badge || null,
            rating: cakeForm.data.rating,
            is_active: cakeForm.data.is_active ? 1 : 0,
            sort_order: cakeForm.data.sort_order || 0,
            existing_images: existingImages,
            image_files: pendingUploads.map((item) => item.file),
            ...(cakeForm.data.image_url.trim()
                ? { image_url: cakeForm.data.image_url.trim() }
                : {}),
        };

        if (editingCake) {
            router.post(
                updateCake.url(Number(editingCake.id)),
                { ...payload, _method: 'put' },
                {
                    forceFormData: true,
                    preserveScroll: true,
                    onSuccess: () => {
                        setCakeModalOpen(false);
                        toast.success('Produk kue berhasil diperbarui.');
                    },
                    onError: () => {
                        toast.error('Periksa kembali data produk kue.');
                    },
                },
            );
        } else {
            router.post(storeCake.url(), payload, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setCakeModalOpen(false);
                    toast.success('Produk kue baru berhasil ditambahkan.');
                },
                onError: () => {
                    toast.error('Periksa kembali data produk kue.');
                },
            });
        }
    };

    const handleDeleteCake = (cake: CakeProduct) => {
        if (!window.confirm(`Hapus kue "${cake.name}" dari katalog?`)) {
            return;
        }
        router.delete(destroyCake.url(Number(cake.id)), {
            preserveScroll: true,
            onSuccess: () => toast.success(`"${cake.name}" berhasil dihapus.`),
        });
    };

    const openCreateCategory = () => {
        setEditingCategory(null);
        categoryForm.clearErrors();
        categoryForm.setData({
            name: '',
            sort_order: String(categories.total + 1),
            is_active: true,
        });
        setCategoryModalOpen(true);
    };

    const openEditCategory = (category: CategoryItem) => {
        setEditingCategory(category);
        categoryForm.clearErrors();
        categoryForm.setData({
            name: category.name,
            sort_order: String(category.sortOrder),
            is_active: category.isActive,
        });
        setCategoryModalOpen(true);
    };

    const submitCategory = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingCategory) {
            categoryForm.put(updateCategory.url(editingCategory.id), {
                preserveScroll: true,
                onSuccess: () => {
                    setCategoryModalOpen(false);
                    toast.success('Kategori berhasil diperbarui.');
                },
            });
        } else {
            categoryForm.post(storeCategory.url(), {
                preserveScroll: true,
                onSuccess: () => {
                    setCategoryModalOpen(false);
                    toast.success('Kategori baru berhasil ditambahkan.');
                },
            });
        }
    };

    const handleDeleteCategory = (category: CategoryItem) => {
        if (category.cakesCount > 0) {
            toast.error(
                'Kategori masih memiliki produk kue. Pindahkan atau hapus kuenya terlebih dahulu.',
            );
            return;
        }
        if (!window.confirm(`Hapus kategori "${category.name}"?`)) {
            return;
        }
        router.delete(destroyCategory.url(category.id), {
            preserveScroll: true,
            onSuccess: () =>
                toast.success(`Kategori "${category.name}" dihapus.`),
            onError: (errors) => {
                if (errors.category) {
                    toast.error(errors.category);
                }
            },
        });
    };

    return (
        <>
            <Head title="Kelola Katalog Kue" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="font-serif text-3xl font-semibold tracking-tight">
                            Katalog Kue & Kategori
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola daftar kue, harga, galeri multi-foto
                            (otomatis terkompresi WebP), serta kategori toko.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {activeTab === 'cakes' ? (
                            <Button
                                type="button"
                                onClick={openCreateCake}
                                disabled={allCategories.length === 0}
                            >
                                <Plus className="mr-1.5 h-4 w-4" />
                                Tambah Kue Baru
                            </Button>
                        ) : (
                            <Button type="button" onClick={openCreateCategory}>
                                <Plus className="mr-1.5 h-4 w-4" />
                                Tambah Kategori
                            </Button>
                        )}
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 border-b border-border pb-3">
                    <button
                        type="button"
                        onClick={() => setActiveTab('cakes')}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                            activeTab === 'cakes'
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                        }`}
                    >
                        <CakeSlice className="h-4 w-4" />
                        Produk Kue ({cakes.total})
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('categories')}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                            activeTab === 'categories'
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                        }`}
                    >
                        <Tags className="h-4 w-4" />
                        Kategori ({categories.total})
                    </button>
                </div>

                {activeTab === 'cakes' ? (
                    <div className="flex flex-col gap-4">
                        {/* Filter Bar */}
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div className="flex flex-1 flex-col gap-3 sm:flex-row">
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        navigateWithFilters({
                                            search: searchQuery.trim(),
                                            page: 1,
                                        });
                                    }}
                                    className="relative flex-1 sm:max-w-xs"
                                >
                                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        value={searchQuery}
                                        onChange={(e) =>
                                            setSearchQuery(e.target.value)
                                        }
                                        placeholder="Cari nama kue lalu Enter..."
                                        className="pl-9"
                                    />
                                </form>
                                <select
                                    value={filters.categoryId}
                                    onChange={(e) =>
                                        navigateWithFilters({
                                            category_id: e.target.value,
                                            page: 1,
                                        })
                                    }
                                    aria-label="Filter kategori"
                                    className="h-9 cursor-pointer rounded-md border border-input bg-background px-3 text-sm"
                                >
                                    <option value="all">Semua Kategori</option>
                                    {allCategories.map((cat) => (
                                        <option
                                            key={cat.id}
                                            value={String(cat.id)}
                                        >
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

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

                        {/* Cakes Table */}
                        <div className="overflow-hidden rounded-xl border border-border bg-card">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                        <tr>
                                            <th className="px-4 py-3 font-medium">
                                                Produk
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Kategori
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Harga
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Dilihat
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Status
                                            </th>
                                            <th className="px-4 py-3 text-right font-medium">
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {cakes.data.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={6}
                                                    className="px-4 py-10 text-center text-muted-foreground"
                                                >
                                                    Belum ada produk kue yang
                                                    cocok.
                                                </td>
                                            </tr>
                                        ) : (
                                            cakes.data.map((cake) => {
                                                const photoCount =
                                                    cake.images?.length ?? 1;
                                                return (
                                                    <tr
                                                        key={cake.id}
                                                        className="hover:bg-muted/25"
                                                    >
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center gap-3">
                                                                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                                                                    <ShimmerImage
                                                                        src={
                                                                            cake.image
                                                                        }
                                                                        alt={
                                                                            cake.name
                                                                        }
                                                                    />
                                                                    {photoCount >
                                                                        1 && (
                                                                        <span className="absolute right-0.5 bottom-0.5 rounded bg-espresso/85 px-1 text-[9px] font-bold text-cream">
                                                                            +
                                                                            {photoCount -
                                                                                1}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    <div className="font-semibold">
                                                                        {
                                                                            cake.name
                                                                        }
                                                                    </div>
                                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                                        <span>
                                                                            {
                                                                                cake.size
                                                                            }
                                                                        </span>
                                                                        {cake.badge && (
                                                                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                                                                                {
                                                                                    cake.badge
                                                                                }
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-muted-foreground">
                                                            {cake.category}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="font-semibold">
                                                                {formatRupiah(
                                                                    cake.price,
                                                                )}
                                                            </div>
                                                            {cake.originalPrice && (
                                                                <div className="text-xs text-muted-foreground line-through">
                                                                    {formatRupiah(
                                                                        cake.originalPrice,
                                                                    )}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 text-muted-foreground">
                                                            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                                                                <Eye className="h-3.5 w-3.5 text-caramel" />
                                                                {formatViewCount(
                                                                    cake.viewsCount ??
                                                                        0,
                                                                )}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <span
                                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                                    cake.isActive
                                                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                                        : 'bg-muted text-muted-foreground'
                                                                }`}
                                                            >
                                                                {cake.isActive
                                                                    ? 'Tampil'
                                                                    : 'Disembunyikan'}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3 text-right">
                                                            <div className="inline-flex items-center gap-1.5">
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={() =>
                                                                        openEditCake(
                                                                            cake,
                                                                        )
                                                                    }
                                                                >
                                                                    <Pencil className="h-3.5 w-3.5" />
                                                                </Button>
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={() =>
                                                                        handleDeleteCake(
                                                                            cake,
                                                                        )
                                                                    }
                                                                    className="text-destructive hover:text-destructive"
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

                        {/* Cakes Pagination */}
                        {cakes.total > 0 && (
                            <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3 sm:flex-row">
                                <span className="text-xs text-muted-foreground">
                                    Menampilkan{' '}
                                    <strong className="text-foreground">
                                        {cakes.from ?? 0}–{cakes.to ?? 0}
                                    </strong>{' '}
                                    dari{' '}
                                    <strong className="text-foreground">
                                        {cakes.total}
                                    </strong>{' '}
                                    produk (Halaman {cakes.currentPage} dari{' '}
                                    {cakes.lastPage})
                                </span>

                                {cakes.lastPage > 1 && (
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={!cakes.prevPageUrl}
                                            onClick={() =>
                                                visitPageUrl(cakes.prevPageUrl)
                                            }
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </Button>

                                        {cakes.links
                                            .slice(1, -1)
                                            .map((link, idx) => (
                                                <Button
                                                    key={`cake-page-${link.label}-${idx}`}
                                                    type="button"
                                                    size="sm"
                                                    variant={
                                                        link.active
                                                            ? 'default'
                                                            : 'outline'
                                                    }
                                                    disabled={!link.url}
                                                    onClick={() =>
                                                        visitPageUrl(link.url)
                                                    }
                                                    className="min-w-8 px-2.5"
                                                >
                                                    {link.label}
                                                </Button>
                                            ))}

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={!cakes.nextPageUrl}
                                            onClick={() =>
                                                visitPageUrl(cakes.nextPageUrl)
                                            }
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ) : (
                    /* Categories Table */
                    <div className="flex flex-col gap-4">
                        <div className="overflow-hidden rounded-xl border border-border bg-card">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">
                                            Nama Kategori
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Jumlah Kue
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Urutan
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Status
                                        </th>
                                        <th className="px-4 py-3 text-right font-medium">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {categories.data.map((category) => (
                                        <tr
                                            key={category.id}
                                            className="hover:bg-muted/25"
                                        >
                                            <td className="px-4 py-3 font-semibold">
                                                {category.name}
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {category.cakesCount} produk
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {category.sortOrder}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                        category.isActive
                                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                            : 'bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {category.isActive
                                                        ? 'Aktif'
                                                        : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            openEditCategory(
                                                                category,
                                                            )
                                                        }
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleDeleteCategory(
                                                                category,
                                                            )
                                                        }
                                                        className="text-destructive hover:text-destructive"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Categories Pagination */}
                        {categories.total > 0 && (
                            <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3 sm:flex-row">
                                <span className="text-xs text-muted-foreground">
                                    Menampilkan{' '}
                                    <strong className="text-foreground">
                                        {categories.from ?? 0}–
                                        {categories.to ?? 0}
                                    </strong>{' '}
                                    dari{' '}
                                    <strong className="text-foreground">
                                        {categories.total}
                                    </strong>{' '}
                                    kategori (Halaman {categories.currentPage}{' '}
                                    dari {categories.lastPage})
                                </span>

                                {categories.lastPage > 1 && (
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={!categories.prevPageUrl}
                                            onClick={() =>
                                                visitPageUrl(
                                                    categories.prevPageUrl,
                                                )
                                            }
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </Button>

                                        {categories.links
                                            .slice(1, -1)
                                            .map((link, idx) => (
                                                <Button
                                                    key={`cat-page-${link.label}-${idx}`}
                                                    type="button"
                                                    size="sm"
                                                    variant={
                                                        link.active
                                                            ? 'default'
                                                            : 'outline'
                                                    }
                                                    disabled={!link.url}
                                                    onClick={() =>
                                                        visitPageUrl(link.url)
                                                    }
                                                    className="min-w-8 px-2.5"
                                                >
                                                    {link.label}
                                                </Button>
                                            ))}

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={!categories.nextPageUrl}
                                            onClick={() =>
                                                visitPageUrl(
                                                    categories.nextPageUrl,
                                                )
                                            }
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Cake Create/Edit Modal */}
            <Dialog open={cakeModalOpen} onOpenChange={setCakeModalOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editingCake
                                ? 'Edit Produk Kue'
                                : 'Tambah Produk Kue Baru'}
                        </DialogTitle>
                        <DialogDescription>
                            Anda dapat mengunggah hingga {MAX_GALLERY_IMAGES}{' '}
                            foto kue. Semua foto otomatis dikompresi ke format
                            WebP hemat memori.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={submitCake}
                        className="mt-2 flex flex-col gap-4"
                    >
                        {/* Multi-Image Gallery Manager */}
                        <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/30 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label className="flex items-center gap-1.5 text-sm font-semibold">
                                    <Images className="h-4 w-4 text-caramel" />
                                    Galeri Foto Kue ({totalGalleryCount}/
                                    {MAX_GALLERY_IMAGES})
                                </Label>

                                <label
                                    htmlFor="cake-image-files"
                                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent ${
                                        totalGalleryCount >=
                                            MAX_GALLERY_IMAGES || compressing
                                            ? 'pointer-events-none opacity-50'
                                            : ''
                                    }`}
                                >
                                    {compressing ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                        <Upload className="h-3.5 w-3.5" />
                                    )}
                                    <span>
                                        {compressing
                                            ? 'Mengompresi...'
                                            : 'Upload Foto (Bisa Banyak)'}
                                    </span>
                                </label>
                                <input
                                    id="cake-image-files"
                                    type="file"
                                    multiple
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleMultiImageSelect}
                                    className="hidden"
                                />
                            </div>

                            {/* Gallery Preview Grid */}
                            {totalGalleryCount > 0 ? (
                                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                                    {existingImages.map((url, index) => (
                                        <div
                                            key={url}
                                            className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-background"
                                        >
                                            <ShimmerImage
                                                src={url}
                                                alt={`Foto ${index + 1}`}
                                            />
                                            {index === 0 ? (
                                                <span className="absolute top-1.5 left-1.5 rounded-full bg-espresso/90 px-2 py-0.5 text-[10px] font-semibold text-cream">
                                                    Utama
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        promoteExistingToPrimary(
                                                            url,
                                                        )
                                                    }
                                                    title="Jadikan foto utama"
                                                    className="absolute top-1.5 left-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/90 text-espresso opacity-0 shadow-xs transition-opacity group-hover:opacity-100 hover:bg-caramel hover:text-white"
                                                >
                                                    <Star className="h-3 w-3" />
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeExistingImage(url)
                                                }
                                                aria-label="Hapus foto"
                                                className="absolute top-1.5 right-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-red-600"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ))}

                                    {pendingUploads.map((item, idx) => (
                                        <div
                                            key={item.id}
                                            className="relative aspect-square overflow-hidden rounded-xl border-2 border-caramel/60 bg-background"
                                        >
                                            <img
                                                src={item.previewUrl}
                                                alt={`Upload baru ${idx + 1}`}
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
                                                    removePendingUpload(item.id)
                                                }
                                                aria-label="Batalkan upload foto"
                                                className="absolute top-1.5 right-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-red-600"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="rounded-lg border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
                                    Belum ada foto dipilih. Klik tombol Upload
                                    Foto di atas (maksimal {MAX_GALLERY_IMAGES}{' '}
                                    gambar).
                                </p>
                            )}

                            {/* Optional URL Input */}
                            <div className="flex gap-2">
                                <Input
                                    value={cakeForm.data.image_url}
                                    onChange={(e) =>
                                        cakeForm.setData(
                                            'image_url',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Atau tambahkan URL gambar (/images/cakes/...)"
                                    className="text-xs"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={addImageUrlToGallery}
                                    disabled={
                                        !cakeForm.data.image_url.trim() ||
                                        totalGalleryCount >= MAX_GALLERY_IMAGES
                                    }
                                >
                                    Tambah URL
                                </Button>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="cake-name">Nama Kue *</Label>
                                <Input
                                    id="cake-name"
                                    required
                                    value={cakeForm.data.name}
                                    onChange={(e) =>
                                        cakeForm.setData('name', e.target.value)
                                    }
                                    placeholder="Contoh: Strawberry Shortcake"
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="cake-category">
                                    Kategori *
                                </Label>
                                <select
                                    id="cake-category"
                                    required
                                    value={cakeForm.data.category_id}
                                    onChange={(e) =>
                                        cakeForm.setData(
                                            'category_id',
                                            e.target.value,
                                        )
                                    }
                                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                >
                                    {allCategories.map((cat) => (
                                        <option
                                            key={cat.id}
                                            value={String(cat.id)}
                                        >
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="cake-price">
                                    Harga Jual (Rp) *
                                </Label>
                                <Input
                                    id="cake-price"
                                    type="number"
                                    min={0}
                                    required
                                    value={cakeForm.data.price}
                                    onChange={(e) =>
                                        cakeForm.setData(
                                            'price',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="385000"
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="cake-original-price">
                                    Harga Coret / Sebelum Diskon (Opsional)
                                </Label>
                                <Input
                                    id="cake-original-price"
                                    type="number"
                                    min={0}
                                    value={cakeForm.data.original_price}
                                    onChange={(e) =>
                                        cakeForm.setData(
                                            'original_price',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="420000"
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="cake-size">Ukuran *</Label>
                                <Input
                                    id="cake-size"
                                    required
                                    value={cakeForm.data.size}
                                    onChange={(e) =>
                                        cakeForm.setData('size', e.target.value)
                                    }
                                    placeholder="Diameter 18 cm"
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="cake-servings">Porsi *</Label>
                                <Input
                                    id="cake-servings"
                                    required
                                    value={cakeForm.data.servings}
                                    onChange={(e) =>
                                        cakeForm.setData(
                                            'servings',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="8–10 potong"
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="cake-badge">Badge</Label>
                                <select
                                    id="cake-badge"
                                    value={cakeForm.data.badge}
                                    onChange={(e) =>
                                        cakeForm.setData(
                                            'badge',
                                            e.target.value as '' | CakeBadge,
                                        )
                                    }
                                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                >
                                    {BADGE_OPTIONS.map((opt) => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="cake-rating">
                                    Rating (1–5)
                                </Label>
                                <Input
                                    id="cake-rating"
                                    type="number"
                                    step="0.1"
                                    min={1}
                                    max={5}
                                    required
                                    value={cakeForm.data.rating}
                                    onChange={(e) =>
                                        cakeForm.setData(
                                            'rating',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="cake-sort">Urutan Tampil</Label>
                                <Input
                                    id="cake-sort"
                                    type="number"
                                    min={0}
                                    value={cakeForm.data.sort_order}
                                    onChange={(e) =>
                                        cakeForm.setData(
                                            'sort_order',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="cake-ingredients">
                                Bahan Utama (pisahkan dengan koma)
                            </Label>
                            <Input
                                id="cake-ingredients"
                                value={cakeForm.data.ingredients}
                                onChange={(e) =>
                                    cakeForm.setData(
                                        'ingredients',
                                        e.target.value,
                                    )
                                }
                                placeholder="Madagascar Vanilla, Fresh Strawberry, Chantilly Cream"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="cake-description">
                                Deskripsi Kue *
                            </Label>
                            <textarea
                                id="cake-description"
                                rows={3}
                                required
                                value={cakeForm.data.description}
                                onChange={(e) =>
                                    cakeForm.setData(
                                        'description',
                                        e.target.value,
                                    )
                                }
                                placeholder="Ceritakan rasa dan tekstur kue ini..."
                                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                            />
                        </div>

                        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                            <input
                                type="checkbox"
                                checked={cakeForm.data.is_active}
                                onChange={(e) =>
                                    cakeForm.setData(
                                        'is_active',
                                        e.target.checked,
                                    )
                                }
                                className="h-4 w-4 rounded border-input"
                            />
                            <span>Tampilkan kue ini di halaman katalog</span>
                        </label>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCakeModalOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={compressing}>
                                {editingCake
                                    ? 'Simpan Perubahan'
                                    : 'Tambah Kue'}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Category Create/Edit Modal */}
            <Dialog
                open={categoryModalOpen}
                onOpenChange={setCategoryModalOpen}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editingCategory
                                ? 'Edit Kategori'
                                : 'Tambah Kategori Baru'}
                        </DialogTitle>
                        <DialogDescription>
                            Kategori digunakan untuk mengelompokkan produk kue
                            di halaman katalog.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={submitCategory}
                        className="mt-2 flex flex-col gap-4"
                    >
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="cat-name">Nama Kategori *</Label>
                            <Input
                                id="cat-name"
                                required
                                value={categoryForm.data.name}
                                onChange={(e) =>
                                    categoryForm.setData('name', e.target.value)
                                }
                                placeholder="Contoh: Custom Cake"
                            />
                            {categoryForm.errors.name && (
                                <p className="text-xs text-destructive">
                                    {categoryForm.errors.name}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="cat-sort">Urutan Tampil</Label>
                            <Input
                                id="cat-sort"
                                type="number"
                                min={0}
                                value={categoryForm.data.sort_order}
                                onChange={(e) =>
                                    categoryForm.setData(
                                        'sort_order',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>

                        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                            <input
                                type="checkbox"
                                checked={categoryForm.data.is_active}
                                onChange={(e) =>
                                    categoryForm.setData(
                                        'is_active',
                                        e.target.checked,
                                    )
                                }
                                className="h-4 w-4 rounded border-input"
                            />
                            <span>Tampilkan kategori di halaman depan</span>
                        </label>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCategoryModalOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={categoryForm.processing}
                            >
                                Simpan
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

AdminCakesIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Katalog Kue', href: adminCakesIndex() },
    ],
};
