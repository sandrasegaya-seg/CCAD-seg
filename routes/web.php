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
    Route::get('/restaurants', [DirectoryController::class, 'restaurants'])
        ->name('restaurants.index');
    Route::get('/customers', [DirectoryController::class, 'customers'])
        ->name('customers.index');
    Route::get('/tracking', TrackingController::class)
        ->name('tracking.index');

    Route::get('/food-orders', [FoodOrderController::class, 'index'])
        ->name('food-orders.index');
    Route::get('/food-orders/create', [FoodOrderController::class, 'create'])
        ->name('food-orders.create');
    Route::post('/food-orders', [FoodOrderController::class, 'store'])
        ->name('food-orders.store');
    Route::get('/food-orders/archived', [FoodOrderController::class, 'archived'])
        ->name('food-orders.archived');
    Route::get('/food-orders/{food_order}/edit', [FoodOrderController::class, 'edit'])
        ->name('food-orders.edit');
    Route::get('/food-orders/{food_order}', [FoodOrderController::class, 'show'])
        ->name('food-orders.show');
    Route::put('/food-orders/{food_order}', [FoodOrderController::class, 'update'])
        ->name('food-orders.update');
    Route::delete('/food-orders/{food_order}', [FoodOrderController::class, 'destroy'])
        ->name('food-orders.destroy');

    Route::get('/riders', [RiderController::class, 'index'])
        ->name('riders.index');
    Route::get('/riders/create', [RiderController::class, 'create']);
    Route::post('/riders', [RiderController::class, 'store']);
    Route::put('/riders/{rider}', [RiderController::class, 'update']);
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
