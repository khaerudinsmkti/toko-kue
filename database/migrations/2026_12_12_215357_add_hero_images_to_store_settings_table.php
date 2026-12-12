<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->json('hero_images')->nullable()->after('hero_image');
        });

        DB::table('store_settings')
            ->whereNull('hero_images')
            ->get(['id', 'hero_image'])
            ->each(function (object $row): void {
                $primary = is_string($row->hero_image) && $row->hero_image !== ''
                    ? $row->hero_image
                    : '/images/cakes/hero-cake.jpg';

                $defaults = array_values(array_unique([
                    $primary,
                    '/images/cakes/chocolate-ganache.jpg',
                    '/images/cakes/strawberry-shortcake.jpg',
                ]));

                DB::table('store_settings')
                    ->where('id', $row->id)
                    ->update(['hero_images' => json_encode($defaults)]);
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->dropColumn('hero_images');
        });
    }
};
