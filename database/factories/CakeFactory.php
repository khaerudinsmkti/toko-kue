<?php

namespace Database\Factories;

use App\Models\Cake;
use App\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Cake>
 */
class CakeFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->words(3, true).' Cake';

        return [
            'category_id' => Category::factory(),
            'name' => Str::title($name),
            'slug' => Str::slug($name).'-'.fake()->unique()->numberBetween(10, 9999),
            'price' => fake()->numberBetween(150000, 650000),
            'original_price' => null,
            'size' => 'Diameter 18 cm',
            'servings' => '8–10 potong',
            'description' => fake()->sentence(16),
            'ingredients' => ['French Butter', 'Belgian Chocolate', 'Vanilla Bean'],
            'image' => '/images/cakes/strawberry-shortcake.jpg',
            'badge' => fake()->randomElement([null, 'Best Seller', 'Signature', 'Baru', 'Favorit']),
            'rating' => 4.9,
            'is_active' => true,
            'sort_order' => 0,
        ];
    }
}
