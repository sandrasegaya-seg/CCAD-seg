<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Restaurant;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DirectoryController extends Controller
{
    public function restaurants(Request $request): Response
    {
        $restaurants = Restaurant::query()
            ->withCount('foodOrders')
            ->orderBy('restaurant_name')
            ->paginate($request->integer('per_page', 10))
            ->withQueryString();

        return Inertia::render('restaurants/index', [
            'restaurants' => $restaurants,
        ]);
    }

    public function customers(Request $request): Response
    {
        $customers = Customer::query()
            ->withCount('foodOrders')
            ->orderBy('customer_name')
            ->paginate($request->integer('per_page', 10))
            ->withQueryString();

        return Inertia::render('customers/index', [
            'customers' => $customers,
        ]);
    }
}
