<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\FoodOrder;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FoodOrderDispatchIdTest extends TestCase
{
    use RefreshDatabase;

    public function test_dispatch_ids_are_generated_sequentially_without_user_input(): void
    {
        $this->actingAs(User::factory()->create());

        $this->get('/food-orders/create')
            ->assertInertia(fn (Assert $page) => $page
                ->where('nextDispatchId', $this->dispatchId(1)));

        $this->post('/food-orders', $this->orderData())
            ->assertRedirect('/food-orders');

        $this->assertDatabaseHas('food_orders', [
            'dispatch_id' => $this->dispatchId(1),
        ]);

        $this->get('/food-orders/create')
            ->assertInertia(fn (Assert $page) => $page
                ->where('nextDispatchId', $this->dispatchId(2)));

        $this->post('/food-orders', $this->orderData())
            ->assertRedirect('/food-orders');

        $this->assertDatabaseHas('food_orders', [
            'dispatch_id' => $this->dispatchId(2),
        ]);
    }

    public function test_dispatch_id_sequence_continues_after_an_existing_manual_id(): void
    {
        $this->actingAs(User::factory()->create());

        $customer = Customer::create([
            'customer_name' => 'Existing Customer',
            'delivery_address' => '1 Example Street',
        ]);
        $restaurant = Restaurant::create([
            'restaurant_name' => 'Example Kitchen',
        ]);
        FoodOrder::create([
            'dispatch_id' => $this->dispatchId(9),
            'customer_id' => $customer->id,
            'restaurant_id' => $restaurant->id,
            'delivery_fee' => 0,
            'subtotal' => 0,
            'total_bill' => 0,
            'dispatch_status' => 'pending',
        ]);

        $this->get('/food-orders/create')
            ->assertInertia(fn (Assert $page) => $page
                ->where('nextDispatchId', $this->dispatchId(10)));

        $this->post('/food-orders', $this->orderData())
            ->assertRedirect('/food-orders');

        $this->assertDatabaseHas('food_orders', [
            'dispatch_id' => $this->dispatchId(10),
        ]);
    }

    private function dispatchId(int $sequence): string
    {
        return sprintf('FD-%d-%03d', now()->year, $sequence);
    }

    private function orderData(): array
    {
        return [
            'customer_name' => 'Jamie Doe',
            'delivery_address' => '1 Example Street',
            'restaurant_name' => 'Example Kitchen',
            'delivery_fee' => '10.00',
            'dispatch_status' => 'pending',
            'items' => [
                [
                    'menu_item_name' => 'Example meal',
                    'item_price' => '25.00',
                    'quantity' => 1,
                ],
            ],
        ];
    }
}
