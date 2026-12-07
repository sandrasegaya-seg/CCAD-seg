<?php

namespace Tests\Feature;

use App\Models\Rider;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RiderIndexTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_users_can_view_the_rider_list(): void
    {
        $this->actingAs(User::factory()->create());
        Rider::create([
            'rider_name' => 'Jamie Rider',
            'is_available' => true,
        ]);

        $this->get(route('riders.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('riders/index')
                ->where('riders.total', 1)
                ->where('riders.data.0.rider_name', 'Jamie Rider')
                ->where('riders.data.0.active_dispatches_count', 0));
    }

    public function test_rider_index_still_returns_json_for_api_requests(): void
    {
        $this->actingAs(User::factory()->create());
        Rider::create([
            'rider_name' => 'Jamie Rider',
            'is_available' => true,
        ]);

        $this->getJson(route('riders.index'))
            ->assertOk()
            ->assertJsonPath('data.0.rider_name', 'Jamie Rider')
            ->assertJsonPath('data.0.active_dispatches_count', 0);
    }
}
