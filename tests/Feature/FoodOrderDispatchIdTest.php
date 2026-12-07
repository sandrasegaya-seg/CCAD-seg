<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FoodOrderDispatchIdTest extends TestCase
{
    use RefreshDatabase;

    public function test_dispatch_ids_are_generated_sequentially_when_orders_are_created(): void
    {
        $this->actingAs(User::factory()->create());
        $year = now()->format('Y');

        $this->get('/food-orders/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('nextDispatchId', "FD-{$year}-001"));
        $this->post('/food-orders', $this->orderData('First Customer'))
            ->assertRedirect('/food-orders');
        $this->get('/food-orders/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('nextDispatchId', "FD-{$year}-002"));
        $this->post('/food-orders', $this->orderData('Second Customer'))
            ->assertRedirect('/food-orders');

        $this->assertDatabaseHas('food_orders', [
            'dispatch_id' => "FD-{$year}-001",
        ]);
        $this->assertDatabaseHas('food_orders', [
            'dispatch_id' => "FD-{$year}-002",
        ]);
    }

    public function test_generated_dispatch_id_skips_existing_references(): void
    {
        $this->actingAs(User::factory()->create());
        $year = now()->format('Y');

        $this->post('/food-orders', [
            ...$this->orderData('Legacy Customer'),
            'dispatch_id' => "FD-{$year}-001",
        ])->assertRedirect('/food-orders');

        $this->get('/food-orders/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('nextDispatchId', "FD-{$year}-002"));
        $this->post('/food-orders', $this->orderData('Next Customer'))
            ->assertRedirect('/food-orders');

        $this->assertDatabaseHas('food_orders', [
            'dispatch_id' => "FD-{$year}-002",
        ]);
    }

    private function orderData(string $customerName): array
    {
        return [
            'customer_name' => $customerName,
            'delivery_address' => '1 Example Street',
            'restaurant_name' => 'Example Kitchen',
            'delivery_fee' => '10.00',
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
