<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\FoodOrder;
use App\Models\Restaurant;
use App\Models\Rider;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OperationsPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_riders_can_be_created_listed_and_marked_unavailable(): void
    {
        $this->actingAs(User::factory()->create());

        $this->post('/riders', ['rider_name' => 'Taylor Rider'])
            ->assertRedirect('/riders');

        $rider = Rider::where('rider_name', 'Taylor Rider')->firstOrFail();
        $this->assertTrue($rider->is_available);

        $this->get('/riders')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('riders/index')
                ->where('summary.total', 3)
                ->where('riders.data.2.rider_name', 'Taylor Rider')
                ->where('riders.data.2.is_available', true));

        $this->put("/riders/{$rider->id}", ['is_available' => false])
            ->assertRedirect('/riders');

        $this->assertFalse($rider->fresh()->is_available);
    }

    public function test_customer_and_restaurant_directories_use_order_data_and_prefill_new_orders(): void
    {
        $this->actingAs(User::factory()->create());
        $customer = Customer::create([
            'customer_name' => 'Jordan Customer',
            'delivery_address' => '10 Example Road',
        ]);
        $restaurant = Restaurant::create(['restaurant_name' => 'Example Restaurant']);
        FoodOrder::create([
            'dispatch_id' => 'FD-DIRECTORY',
            'customer_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_fee' => 25,
            'subtotal' => 100,
            'total_bill' => 125,
            'dispatch_status' => 'delivered',
        ]);

        $this->get('/customers')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('customers/index')
                ->where('customers.data.0.customer_name', 'Jordan Customer')
                ->where('customers.data.0.orders_count', 1)
                ->where('customers.data.0.total_spent', 125));

        $this->get('/restaurants')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('restaurants/index')
                ->where('restaurants.data.0.restaurant_name', 'Example Restaurant')
                ->where('restaurants.data.0.orders_count', 1)
                ->where('restaurants.data.0.revenue', 125));

        $this->get("/food-orders/create?customer_id={$customer->id}&restaurant_id={$restaurant->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('food-orders/create')
                ->where('defaults.customer_name', 'Jordan Customer')
                ->where('defaults.delivery_address', '10 Example Road')
                ->where('defaults.restaurant_name', 'Example Restaurant'));
    }

    public function test_tracking_lists_orders_and_persists_status_updates(): void
    {
        $this->actingAs(User::factory()->create());
        $customer = Customer::create([
            'customer_name' => 'Casey Customer',
            'delivery_address' => '20 Delivery Lane',
        ]);
        $restaurant = Restaurant::create(['restaurant_name' => 'Dispatch Kitchen']);
        $order = FoodOrder::create([
            'dispatch_id' => 'FD-TRACKING',
            'customer_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_fee' => 10,
            'subtotal' => 90,
            'total_bill' => 100,
            'dispatch_status' => 'preparing',
        ]);

        $this->get('/tracking')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('tracking/index')
                ->where('summary.active', 1)
                ->where('orders.data.0.dispatch_id', 'FD-TRACKING')
                ->where('orders.data.0.customer_name', 'Casey Customer'));

        $this->put("/tracking/{$order->id}", ['dispatch_status' => 'delivered'])
            ->assertRedirect('/tracking');

        $this->assertSame('delivered', $order->fresh()->dispatch_status);
    }

    public function test_tracking_filters_cover_in_transit_and_preparing_status_groups(): void
    {
        $this->actingAs(User::factory()->create());
        $customer = Customer::create([
            'customer_name' => 'Morgan Customer',
            'delivery_address' => '30 Delivery Lane',
        ]);
        $restaurant = Restaurant::create(['restaurant_name' => 'Filter Kitchen']);

        foreach (['assigned', 'picked_up', 'delivered'] as $index => $status) {
            FoodOrder::create([
                'dispatch_id' => "FD-FILTER-{$index}",
                'customer_id' => $customer->id,
                'restaurant_id' => $restaurant->id,
                'delivery_fee' => 10,
                'subtotal' => 90,
                'total_bill' => 100,
                'dispatch_status' => $status,
                'created_at' => now()->addSeconds($index),
                'updated_at' => now()->addSeconds($index),
            ]);
        }

        $this->get('/tracking?status=in_transit')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.status', 'in_transit')
                ->where('orders.total', 1)
                ->where('orders.data.0.dispatch_status', 'picked_up'));

        $this->get('/tracking?status=preparing')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.status', 'preparing')
                ->where('orders.total', 1)
                ->where('orders.data.0.dispatch_status', 'assigned'));
    }
}
