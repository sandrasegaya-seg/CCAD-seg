<?php

namespace App\Services;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class DirectoryService
{
    public function paginateRestaurants(string $search, int $perPage = 10): LengthAwarePaginator
    {
        $connection = DB::connection();
        $page = $connection->table('restaurants')
            ->select(['id', 'restaurant_name'])
            ->when($search !== '', function ($query) use ($search) {
                $query->where('restaurant_name', 'like', "%{$search}%");
            })
            ->orderBy('restaurant_name')
            ->paginate($perPage)
            ->withQueryString();
        $orderStats = $connection->table('food_orders')
            ->select('restaurant_id')
            ->selectRaw('COUNT(*) as orders_count')
            ->selectRaw('COALESCE(SUM(total_bill), 0) as revenue')
            ->selectRaw('MAX(created_at) as last_order_at')
            ->whereIn('restaurant_id', $page->getCollection()->pluck('id'))
            ->whereNull('archived_at')
            ->groupBy('restaurant_id')
            ->get()
            ->keyBy('restaurant_id');

        return $page->through(function (object $restaurant) use ($orderStats): array {
            $stats = $orderStats->get($restaurant->id);

            return [
                'id' => (int) $restaurant->id,
                'restaurant_name' => $restaurant->restaurant_name,
                'orders_count' => (int) ($stats->orders_count ?? 0),
                'revenue' => (float) ($stats->revenue ?? 0),
                'last_order_at' => $stats->last_order_at ?? null,
            ];
        });
    }

    public function paginateCustomers(string $search, int $perPage = 10): LengthAwarePaginator
    {
        $connection = DB::connection();
        $page = $connection->table('customers')
            ->select(['id', 'customer_name', 'delivery_address'])
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($query) use ($search) {
                    $query->where('customer_name', 'like', "%{$search}%")
                        ->orWhere('delivery_address', 'like', "%{$search}%");
                });
            })
            ->orderBy('customer_name')
            ->paginate($perPage)
            ->withQueryString();
        $orderStats = $connection->table('food_orders')
            ->select('customer_id')
            ->selectRaw('COUNT(*) as orders_count')
            ->selectRaw('COALESCE(SUM(total_bill), 0) as total_spent')
            ->selectRaw('MAX(created_at) as last_order_at')
            ->whereIn('customer_id', $page->getCollection()->pluck('id'))
            ->whereNull('archived_at')
            ->groupBy('customer_id')
            ->get()
            ->keyBy('customer_id');

        return $page->through(function (object $customer) use ($orderStats): array {
            $stats = $orderStats->get($customer->id);

            return [
                'id' => (int) $customer->id,
                'customer_name' => $customer->customer_name,
                'delivery_address' => $customer->delivery_address,
                'orders_count' => (int) ($stats->orders_count ?? 0),
                'total_spent' => (float) ($stats->total_spent ?? 0),
                'last_order_at' => $stats->last_order_at ?? null,
            ];
        });
    }

    public function getSummary(): array
    {
        $connection = DB::connection();

        return [
            'restaurants' => (int) $connection->table('restaurants')->count(),
            'customers' => (int) $connection->table('customers')->count(),
            'orders' => (int) $connection->table('food_orders')
                ->whereNull('archived_at')
                ->count(),
        ];
    }
}
