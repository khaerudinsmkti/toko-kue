<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('store_settings', function (Blueprint $table) {
            $table->id();
            $table->string('store_name')->default('Maison Crème');
            $table->string('tagline')->default('Artisan Patisserie & Cake Boutique');
            $table->string('whatsapp_number')->default('6281234567890');
            $table->string('whatsapp_display')->default('+62 812-3456-7890');
            $table->string('instagram')->default('@maisoncreme.id');
            $table->string('address')->default('Jl. Senopati No. 48, Kebayoran Baru, Jakarta Selatan');
            $table->string('opening_hours')->default('Setiap Hari, 09.00 – 20.00 WIB');
            $table->unsignedBigInteger('free_delivery_threshold')->default(500000);
            $table->unsignedBigInteger('delivery_fee')->default(25000);

            $table->boolean('show_announcement')->default(false);
            $table->string('announcement_bar')->nullable();

            $table->string('hero_badge')->default('Dipanggang Fresh Setiap Hari • Jakarta');
            $table->string('hero_title')->default('Kelembutan Kue Artisan untuk Setiap');
            $table->string('hero_title_highlight')->default('Momen Istimewa');
            $table->text('hero_description');
            $table->string('hero_image')->default('/images/cakes/hero-cake.jpg');
            $table->string('hero_featured_label')->default("Chef's Signature");
            $table->string('hero_featured_title')->default('Atelier Two-Tier Berry Celebration');
            $table->decimal('hero_featured_rating', 2, 1)->default(5.0);

            $table->json('bank_accounts')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('store_settings');
    }
};
