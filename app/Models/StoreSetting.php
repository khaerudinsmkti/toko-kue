<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoreSetting extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'store_name',
        'store_logo',
        'tagline',
        'whatsapp_number',
        'whatsapp_display',
        'instagram',
        'address',
        'opening_hours',
        'free_delivery_threshold',
        'delivery_fee',
        'show_announcement',
        'announcement_bar',
        'hero_badge',
        'hero_title',
        'hero_title_highlight',
        'hero_description',
        'hero_image',
        'hero_images',
        'hero_featured_label',
        'hero_featured_title',
        'hero_featured_rating',
        'bank_accounts',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'free_delivery_threshold' => 'integer',
            'delivery_fee' => 'integer',
            'show_announcement' => 'boolean',
            'hero_featured_rating' => 'float',
            'hero_images' => 'array',
            'bank_accounts' => 'array',
        ];
    }

    /**
     * Return default bank accounts list.
     *
     * @return list<array{id: string, bankName: string, bankCode: string, accountNumber: string, accountHolder: string}>
     */
    public static function defaultBankAccounts(): array
    {
        return [
            [
                'id' => 'bca',
                'bankName' => 'Bank BCA',
                'bankCode' => 'BCA',
                'accountNumber' => '8840 1928 4510',
                'accountHolder' => 'PT Maison Creme Patisserie',
            ],
            [
                'id' => 'mandiri',
                'bankName' => 'Bank Mandiri',
                'bankCode' => 'MANDIRI',
                'accountNumber' => '127 000 8491 203',
                'accountHolder' => 'PT Maison Creme Patisserie',
            ],
            [
                'id' => 'bni',
                'bankName' => 'Bank BNI',
                'bankCode' => 'BNI',
                'accountNumber' => '0491 8827 31',
                'accountHolder' => 'Maison Creme Kitchen',
            ],
        ];
    }

    /**
     * Retrieve the singleton StoreSetting record, creating defaults if absent.
     */
    public static function current(): self
    {
        $setting = static::query()->first();

        if ($setting !== null) {
            return $setting;
        }

        return static::query()->create([
            'store_name' => 'Maison Crème',
            'tagline' => 'Artisan Patisserie & Cake Boutique',
            'whatsapp_number' => '6281234567890',
            'whatsapp_display' => '+62 812-3456-7890',
            'instagram' => '@maisoncreme.id',
            'address' => 'Jl. Senopati No. 48, Kebayoran Baru, Jakarta Selatan',
            'opening_hours' => 'Setiap Hari, 09.00 – 20.00 WIB',
            'free_delivery_threshold' => 500000,
            'delivery_fee' => 25000,
            'show_announcement' => false,
            'announcement_bar' => 'Gratis ongkir untuk pembelian minimal Rp 500.000 area Jakarta!',
            'hero_badge' => 'Dipanggang Fresh Setiap Hari • Jakarta',
            'hero_title' => 'Kelembutan Kue Artisan untuk Setiap',
            'hero_title_highlight' => 'Momen Istimewa',
            'hero_description' => 'Dirancang oleh pastry chef dengan mentega Prancis, cokelat Belgia pilihan, dan buah segar musiman. Pesan mudah, transfer langsung, dan konfirmasi instan via WhatsApp.',
            'hero_image' => '/images/cakes/hero-cake.jpg',
            'hero_images' => [
                '/images/cakes/hero-cake.jpg',
                '/images/cakes/chocolate-ganache.jpg',
                '/images/cakes/strawberry-shortcake.jpg',
            ],
            'hero_featured_label' => "Chef's Signature",
            'hero_featured_title' => 'Atelier Two-Tier Berry Celebration',
            'hero_featured_rating' => 5.0,
            'bank_accounts' => static::defaultBankAccounts(),
        ]);
    }

    /**
     * Return ordered list of hero slider images.
     *
     * @return list<string>
     */
    public function heroGallery(): array
    {
        $gallery = collect($this->hero_images ?? [])
            ->filter(fn (mixed $item): bool => is_string($item) && trim($item) !== '')
            ->values();

        if ($gallery->isEmpty() && $this->hero_image !== '') {
            return [$this->hero_image];
        }

        return $gallery->unique()->values()->all();
    }

    /**
     * Format settings for Inertia frontend props.
     *
     * @return array<string, mixed>
     */
    public function toFrontendArray(): array
    {
        $heroGallery = $this->heroGallery();

        return [
            'storeName' => $this->store_name,
            'storeLogo' => $this->store_logo,
            'tagline' => $this->tagline,
            'whatsappNumber' => $this->whatsapp_number,
            'whatsappDisplay' => $this->whatsapp_display,
            'instagram' => $this->instagram,
            'address' => $this->address,
            'openingHours' => $this->opening_hours,
            'freeDeliveryThreshold' => $this->free_delivery_threshold,
            'deliveryFee' => $this->delivery_fee,
            'showAnnouncement' => $this->show_announcement,
            'announcementBar' => $this->announcement_bar ?? '',
            'heroBadge' => $this->hero_badge,
            'heroTitle' => $this->hero_title,
            'heroTitleHighlight' => $this->hero_title_highlight,
            'heroDescription' => $this->hero_description,
            'heroImage' => $heroGallery[0] ?? $this->hero_image,
            'heroImages' => $heroGallery,
            'heroFeaturedLabel' => $this->hero_featured_label,
            'heroFeaturedTitle' => $this->hero_featured_title,
            'heroFeaturedRating' => $this->hero_featured_rating,
            'bankAccounts' => $this->bank_accounts ?: static::defaultBankAccounts(),
        ];
    }
}
