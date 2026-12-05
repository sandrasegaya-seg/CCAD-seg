<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\FoodOrder;
use App\Models\OrderItem;
use App\Models\Restaurant;
use App\Models\Rider;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FoodOrderActionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_orders_can_be_shown_edited_archived_and_restored(): void
    {
        $this->actingAs(User::factory()->create());
        $rider = Rider::create(['rider_name' => 'Unavailable Rider', 'is_available' => false]);
        $order = $this->createOrder($rider);

        $this->get(route('food-orders.show', $order))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('food-orders/show')
                ->where('foodOrder.dispatch_id', $order->dispatch_id));

        $this->get(route('food-orders.edit', $order))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('food-orders/create')
                ->where('foodOrder.id', $order->id)
                ->where('foodOrder.customer.customer_name', 'Jamie Doe')
                ->where('riders', fn ($riders) => $riders->contains(
                    fn (array $candidate) => $candidate['id'] === $rider->id
                        && $candidate['is_available'] === false
                )));

        $this->withHeader('referer', route('dashboard'))
            ->patch(route('food-orders.archive', $order))
            ->assertRedirect(route('dashboard'));

        $this->assertNotNull($order->fresh()->archived_at);
        $this->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page->has('recentOrders', 0));
        $this->get(route('food-orders.index'))
            ->assertInertia(fn (Assert $page) => $page->has('foodOrders.data', 0));
        $this->get(route('food-orders.index', ['archived' => 1]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('archived', true)
                ->has('foodOrders.data', 1));

        $this->withHeader('referer', route('food-orders.index', ['archived' => 1]))
            ->patch(route('food-orders.restore', $order))
            ->assertRedirect(route('food-orders.index', ['archived' => 1]));

        $this->assertNull($order->fresh()->archived_at);
        $this->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page->has('recentOrders', 1));
    }

    public function test_food_order_edit_form_updates_order_and_items(): void
    {
        $this->actingAs(User::factory()->create());
        $order = $this->createOrder();

        $this->put(route('food-orders.update', $order), [
            'customer_name' => 'Taylor Reed',
            'delivery_address' => '2 New Street',
            'restaurant_name' => 'New Kitchen',
            'rider_id' => null,
            'delivery_fee' => '35.00',
            'dispatch_status' => 'preparing',
            'items' => [
                [
                    'menu_item_name' => 'Noodle bowl',
                    'item_price' => '150.00',
                    'quantity' => 2,
                ],
            ],
        ])->assertRedirect(route('food-orders.index'));

        $order->refresh();
        $order->load(['customer', 'restaurant', 'items']);

        $this->assertSame('Taylor Reed', $order->customer->customer_name);
        $this->assertSame('2 New Street', $order->customer->delivery_address);
        $this->assertSame('New Kitchen', $order->restaurant->restaurant_name);
        $this->assertSame('preparing', $order->dispatch_status);
        $this->assertSame('335.00', $order->total_bill);
        $this->assertSame('Noodle bowl', $order->items->sole()->menu_item_name);
    }

    private function createOrder(?Rider $rider = null): FoodOrder
    {
        $customer = Customer::create([
            'customer_name' => 'Jamie Doe',
            'delivery_address' => '1 Example Street',
        ]);
        $restaurant = Restaurant::create(['restaurant_name' => 'Example Kitchen']);

        $order = FoodOrder::create([
            'dispatch_id' => 'FD-TEST-001',
            'customer_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'rider_id' => $rider?->id,
            'delivery_fee' => '25.00',
            'subtotal' => '100.00',
            'total_bill' => '125.00',
            'dispatch_status' => 'assigned',
        ]);

        OrderItem::create([
            'food_order_id' => $order->id,
            'menu_item_name' => 'Rice meal',
            'item_price' => '100.00',
            'quantity' => 1,
        ]);

        return $order;
    }
}
