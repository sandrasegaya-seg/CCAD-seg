<?php

namespace Tests\Feature;

use App\Models\FoodOrder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FoodOrderMenuTest extends TestCase
{
    use RefreshDatabase;

    public function test_order_form_displays_the_shared_five_item_menu(): void
    {
        $this->actingAs(User::factory()->create())
            ->get('/food-orders/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('menuItems', 5)
                ->where('menuItems.3.name', 'Matcha')
                ->where('menuItems.3.price', '120.00')
                ->where('menuItems.2.name', 'Mango Shake'));
    }

    public function test_selected_menu_item_uses_its_catalog_price(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/food-orders', [
                'customer_name' => 'Menu Test Customer',
                'delivery_address' => '1 Example Street',
                'restaurant_name' => 'Example Kitchen',
                'delivery_fee' => '10.00',
                'items' => [
                    [
                        'menu_item_name' => 'Matcha',
                        'item_price' => '1.00',
                        'quantity' => 2,
                    ],
                ],
            ])
            ->assertRedirect('/food-orders');

        $order = FoodOrder::query()
            ->whereHas('customer', fn ($query) => $query->where('customer_name', 'Menu Test Customer'))
            ->firstOrFail();

        $this->assertSame('120.00', $order->items()->firstOrFail()->item_price);
        $this->assertSame('250.00', $order->total_bill);
    }
}
