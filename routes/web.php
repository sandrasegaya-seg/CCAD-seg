<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DirectoryController;
use App\Http\Controllers\FoodOrderController;
use App\Http\Controllers\RiderController;
use App\Http\Controllers\TrackingController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    if (auth()->check()) {
        return redirect()->route('dashboard');
    }

    return redirect()->route('login');
})->name('home');

Route::middleware('auth')->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    Route::get('/food-orders', [FoodOrderController::class, 'index'])
        ->name('food-orders.index');
    Route::get('/food-orders/create', [FoodOrderController::class, 'create'])
        ->name('food-orders.create');
    Route::post('/food-orders', [FoodOrderController::class, 'store'])
        ->name('food-orders.store');
    Route::get('/food-orders/{food_order}', [FoodOrderController::class, 'show'])
        ->name('food-orders.show');
    Route::get('/food-orders/{food_order}/edit', [FoodOrderController::class, 'edit'])
        ->name('food-orders.edit');
    Route::put('/food-orders/{food_order}', [FoodOrderController::class, 'update'])
        ->name('food-orders.update');
    Route::patch('/food-orders/{food_order}/archive', [FoodOrderController::class, 'archive'])
        ->name('food-orders.archive');
    Route::patch('/food-orders/{food_order}/restore', [FoodOrderController::class, 'restore'])
        ->name('food-orders.restore');

    Route::get('/riders', [RiderController::class, 'index'])->name('riders.index');
    Route::get('/riders/create', [RiderController::class, 'create'])->name('riders.create');
    Route::post('/riders', [RiderController::class, 'store'])->name('riders.store');
    Route::put('/riders/{rider}', [RiderController::class, 'update'])->name('riders.update');

    Route::get('/restaurants', [DirectoryController::class, 'restaurants'])
        ->name('restaurants.index');
    Route::get('/customers', [DirectoryController::class, 'customers'])
        ->name('customers.index');

    Route::get('/tracking', [TrackingController::class, 'index'])
        ->name('tracking.index');
    Route::put('/tracking/{food_order}', [TrackingController::class, 'update'])
        ->name('tracking.update');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
