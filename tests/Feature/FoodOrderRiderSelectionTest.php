<?php

namespace Tests\Feature;

use App\Models\FoodOrder;
use App\Models\Rider;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Database\Seeders\RiderSeeder;
use Tests\TestCase;

class FoodOrderRiderSelectionTest extends TestCase
{
    use RefreshDatabase;

    public function test_create_form_lists_only_available_riders(): void
    {
        $this->actingAs(User::factory()->create());

        $availableRider = Rider::create(['rider_name' => 'Available Rider', 'is_available' => true]);
        $unavailableRider = Rider::create(['rider_name' => 'Unavailable Rider', 'is_available' => false]);

        $this->get('/food-orders/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('food-orders/create')
                ->has('riders', 1)
                ->where('riders.0.id', $availableRider->id)
                ->where('riders.0.rider_name', 'Available Rider'));
    }

    public function test_seeded_riders_are_available_in_the_create_form(): void
    {
        $this->actingAs(User::factory()->create());
        $this->seed(RiderSeeder::class);

        $this->get('/food-orders/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('food-orders/create')
                ->has('riders', 2)
                ->where('riders.0.rider_name', 'Arjay Salanap')
                ->where('riders.1.rider_name', 'Jorey Caro'));
    }

    public function test_customer_can_select_an_available_rider_or_receive_an_automatic_assignment(): void
    {
        $this->actingAs(User::factory()->create());

        $selectedRider = Rider::create(['rider_name' => 'Selected Rider', 'is_available' => true]);
        $automaticRider = Rider::create(['rider_name' => 'Automatic Rider', 'is_available' => true]);

        $this->post('/food-orders', $this->orderData($selectedRider->id))
            ->assertRedirect('/food-orders');

        $selectedOrder = FoodOrder::query()->orderBy('id')->firstOrFail();
        $this->assertSame(
            $selectedRider->id,
            $selectedOrder->rider_id
        );

        $selectedRider->update(['is_available' => false]);

        $this->post('/food-orders', $this->orderData(null))
            ->assertRedirect('/food-orders');

        $automaticOrder = FoodOrder::query()->orderByDesc('id')->firstOrFail();
        $this->assertSame(
            $automaticRider->id,
            $automaticOrder->rider_id
        );
    }

    public function test_unavailable_riders_cannot_be_selected(): void
    {
        $this->actingAs(User::factory()->create());

        $unavailableRider = Rider::create(['rider_name' => 'Unavailable Rider', 'is_available' => false]);

        $this->from('/food-orders/create')
            ->post('/food-orders', $this->orderData($unavailableRider->id))
            ->assertSessionHasErrors('rider_id');

        $this->assertDatabaseCount('food_orders', 0);
    }

    public function test_customer_can_assign_or_unassign_a_rider_when_updating_an_order(): void
    {
        $this->actingAs(User::factory()->create());

        $this->post('/food-orders', $this->orderData(null))
            ->assertRedirect('/food-orders');

        $order = FoodOrder::query()->firstOrFail();
        $rider = Rider::create(['rider_name' => 'Selected Rider', 'is_available' => true]);

        $this->put("/food-orders/{$order->id}", ['rider_id' => $rider->id])
            ->assertRedirect('/food-orders');

        $this->assertSame($rider->id, $order->fresh()->rider_id);

        $this->put("/food-orders/{$order->id}", ['rider_id' => null])
            ->assertRedirect('/food-orders');

        $this->assertNull($order->fresh()->rider_id);
    }

    private function orderData(?int $riderId): array
    {
        return [
            'customer_name' => 'Jamie Doe',
            'delivery_address' => '1 Example Street',
            'restaurant_name' => 'Example Kitchen',
            'rider_id' => $riderId,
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
