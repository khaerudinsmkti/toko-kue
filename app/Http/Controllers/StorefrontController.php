<?php

namespace App\Http\Controllers;

use App\Models\Cake;
use App\Models\Category;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;

class StorefrontController extends Controller
{
    public function index(): Response
    {
        $categories = Category::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->pluck('name')
            ->values()
            ->all();

        $cakes = Cake::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->whereHas('category', fn ($query) => $query->where('is_active', true))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (Cake $cake): array => $cake->toStorefrontArray())
            ->values()
            ->all();

        $storeSettings = StoreSetting::current()->toFrontendArray();

        return Inertia::render('welcome', [
            'categories' => $categories,
            'cakes' => $cakes,
            'storeSettings' => $storeSettings,
        ]);
    }

    public function recordView(Cake $cake): JsonResponse
    {
        abort_unless($cake->is_active, 404);

        $cake->increment('views_count');
        $cake->refresh();

        return response()->json([
            'viewsCount' => $cake->views_count,
        ]);
    }
}
