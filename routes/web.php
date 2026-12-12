<?php

use App\Http\Controllers\Admin\CakeController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Admin\StoreSettingController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\StorefrontController;
use Illuminate\Support\Facades\Route;

Route::get('/', [StorefrontController::class, 'index'])->name('home');
Route::post('/cakes/{cake}/view', [StorefrontController::class, 'recordView'])
    ->middleware('throttle:60,1')
    ->name('cakes.view');
Route::post('/orders', [OrderController::class, 'store'])
    ->middleware('throttle:20,1')
    ->name('orders.store');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::prefix('admin')->name('admin.')->group(function () {
        Route::get('orders', [AdminOrderController::class, 'index'])->name('orders.index');
        Route::patch('orders/{order}/status', [AdminOrderController::class, 'updateStatus'])->name('orders.update-status');
        Route::delete('orders/{order}', [AdminOrderController::class, 'destroy'])->name('orders.destroy');

        Route::get('cakes', [CakeController::class, 'index'])->name('cakes.index');
        Route::post('cakes', [CakeController::class, 'store'])->name('cakes.store');
        Route::put('cakes/{cake}', [CakeController::class, 'update'])->name('cakes.update');
        Route::delete('cakes/{cake}', [CakeController::class, 'destroy'])->name('cakes.destroy');

        Route::post('categories', [CategoryController::class, 'store'])->name('categories.store');
        Route::put('categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
        Route::delete('categories/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');

        Route::get('store-settings', [StoreSettingController::class, 'edit'])->name('store-settings.edit');
        Route::post('store-settings', [StoreSettingController::class, 'update'])->name('store-settings.update');
    });
});

require __DIR__.'/settings.php';
