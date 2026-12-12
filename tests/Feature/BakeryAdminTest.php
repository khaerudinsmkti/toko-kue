<?php

use App\Models\Cake;
use App\Models\Category;
use App\Models\Order;
use App\Models\StoreSetting;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('storefront displays active cakes, categories, and store settings', function () {
    $activeCategory = Category::factory()->create(['name' => 'Whole Cake', 'is_active' => true]);
    $inactiveCategory = Category::factory()->create(['name' => 'Arsip', 'is_active' => false]);

    $visibleCake = Cake::factory()->create([
        'category_id' => $activeCategory->id,
        'name' => 'Strawberry Shortcake',
        'is_active' => true,
    ]);

    Cake::factory()->create([
        'category_id' => $activeCategory->id,
        'name' => 'Hidden Cake',
        'is_active' => false,
    ]);

    Cake::factory()->create([
        'category_id' => $inactiveCategory->id,
        'name' => 'Archived Category Cake',
        'is_active' => true,
    ]);

    $response = $this->get(route('home'));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('welcome')
        ->where('categories', ['Whole Cake'])
        ->has('cakes', 1)
        ->where('cakes.0.name', $visibleCake->name)
        ->has('storeSettings.bankAccounts')
    );
});

test('guests cannot access admin bakery routes', function () {
    $this->get(route('admin.cakes.index'))->assertRedirect(route('login'));
    $this->get(route('admin.store-settings.edit'))->assertRedirect(route('login'));
    $this->post(route('admin.cakes.store'), [])->assertRedirect(route('login'));
});

test('authenticated admin can create, update, and delete a cake', function () {
    Storage::fake('public');

    $user = User::factory()->create();
    $category = Category::factory()->create(['name' => 'Patisserie']);

    $this->actingAs($user)
        ->post(route('admin.cakes.store'), [
            'category_id' => $category->id,
            'name' => 'Pistachio Raspberry Tart',
            'price' => 275000,
            'original_price' => 310000,
            'size' => 'Diameter 16 cm',
            'servings' => '6 potong',
            'description' => 'Tart pistachio lembut dengan raspberry segar.',
            'ingredients' => 'Sicilian Pistachio, Fresh Raspberry, French Butter',
            'badge' => 'Baru',
            'rating' => 4.9,
            'is_active' => true,
            'sort_order' => 1,
            'image_file' => UploadedFile::fake()->image('pistachio.jpg'),
        ])
        ->assertRedirect();

    $cake = Cake::query()->where('name', 'Pistachio Raspberry Tart')->first();
    expect($cake)->not->toBeNull();
    expect($cake->price)->toBe(275000);
    expect($cake->ingredients)->toBe(['Sicilian Pistachio', 'Fresh Raspberry', 'French Butter']);
    expect($cake->image)->toStartWith('/storage/cakes/');

    $this->actingAs($user)
        ->put(route('admin.cakes.update', $cake), [
            'category_id' => $category->id,
            'name' => 'Pistachio Raspberry Tart Deluxe',
            'price' => 295000,
            'original_price' => null,
            'size' => 'Diameter 18 cm',
            'servings' => '8 potong',
            'description' => 'Versi deluxe dengan krim lebih lembut.',
            'ingredients' => 'Sicilian Pistachio, Raspberry',
            'badge' => 'Signature',
            'rating' => 5.0,
            'is_active' => false,
            'sort_order' => 2,
        ])
        ->assertRedirect();

    $cake->refresh();
    expect($cake->name)->toBe('Pistachio Raspberry Tart Deluxe');
    expect($cake->price)->toBe(295000);
    expect($cake->is_active)->toBeFalse();

    $this->actingAs($user)
        ->delete(route('admin.cakes.destroy', $cake))
        ->assertRedirect();

    expect(Cake::query()->whereKey($cake->id)->exists())->toBeFalse();
});

test('authenticated admin can manage categories and cannot delete category with cakes', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('admin.categories.store'), [
            'name' => 'Custom Cake',
            'sort_order' => 5,
            'is_active' => true,
        ])
        ->assertRedirect();

    $category = Category::query()->where('name', 'Custom Cake')->first();
    expect($category)->not->toBeNull();

    Cake::factory()->create(['category_id' => $category->id]);

    $this->actingAs($user)
        ->delete(route('admin.categories.destroy', $category))
        ->assertSessionHasErrors('category');

    expect(Category::query()->whereKey($category->id)->exists())->toBeTrue();

    $emptyCategory = Category::factory()->create(['name' => 'Seasonal']);

    $this->actingAs($user)
        ->delete(route('admin.categories.destroy', $emptyCategory))
        ->assertSessionHasNoErrors();

    expect(Category::query()->whereKey($emptyCategory->id)->exists())->toBeFalse();
});

test('authenticated admin can update store settings and seller bank accounts', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('admin.store-settings.update'), [
            'store_name' => 'Atelier Manis',
            'tagline' => 'Luxury Cake House',
            'whatsapp_number' => '6289911223344',
            'whatsapp_display' => '+62 899-1122-3344',
            'instagram' => '@ateliermanis',
            'address' => 'Jl. Kemang Raya No. 12, Jakarta',
            'opening_hours' => '08.00 – 21.00 WIB',
            'free_delivery_threshold' => 600000,
            'delivery_fee' => 30000,
            'show_announcement' => true,
            'announcement_bar' => 'Diskon 10% untuk pemesanan pre-order!',
            'hero_badge' => 'Handcrafted in Jakarta',
            'hero_title' => 'Kue Istimewa untuk',
            'hero_title_highlight' => 'Hari Bahagia',
            'hero_description' => 'Dibuat fresh setiap hari dengan bahan terbaik.',
            'hero_featured_label' => 'Best Choice',
            'hero_featured_title' => 'Royal Berry Cake',
            'hero_featured_rating' => 5.0,
            'bank_accounts' => [
                [
                    'id' => 'bca-main',
                    'bankName' => 'Bank BCA',
                    'bankCode' => 'BCA',
                    'accountNumber' => '1234 5678 90',
                    'accountHolder' => 'Atelier Manis',
                ],
            ],
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $settings = StoreSetting::current();
    expect($settings->store_name)->toBe('Atelier Manis');
    expect($settings->whatsapp_number)->toBe('6289911223344');
    expect($settings->show_announcement)->toBeTrue();
    expect($settings->bank_accounts)->toHaveCount(1);
    expect($settings->bank_accounts[0]['accountNumber'])->toBe('1234 5678 90');
});

test('authenticated admin can upload multiple compressed cake images and manage gallery', function () {
    Storage::fake('public');

    $user = User::factory()->create();
    $category = Category::factory()->create(['name' => 'Signature']);

    $this->actingAs($user)
        ->post(route('admin.cakes.store'), [
            'category_id' => $category->id,
            'name' => 'Multi Photo Opera Cake',
            'price' => 450000,
            'size' => 'Diameter 18 cm',
            'servings' => '10 potong',
            'description' => 'Opera cake berlapis cokelat dan kopi.',
            'ingredients' => 'Dark Chocolate, Espresso',
            'rating' => 5.0,
            'is_active' => true,
            'image_files' => [
                UploadedFile::fake()->image('opera-1.jpg', 1800, 1200),
                UploadedFile::fake()->image('opera-2.png', 1600, 1600),
            ],
        ])
        ->assertRedirect();

    $cake = Cake::query()->where('name', 'Multi Photo Opera Cake')->firstOrFail();

    expect($cake->images)->toHaveCount(2);
    expect($cake->image)->toBe($cake->images[0]);
    expect($cake->images[0])->toEndWith('.webp');
    expect($cake->images[1])->toEndWith('.webp');

    // Keep only the second image and verify first image is removed from disk
    $firstRelativePath = str_replace('/storage/', '', $cake->images[0]);
    $secondUrl = $cake->images[1];

    expect(Storage::disk('public')->exists($firstRelativePath))->toBeTrue();

    $this->actingAs($user)
        ->put(route('admin.cakes.update', $cake), [
            'category_id' => $category->id,
            'name' => 'Multi Photo Opera Cake',
            'price' => 450000,
            'size' => 'Diameter 18 cm',
            'servings' => '10 potong',
            'description' => 'Opera cake berlapis cokelat dan kopi.',
            'ingredients' => 'Dark Chocolate, Espresso',
            'rating' => 5.0,
            'is_active' => true,
            'existing_images' => [$secondUrl],
        ])
        ->assertRedirect();

    $cake->refresh();
    expect($cake->images)->toBe([$secondUrl]);
    expect($cake->image)->toBe($secondUrl);
    expect(Storage::disk('public')->exists($firstRelativePath))->toBeFalse();
});

test('public visitors can increment view count for active cakes only', function () {
    $category = Category::factory()->create();
    $activeCake = Cake::factory()->create([
        'category_id' => $category->id,
        'is_active' => true,
        'views_count' => 3,
    ]);
    $inactiveCake = Cake::factory()->create([
        'category_id' => $category->id,
        'is_active' => false,
        'views_count' => 0,
    ]);

    $this->postJson(route('cakes.view', $activeCake))
        ->assertOk()
        ->assertJson(['viewsCount' => 4]);

    expect($activeCake->fresh()->views_count)->toBe(4);

    $this->postJson(route('cakes.view', $inactiveCake))
        ->assertNotFound();
});

test('public checkout stores customer order and items with server calculated totals', function () {
    $category = Category::factory()->create();
    $cake = Cake::factory()->create([
        'category_id' => $category->id,
        'name' => 'Strawberry Shortcake',
        'price' => 200000,
        'is_active' => true,
    ]);

    StoreSetting::current()->update([
        'delivery_fee' => 25000,
        'free_delivery_threshold' => 500000,
    ]);

    $response = $this->postJson(route('orders.store'), [
        'customer_name' => 'Nadya Putri',
        'customer_phone' => '081234567890',
        'delivery_method' => 'delivery',
        'delivery_date' => now()->addDay()->format('Y-m-d'),
        'address' => 'Jl. Kemang No. 10, Jakarta',
        'cake_note' => 'Happy Birthday!',
        'bank_id' => 'bca',
        'items' => [
            ['cake_id' => $cake->id, 'quantity' => 2],
        ],
    ]);

    $response->assertCreated()
        ->assertJson([
            'subtotal' => 400000,
            'deliveryFee' => 25000,
            'grandTotal' => 425000,
            'paymentStatus' => Order::STATUS_UNPAID,
        ]);

    $order = Order::query()->with('items')->where('customer_name', 'Nadya Putri')->first();
    expect($order)->not->toBeNull();
    expect($order->items)->toHaveCount(1);
    expect($order->items->first()->cake_name)->toBe('Strawberry Shortcake');
    expect($order->items->first()->line_total)->toBe(400000);
});

test('admin can update order payment status and see sales analytics on dashboard', function () {
    $user = User::factory()->create();
    $order = Order::factory()->create([
        'subtotal' => 350000,
        'delivery_fee' => 25000,
        'grand_total' => 375000,
        'payment_status' => Order::STATUS_UNPAID,
    ]);

    $this->actingAs($user)
        ->get(route('admin.orders.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/orders/index')
            ->has('orders.data', 1)
            ->where('summary.unpaidOrders', 1)
            ->where('summary.paidRevenue', 0)
        );

    $this->actingAs($user)
        ->patch(route('admin.orders.update-status', $order), [
            'payment_status' => Order::STATUS_PAID,
        ])
        ->assertRedirect();

    $order->refresh();
    expect($order->payment_status)->toBe(Order::STATUS_PAID);
    expect($order->paid_at)->not->toBeNull();

    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('stats.totalRevenue', 375000)
            ->where('stats.paidOrders', 1)
            ->has('salesChart', 7)
        );
});

test('admin can filter orders by daily, weekly, monthly, and yearly periods', function () {
    $user = User::factory()->create();

    $todayOrder = Order::factory()->paid()->create([
        'grand_total' => 200000,
        'created_at' => now(),
    ]);

    Order::factory()->paid()->create([
        'grand_total' => 300000,
        'created_at' => now()->subDays(10),
    ]);

    Order::factory()->paid()->create([
        'grand_total' => 500000,
        'created_at' => now()->subMonths(2),
    ]);

    Order::factory()->paid()->create([
        'grand_total' => 700000,
        'created_at' => now()->subYears(2),
    ]);

    $this->actingAs($user)
        ->get(route('admin.orders.index', ['period' => 'daily']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.period', 'daily')
            ->has('orders.data', 1)
            ->where('orders.data.0.id', $todayOrder->id)
            ->where('summary.paidRevenue', 200000)
        );

    $this->actingAs($user)
        ->get(route('admin.orders.index', ['period' => 'yearly']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.period', 'yearly')
            ->has('orders.data', 3)
            ->where('summary.paidRevenue', 1000000)
        );

    $this->actingAs($user)
        ->get(route('admin.orders.index', ['period' => 'all']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.period', 'all')
            ->has('orders.data', 4)
            ->where('summary.paidRevenue', 1700000)
        );
});

test('admin orders supports custom date range filter and paginates 10 items by default', function () {
    $user = User::factory()->create();

    Order::factory()->count(13)->create([
        'created_at' => now()->subDays(3),
    ]);

    Order::factory()->create([
        'created_at' => now()->subDays(30),
    ]);

    // Default pagination returns 10 items on page 1, 4 items on page 2
    $this->actingAs($user)
        ->get(route('admin.orders.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('orders.perPage', 10)
            ->where('orders.total', 14)
            ->where('orders.lastPage', 2)
            ->has('orders.data', 10)
        );

    // Date range filter restricts to the 13 orders from 3 days ago
    $start = now()->subDays(5)->format('Y-m-d');
    $end = now()->subDay()->format('Y-m-d');

    $this->actingAs($user)
        ->get(route('admin.orders.index', ['start_date' => $start, 'end_date' => $end]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.period', 'custom')
            ->where('filters.startDate', $start)
            ->where('filters.endDate', $end)
            ->where('orders.total', 13)
            ->has('orders.data', 10)
        );
});

test('admin can upload multiple compressed hero slider images', function () {
    Storage::fake('public');

    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('admin.store-settings.update'), [
            'store_name' => 'Maison Crème',
            'tagline' => 'Artisan Patisserie',
            'whatsapp_number' => '6281234567890',
            'whatsapp_display' => '+62 812-3456-7890',
            'instagram' => '@maisoncreme.id',
            'address' => 'Jl. Senopati No. 48',
            'opening_hours' => '09.00 – 20.00 WIB',
            'free_delivery_threshold' => 500000,
            'delivery_fee' => 25000,
            'show_announcement' => false,
            'announcement_bar' => '',
            'hero_badge' => 'Fresh Daily',
            'hero_title' => 'Kelembutan Kue',
            'hero_title_highlight' => 'Momen Istimewa',
            'hero_description' => 'Dibuat fresh setiap hari.',
            'hero_featured_label' => 'Signature',
            'hero_featured_title' => 'Berry Celebration',
            'hero_featured_rating' => 5.0,
            'existing_hero_images' => [],
            'hero_image_files' => [
                UploadedFile::fake()->image('hero-1.jpg', 1600, 1200),
                UploadedFile::fake()->image('hero-2.png', 1600, 1200),
            ],
            'bank_accounts' => StoreSetting::defaultBankAccounts(),
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $settings = StoreSetting::current()->fresh();
    expect($settings->hero_images)->toHaveCount(2);
    expect($settings->hero_image)->toBe($settings->hero_images[0]);
    expect($settings->hero_images[0])->toEndWith('.webp');
    expect($settings->hero_images[1])->toEndWith('.webp');
});

test('admin cakes and categories paginate 10 items by default', function () {
    $user = User::factory()->create();
    $category = Category::factory()->create();
    Cake::factory()->count(15)->create(['category_id' => $category->id]);

    $this->actingAs($user)
        ->get(route('admin.cakes.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/cakes/index')
            ->where('cakes.perPage', 10)
            ->where('cakes.total', 15)
            ->where('cakes.lastPage', 2)
            ->has('cakes.data', 10)
            ->where('categories.perPage', 10)
        );
});

test('admin can upload and remove store logo image', function () {
    Storage::fake('public');

    $user = User::factory()->create();

    $payload = [
        'store_name' => 'Maison Crème',
        'tagline' => 'Artisan Patisserie',
        'whatsapp_number' => '6281234567890',
        'whatsapp_display' => '+62 812-3456-7890',
        'instagram' => '@maisoncreme.id',
        'address' => 'Jl. Senopati No. 48',
        'opening_hours' => '09.00 – 20.00 WIB',
        'free_delivery_threshold' => 500000,
        'delivery_fee' => 25000,
        'show_announcement' => false,
        'announcement_bar' => '',
        'hero_badge' => 'Fresh Daily',
        'hero_title' => 'Kelembutan Kue',
        'hero_title_highlight' => 'Momen Istimewa',
        'hero_description' => 'Dibuat fresh setiap hari.',
        'hero_featured_label' => 'Signature',
        'hero_featured_title' => 'Berry Celebration',
        'hero_featured_rating' => 5.0,
        'bank_accounts' => StoreSetting::defaultBankAccounts(),
    ];

    $this->actingAs($user)
        ->post(route('admin.store-settings.update'), [
            ...$payload,
            'store_logo_file' => UploadedFile::fake()->image('logo.png', 600, 600),
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $settings = StoreSetting::current()->fresh();
    expect($settings->store_logo)->toStartWith('/storage/store/')->toEndWith('.webp');
    $relativeLogoPath = str_replace('/storage/', '', $settings->store_logo);
    expect(Storage::disk('public')->exists($relativeLogoPath))->toBeTrue();

    $this->actingAs($user)
        ->post(route('admin.store-settings.update'), [
            ...$payload,
            'remove_store_logo' => true,
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    expect(StoreSetting::current()->fresh()->store_logo)->toBeNull();
    expect(Storage::disk('public')->exists($relativeLogoPath))->toBeFalse();
});
