<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\FoodOrder;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OperationsPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_customers_and_restaurants_pages_show_order_directories(): void
    {
        $this->actingAs(User::factory()->create());

        $customer = Customer::create([
            'customer_name' => 'Jamie Customer',
            'delivery_address' => '1 Example Street',
        ]);
        $restaurant = Restaurant::create([
            'restaurant_name' => 'Example Kitchen',
        ]);
        FoodOrder::create([
            'dispatch_id' => 'FD-DIRECTORY-001',
            'customer_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_fee' => 10,
            'subtotal' => 25,
            'total_bill' => 35,
            'dispatch_status' => 'pending',
        ]);

        $this->get(route('customers.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('customers/index')
                ->where('customers.total', 1)
                ->where('customers.data.0.customer_name', 'Jamie Customer')
                ->where('customers.data.0.food_orders_count', 1));

        $this->get(route('restaurants.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('restaurants/index')
                ->where('restaurants.total', 1)
                ->where('restaurants.data.0.restaurant_name', 'Example Kitchen')
                ->where('restaurants.data.0.food_orders_count', 1));
    }

    public function test_tracking_page_lists_only_active_dispatches(): void
    {
        $this->actingAs(User::factory()->create());

        $customer = Customer::create([
            'customer_name' => 'Jamie Customer',
            'delivery_address' => '1 Example Street',
        ]);
        $restaurant = Restaurant::create([
            'restaurant_name' => 'Example Kitchen',
        ]);

        FoodOrder::create([
            'dispatch_id' => 'FD-TRACKING-ACTIVE',
            'customer_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_fee' => 10,
            'subtotal' => 25,
            'total_bill' => 35,
            'dispatch_status' => 'out_for_delivery',
        ]);
        FoodOrder::create([
            'dispatch_id' => 'FD-TRACKING-DONE',
            'customer_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_fee' => 10,
            'subtotal' => 25,
            'total_bill' => 35,
            'dispatch_status' => 'delivered',
        ]);

        $this->get(route('tracking.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('tracking/index')
                ->where('foodOrders.total', 1)
                ->where('foodOrders.data.0.dispatch_id', 'FD-TRACKING-ACTIVE')
                ->where('statusCounts.onTheWay', 1));
    }
}
