<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\FoodOrder;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FoodOrderActionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_users_can_view_and_edit_an_order(): void
    {
        $this->actingAs(User::factory()->create());
        $order = $this->createOrder();

        $this->get(route('food-orders.show', $order))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('food-orders/show')
                ->where('order.dispatch_id', 'FD-ACTION-001'));

        $this->get(route('food-orders.edit', $order))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('food-orders/edit')
                ->where('order.customer.customer_name', 'Jamie Doe'));
    }

    public function test_archiving_an_order_retains_it_but_hides_it_from_the_orders_list(): void
    {
        $this->actingAs(User::factory()->create());
        $order = $this->createOrder();

        $this->delete(route('food-orders.destroy', $order))
            ->assertRedirect(route('food-orders.index'))
            ->assertSessionHas('success', 'Food order archived successfully.');

        $this->assertSoftDeleted('food_orders', ['id' => $order->id]);

        $this->get(route('food-orders.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('foodOrders.data', 0));

        $this->get(route('food-orders.archived'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('food-orders/archived')
                ->where('archivedOrders.total', 1)
                ->where('archivedOrders.data.0.dispatch_id', 'FD-ACTION-001'));
    }

    private function createOrder(): FoodOrder
    {
        $customer = Customer::create([
            'customer_name' => 'Jamie Doe',
            'delivery_address' => '1 Example Street',
        ]);
        $restaurant = Restaurant::create(['restaurant_name' => 'Example Kitchen']);

        return FoodOrder::create([
            'dispatch_id' => 'FD-ACTION-001',
            'customer_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_fee' => 10,
            'subtotal' => 25,
            'total_bill' => 35,
            'dispatch_status' => 'pending',
        ]);
    }
}
