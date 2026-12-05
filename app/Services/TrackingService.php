<?php

namespace App\Services;

use App\Models\FoodOrder;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;

class TrackingService
{
    private const ACTIVE_STATUSES = [
        'pending',
        'assigned',
        'preparing',
        'picked_up',
        'out_for_delivery',
    ];

    public function paginate(string $search, string $status, int $perPage = 10): LengthAwarePaginator
    {
        $connection = DB::connection();
        $query = $connection->table('food_orders')
            ->join('customers', 'food_orders.customer_id', '=', 'customers.id')
            ->join('restaurants', 'food_orders.restaurant_id', '=', 'restaurants.id')
            ->leftJoin('riders', 'food_orders.rider_id', '=', 'riders.id')
            ->whereNull('food_orders.archived_at')
            ->select([
                'food_orders.id',
                'food_orders.dispatch_id',
                'food_orders.dispatch_status',
                'food_orders.delivery_fee',
                'food_orders.total_bill',
                'food_orders.created_at',
                'customers.customer_name',
                'customers.delivery_address',
                'restaurants.restaurant_name',
                'riders.rider_name',
            ]);

        if ($status === 'active') {
            $query->whereIn('food_orders.dispatch_status', self::ACTIVE_STATUSES);
        } elseif ($status === 'in_transit') {
            $query->whereIn('food_orders.dispatch_status', ['picked_up', 'out_for_delivery']);
        } elseif ($status === 'preparing') {
            $query->whereIn('food_orders.dispatch_status', ['assigned', 'preparing']);
        } elseif ($status !== 'all') {
            $query->where('food_orders.dispatch_status', $status);
        }

        if ($search !== '') {
            $query->where(function ($query) use ($search) {
                $query->where('food_orders.dispatch_id', 'like', "%{$search}%")
                    ->orWhere('customers.customer_name', 'like', "%{$search}%")
                    ->orWhere('restaurants.restaurant_name', 'like', "%{$search}%")
                    ->orWhere('riders.rider_name', 'like', "%{$search}%");
            });
        }

        return $query
            ->orderByDesc('food_orders.created_at')
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (object $order): array => [
                'id' => (int) $order->id,
                'dispatch_id' => $order->dispatch_id,
                'dispatch_status' => $order->dispatch_status,
                'delivery_fee' => (float) $order->delivery_fee,
                'total_bill' => (float) $order->total_bill,
                'created_at' => $order->created_at,
                'customer_name' => $order->customer_name,
                'delivery_address' => $order->delivery_address,
                'restaurant_name' => $order->restaurant_name,
                'rider_name' => $order->rider_name,
            ]);
    }

    public function getSummary(): array
    {
        $connection = DB::connection();

        return [
            'active' => (int) $connection->table('food_orders')
                ->whereIn('dispatch_status', self::ACTIVE_STATUSES)
                ->whereNull('archived_at')
                ->count(),
            'unassigned' => (int) $connection->table('food_orders')
                ->whereIn('dispatch_status', self::ACTIVE_STATUSES)
                ->whereNull('archived_at')
                ->whereNull('rider_id')
                ->count(),
            'deliveredToday' => (int) $connection->table('food_orders')
                ->where('dispatch_status', 'delivered')
                ->whereNull('archived_at')
                ->whereDate('updated_at', now()->toDateString())
                ->count(),
        ];
    }

    public function updateStatus(FoodOrder $order, string $status): void
    {
        $connection = DB::connection();

        $connection->transaction(function () use ($connection, $order, $status): void {
            $currentOrder = $connection->table('food_orders')
                ->where('id', $order->id)
                ->whereNull('archived_at')
                ->lockForUpdate()
                ->first();

            if (! $currentOrder) {
                throw (new ModelNotFoundException())->setModel(FoodOrder::class, [$order->id]);
            }

            $connection->table('food_orders')
                ->where('id', $order->id)
                ->update([
                    'dispatch_status' => $status,
                    'updated_at' => now(),
                ]);
        }, 3);
    }
}
