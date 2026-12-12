<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateStoreSettingRequest;
use App\Models\StoreSetting;
use App\Services\ImageCompressionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Inertia\Inertia;
use Inertia\Response;

class StoreSettingController extends Controller
{
    public function __construct(
        private readonly ImageCompressionService $imageCompressor,
    ) {}

    public function edit(): Response
    {
        return Inertia::render('admin/store-settings', [
            'settings' => StoreSetting::current()->toFrontendArray(),
        ]);
    }

    public function update(UpdateStoreSettingRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $setting = StoreSetting::current();

        $storeLogoPath = $setting->store_logo;
        if ($request->boolean('remove_store_logo')) {
            if (is_string($storeLogoPath) && $storeLogoPath !== '') {
                $this->imageCompressor->deleteIfLocal($storeLogoPath, 'store');
            }
            $storeLogoPath = null;
        }
        if ($request->hasFile('store_logo_file')) {
            if (is_string($storeLogoPath) && $storeLogoPath !== '') {
                $this->imageCompressor->deleteIfLocal($storeLogoPath, 'store');
            }
            $storeLogoPath = $this->imageCompressor->storeCompressed(
                $request->file('store_logo_file'),
                'store',
                512,
                85,
            );
        }

        $previousImages = $setting->heroGallery();
        $keptImages = $request->has('existing_hero_images')
            ? collect($validated['existing_hero_images'] ?? [])
                ->filter(fn (mixed $url): bool => is_string($url) && trim($url) !== '')
                ->values()
                ->all()
            : $previousImages;

        $uploadedImages = [];
        if ($request->hasFile('hero_image_files')) {
            foreach ((array) $request->file('hero_image_files') as $file) {
                if ($file instanceof UploadedFile) {
                    $uploadedImages[] = $this->imageCompressor->storeCompressed($file, 'store', 1600, 82);
                }
            }
        }
        if ($request->hasFile('hero_image_file')) {
            $single = $request->file('hero_image_file');
            if ($single instanceof UploadedFile) {
                $uploadedImages[] = $this->imageCompressor->storeCompressed($single, 'store', 1600, 82);
            }
        }

        $heroGallery = array_merge($keptImages, $uploadedImages);

        if ($heroGallery === [] && ! empty($validated['hero_image_url'])) {
            $heroGallery[] = $validated['hero_image_url'];
        }

        if ($heroGallery === []) {
            $heroGallery = [$setting->hero_image ?: '/images/cakes/hero-cake.jpg'];
        }

        $heroGallery = array_values(array_unique(array_slice($heroGallery, 0, 6)));

        foreach ($previousImages as $oldUrl) {
            if (! in_array($oldUrl, $heroGallery, true)) {
                $this->imageCompressor->deleteIfLocal($oldUrl, 'store');
            }
        }

        $setting->update([
            'store_name' => $validated['store_name'],
            'store_logo' => $storeLogoPath,
            'tagline' => $validated['tagline'],
            'whatsapp_number' => $validated['whatsapp_number'],
            'whatsapp_display' => $validated['whatsapp_display'],
            'instagram' => $validated['instagram'] ?? '',
            'address' => $validated['address'],
            'opening_hours' => $validated['opening_hours'],
            'free_delivery_threshold' => $validated['free_delivery_threshold'],
            'delivery_fee' => $validated['delivery_fee'],
            'show_announcement' => $validated['show_announcement'],
            'announcement_bar' => $validated['announcement_bar'] ?? '',
            'hero_badge' => $validated['hero_badge'],
            'hero_title' => $validated['hero_title'],
            'hero_title_highlight' => $validated['hero_title_highlight'],
            'hero_description' => $validated['hero_description'],
            'hero_image' => $heroGallery[0],
            'hero_images' => $heroGallery,
            'hero_featured_label' => $validated['hero_featured_label'],
            'hero_featured_title' => $validated['hero_featured_title'],
            'hero_featured_rating' => $validated['hero_featured_rating'],
            'bank_accounts' => array_values($validated['bank_accounts']),
        ]);

        return back();
    }
}
