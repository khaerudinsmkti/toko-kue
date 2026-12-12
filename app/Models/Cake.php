<?php

namespace App\Models;

use Database\Factories\CakeFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Cake extends Model
{
    /** @use HasFactory<CakeFactory> */
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'price',
        'original_price',
        'size',
        'servings',
        'description',
        'ingredients',
        'image',
        'images',
        'badge',
        'rating',
        'views_count',
        'is_active',
        'sort_order',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'original_price' => 'integer',
            'ingredients' => 'array',
            'images' => 'array',
            'rating' => 'float',
            'views_count' => 'integer',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * Get the ordered list of gallery images, ensuring at least the primary image is included.
     *
     * @return list<string>
     */
    public function galleryImages(): array
    {
        $gallery = collect($this->images ?? [])
            ->filter(fn (mixed $item): bool => is_string($item) && trim($item) !== '')
            ->values();

        if ($gallery->isEmpty() && $this->image !== '') {
            return [$this->image];
        }

        return $gallery->unique()->values()->all();
    }

    /**
     * Format this cake for the storefront frontend.
     *
     * @return array<string, mixed>
     */
    public function toStorefrontArray(): array
    {
        $gallery = $this->galleryImages();

        return [
            'id' => (string) $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'categoryId' => $this->category_id,
            'category' => $this->category?->name ?? 'Whole Cake',
            'price' => $this->price,
            'originalPrice' => $this->original_price,
            'size' => $this->size,
            'servings' => $this->servings,
            'description' => $this->description,
            'ingredients' => $this->ingredients ?? [],
            'image' => $gallery[0] ?? $this->image,
            'images' => $gallery,
            'badge' => $this->badge,
            'rating' => $this->rating,
            'viewsCount' => $this->views_count,
            'isActive' => $this->is_active,
            'sortOrder' => $this->sort_order,
        ];
    }
}
