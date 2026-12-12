<?php

namespace App\Http\Middleware;

use App\Models\StoreSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'brand' => fn (): array => $this->resolveBrand(),
            'auth' => [
                'user' => $request->user(),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * @return array{name: string, tagline: string, logo: string|null}
     */
    private function resolveBrand(): array
    {
        try {
            if (! Schema::hasTable('store_settings')) {
                return [
                    'name' => 'Maison Crème',
                    'tagline' => 'Artisan Patisserie & Cake Boutique',
                    'logo' => null,
                ];
            }

            $settings = StoreSetting::query()->first(['store_name', 'tagline', 'store_logo']);

            return [
                'name' => $settings?->store_name ?? 'Maison Crème',
                'tagline' => $settings?->tagline ?? 'Artisan Patisserie & Cake Boutique',
                'logo' => $settings?->store_logo,
            ];
        } catch (\Throwable) {
            return [
                'name' => 'Maison Crème',
                'tagline' => 'Artisan Patisserie & Cake Boutique',
                'logo' => null,
            ];
        }
    }
}
