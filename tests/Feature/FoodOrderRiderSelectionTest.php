<?php

namespace Tests\Feature;

use App\Models\FoodOrder;
use App\Models\Rider;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FoodOrderRiderSelectionTest extends TestCase
{
    use RefreshDatabase;

    public function test_create_form_lists_only_available_riders(): void
    {
        $this->actingAs(User::factory()->create());

        $availableRider = Rider::create(['rider_name' => 'Available Rider', 'is_available' => true]);
        Rider::create(['rider_name' => 'Unavailable Rider', 'is_available' => false]);

        $this->get('/food-orders/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('food-orders/create')
                ->has('riders', 3)
                ->where('riders.0.rider_name', 'Arjay Salanap')
                ->where('riders.1.id', $availableRider->id)
                ->where('riders.1.rider_name', 'Available Rider')
                ->where('riders.2.rider_name', 'Jorey Caro'));
    }

    public function test_customer_can_select_an_available_rider_or_receive_an_automatic_assignment(): void
    {
        $this->actingAs(User::factory()->create());

        $selectedRider = Rider::create(['rider_name' => 'Selected Rider', 'is_available' => true]);
        $automaticRider = Rider::create(['rider_name' => 'Automatic Rider', 'is_available' => true]);
        Rider::whereIn('rider_name', ['Jorey Caro', 'Arjay Salanap'])
            ->update(['is_available' => false]);

        $this->post('/food-orders', $this->orderData('FD-SELECTED-RIDER', $selectedRider->id))
            ->assertRedirect('/food-orders');

        $this->assertSame(
            $selectedRider->id,
            FoodOrder::where('dispatch_id', 'FD-SELECTED-RIDER')->value('rider_id')
        );

        $selectedRider->update(['is_available' => false]);

        $this->post('/food-orders', $this->orderData('FD-AUTO-RIDER', null))
            ->assertRedirect('/food-orders');

        $autoAssignedOrder = FoodOrder::where('dispatch_id', 'FD-AUTO-RIDER')->firstOrFail();
        $this->assertSame($automaticRider->id, $autoAssignedOrder->rider_id);
        $this->assertSame('assigned', $autoAssignedOrder->dispatch_status);
    }

    public function test_unavailable_riders_cannot_be_selected(): void
    {
        $this->actingAs(User::factory()->create());

        $unavailableRider = Rider::create(['rider_name' => 'Unavailable Rider', 'is_available' => false]);

        $this->from('/food-orders/create')
            ->post('/food-orders', $this->orderData('FD-UNAVAILABLE-RIDER', $unavailableRider->id))
            ->assertSessionHasErrors('rider_id');

        $this->assertDatabaseMissing('food_orders', ['dispatch_id' => 'FD-UNAVAILABLE-RIDER']);
    }

    public function test_rider_seeder_adds_the_two_default_riders_idempotently(): void
    {
        $seeder = new \Database\Seeders\RiderSeeder();
        $seeder->run();
        $seeder->run();

        $this->assertDatabaseHas('riders', [
            'rider_name' => 'Jorey Caro',
            'is_available' => true,
        ]);
        $this->assertDatabaseHas('riders', [
            'rider_name' => 'Arjay Salanap',
            'is_available' => true,
        ]);
        $this->assertSame(2, Rider::whereIn('rider_name', ['Jorey Caro', 'Arjay Salanap'])->count());
    }

    public function test_customer_can_assign_or_unassign_a_rider_when_updating_an_order(): void
    {
        $this->actingAs(User::factory()->create());

        $this->post('/food-orders', $this->orderData('FD-UPDATE-RIDER', null))
            ->assertRedirect('/food-orders');

        $order = FoodOrder::where('dispatch_id', 'FD-UPDATE-RIDER')->firstOrFail();
        $rider = Rider::create(['rider_name' => 'Selected Rider', 'is_available' => true]);

        $this->put("/food-orders/{$order->id}", ['rider_id' => $rider->id])
            ->assertRedirect('/food-orders');

        $this->assertSame($rider->id, $order->fresh()->rider_id);

        $rider->update(['is_available' => false]);

        $this->put("/food-orders/{$order->id}", ['rider_id' => $rider->id])
            ->assertRedirect('/food-orders');

        $this->assertSame($rider->id, $order->fresh()->rider_id);

        $this->put("/food-orders/{$order->id}", ['rider_id' => null])
            ->assertRedirect('/food-orders');

        $this->assertNull($order->fresh()->rider_id);
    }

    private function orderData(string $dispatchId, ?int $riderId): array
    {
        return [
            'dispatch_id' => $dispatchId,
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
