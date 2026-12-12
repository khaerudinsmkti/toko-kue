<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCakeRequest;
use App\Http\Requests\Admin\UpdateCakeRequest;
use App\Models\Cake;
use App\Models\Category;
use App\Services\ImageCompressionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CakeController extends Controller
{
    public function __construct(
        private readonly ImageCompressionService $imageCompressor,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $categoryId = (string) $request->query('category_id', 'all');

        $perPage = (int) $request->query('per_page', 10);
        if (! in_array($perPage, [10, 25, 50], true)) {
            $perPage = 10;
        }

        $allCategories = Category::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (Category $category): array => [
                'id' => $category->id,
                'name' => $category->name,
            ])
            ->values()
            ->all();

        $categoriesPaginator = Category::query()
            ->withCount('cakes')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->paginate($perPage, ['*'], 'cat_page')
            ->withQueryString()
            ->through(fn (Category $category): array => [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
                'sortOrder' => $category->sort_order,
                'isActive' => $category->is_active,
                'cakesCount' => $category->cakes_count,
            ]);

        $cakesQuery = Cake::query()->with('category:id,name');

        if ($categoryId !== 'all' && ctype_digit($categoryId)) {
            $cakesQuery->where('category_id', (int) $categoryId);
        }

        if ($search !== '') {
            $cakesQuery->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhereHas('category', fn ($cat) => $cat->where('name', 'like', "%{$search}%"));
            });
        }

        $cakesPaginator = $cakesQuery
            ->orderBy('sort_order')
            ->orderBy('id')
            ->paginate($perPage, ['*'], 'page')
            ->withQueryString()
            ->through(fn (Cake $cake): array => $cake->toStorefrontArray());

        return Inertia::render('admin/cakes/index', [
            'allCategories' => $allCategories,
            'categories' => $this->formatPaginator($categoriesPaginator),
            'cakes' => $this->formatPaginator($cakesPaginator),
            'filters' => [
                'search' => $search,
                'categoryId' => $categoryId,
                'perPage' => $perPage,
            ],
        ]);
    }

    public function store(StoreCakeRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $gallery = collect($validated['existing_images'] ?? [])
            ->filter(fn (mixed $url): bool => is_string($url) && trim($url) !== '')
            ->values()
            ->all();

        foreach ($this->collectUploadedImages($request) as $file) {
            $gallery[] = $this->imageCompressor->storeCompressed($file, 'cakes');
        }

        if ($gallery === [] && ! empty($validated['image_url'])) {
            $gallery[] = $validated['image_url'];
        }

        if ($gallery === []) {
            $gallery[] = '/images/cakes/strawberry-shortcake.jpg';
        }

        $gallery = array_values(array_unique(array_slice($gallery, 0, 6)));

        Cake::query()->create([
            'category_id' => $validated['category_id'],
            'name' => $validated['name'],
            'slug' => $this->generateUniqueSlug($validated['name']),
            'price' => $validated['price'],
            'original_price' => $validated['original_price'] ?? null,
            'size' => $validated['size'],
            'servings' => $validated['servings'],
            'description' => $validated['description'],
            'ingredients' => $this->parseIngredients($validated['ingredients'] ?? ''),
            'image' => $gallery[0],
            'images' => $gallery,
            'badge' => ($validated['badge'] ?? null) ?: null,
            'rating' => $validated['rating'],
            'is_active' => $validated['is_active'],
            'sort_order' => $validated['sort_order'] ?? 0,
        ]);

        return back();
    }

    public function update(UpdateCakeRequest $request, Cake $cake): RedirectResponse
    {
        $validated = $request->validated();

        $previousImages = $cake->galleryImages();
        $keptImages = $request->has('existing_images')
            ? collect($validated['existing_images'] ?? [])
                ->filter(fn (mixed $url): bool => is_string($url) && trim($url) !== '')
                ->values()
                ->all()
            : $previousImages;

        $uploadedImages = [];
        foreach ($this->collectUploadedImages($request) as $file) {
            $uploadedImages[] = $this->imageCompressor->storeCompressed($file, 'cakes');
        }

        $gallery = array_merge($keptImages, $uploadedImages);

        if ($gallery === [] && ! empty($validated['image_url'])) {
            $gallery[] = $validated['image_url'];
        }

        if ($gallery === []) {
            $gallery = [$cake->image];
        }

        $gallery = array_values(array_unique(array_slice($gallery, 0, 6)));

        foreach ($previousImages as $oldUrl) {
            if (! in_array($oldUrl, $gallery, true)) {
                $this->imageCompressor->deleteIfLocal($oldUrl, 'cakes');
            }
        }

        $slug = $cake->name !== $validated['name']
            ? $this->generateUniqueSlug($validated['name'], $cake->id)
            : $cake->slug;

        $cake->update([
            'category_id' => $validated['category_id'],
            'name' => $validated['name'],
            'slug' => $slug,
            'price' => $validated['price'],
            'original_price' => $validated['original_price'] ?? null,
            'size' => $validated['size'],
            'servings' => $validated['servings'],
            'description' => $validated['description'],
            'ingredients' => $this->parseIngredients($validated['ingredients'] ?? ''),
            'image' => $gallery[0],
            'images' => $gallery,
            'badge' => ($validated['badge'] ?? null) ?: null,
            'rating' => $validated['rating'],
            'is_active' => $validated['is_active'],
            'sort_order' => $validated['sort_order'] ?? 0,
        ]);

        return back();
    }

    public function destroy(Cake $cake): RedirectResponse
    {
        foreach ($cake->galleryImages() as $imageUrl) {
            $this->imageCompressor->deleteIfLocal($imageUrl, 'cakes');
        }

        $cake->delete();

        return back();
    }

    /**
     * @param  LengthAwarePaginator<int, array<string, mixed>>  $paginator
     * @return array<string, mixed>
     */
    private function formatPaginator(LengthAwarePaginator $paginator): array
    {
        return [
            'data' => $paginator->items(),
            'currentPage' => $paginator->currentPage(),
            'lastPage' => $paginator->lastPage(),
            'perPage' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
            'prevPageUrl' => $paginator->previousPageUrl(),
            'nextPageUrl' => $paginator->nextPageUrl(),
            'links' => collect($paginator->linkCollection())->map(fn (array $link): array => [
                'url' => $link['url'],
                'label' => $link['label'],
                'active' => (bool) $link['active'],
            ])->values()->all(),
        ];
    }

    /**
     * Collect uploaded files from both `image_files[]` and legacy single `image_file`.
     *
     * @return list<UploadedFile>
     */
    private function collectUploadedImages(StoreCakeRequest|UpdateCakeRequest $request): array
    {
        $files = [];

        if ($request->hasFile('image_files')) {
            foreach ((array) $request->file('image_files') as $file) {
                if ($file instanceof UploadedFile) {
                    $files[] = $file;
                }
            }
        }

        if ($request->hasFile('image_file')) {
            $single = $request->file('image_file');
            if ($single instanceof UploadedFile) {
                $files[] = $single;
            }
        }

        return $files;
    }

    /**
     * @return list<string>
     */
    private function parseIngredients(string $raw): array
    {
        return collect(explode(',', $raw))
            ->map(fn (string $item): string => trim($item))
            ->filter(fn (string $item): bool => $item !== '')
            ->values()
            ->all();
    }

    private function generateUniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $base = Str::slug($name) ?: 'cake';
        $slug = $base;
        $counter = 2;

        while (
            Cake::query()
                ->where('slug', $slug)
                ->when($ignoreId !== null, fn ($query) => $query->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
