<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\FoodOrder;
use App\Models\MenuItem;
use App\Models\OrderItem;
use App\Models\Restaurant;
use App\Models\Rider;
use Illuminate\Database\Connection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class FoodOrderService
{
    public function nextDispatchIdPreview(): string
    {
        $connection = DB::connection();
        $year = (int) now()->format('Y');
        $number = (int) $connection->table('dispatch_id_sequences')
            ->where('year', $year)
            ->value('last_number');

        do {
            $number++;
            $dispatchId = sprintf('FD-%d-%03d', $year, $number);
        } while ($connection->table('food_orders')->where('dispatch_id', $dispatchId)->exists());

        return $dispatchId;
    }

    public function create(array $data): FoodOrder
    {
        $connection = DB::connection();

        return $connection->transaction(function () use ($data, $connection) {
            $customerName = $this->cleanName(
                $data['customer_name'],
                'customer_name'
            );

            $address = $this->cleanAddress($data['delivery_address']);

            $customer = Customer::firstOrCreate([
                'customer_name' => $customerName,
                'delivery_address' => $address,
            ]);

            $restaurant = Restaurant::firstOrCreate([
                'restaurant_name' => $this->cleanName(
                    $data['restaurant_name'],
                    'restaurant_name'
                ),
            ]);

            // Use the selected rider if supplied; otherwise assign one automatically.
            if (! empty($data['rider_id'])) {
                $rider = Rider::query()
                    ->where('is_available', true)
                    ->lockForUpdate()
                    ->find($data['rider_id']);

                if (! $rider) {
                    throw ValidationException::withMessages([
                        'rider_id' => [
                            'The selected rider is unavailable. Please choose another rider.',
                        ],
                    ]);
                }
            } else {
                $rider = $this->assignRider();
            }

            $status = $data['dispatch_status']
                ?? ($rider ? 'assigned' : 'pending');

            if ($rider && $status === 'pending') {
                $status = 'assigned';
            }

            $order = FoodOrder::create([
                'dispatch_id' => ! empty($data['dispatch_id'])
                    ? $this->cleanText($data['dispatch_id'], 'dispatch_id')
                    : $this->nextDispatchId($connection),
                'customer_id' => $customer->id,
                'restaurant_id' => $restaurant->id,
                'rider_id' => $rider?->id,
                'delivery_fee' => $this->money($data['delivery_fee']),
                'subtotal' => 0,
                'total_bill' => 0,
                'dispatch_status' => $status,
            ]);

            foreach ($data['items'] as $index => $item) {
                $menuItemName = $this->cleanText(
                    $item['menu_item_name'],
                    "items.{$index}.menu_item_name"
                );

                $order->items()->create([
                    'menu_item_name' => $menuItemName,
                    'item_price' => $this->itemPrice($menuItemName, $item['item_price']),
                    'quantity' => (int) $item['quantity'],
                ]);
            }

            $this->recalculate($order);

            return $order->load([
                'customer',
                'restaurant',
                'rider',
                'items',
            ]);
        }, 3);
    }

    public function update(FoodOrder $order, array $data): FoodOrder
    {
        return DB::connection()->transaction(function () use ($order, $data) {
            $order = FoodOrder::query()
                ->whereKey($order->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (
                isset($data['customer_name'])
                || isset($data['delivery_address'])
            ) {
                $customer = $order->customer;

                $customer->update([
                    'customer_name' => $this->cleanName(
                        $data['customer_name'] ?? $customer->customer_name,
                        'customer_name'
                    ),
                    'delivery_address' => $this->cleanAddress(
                        $data['delivery_address']
                        ?? $customer->delivery_address
                    ),
                ]);
            }

            if (isset($data['restaurant_name'])) {
                $restaurant = Restaurant::firstOrCreate([
                    'restaurant_name' => $this->cleanName(
                        $data['restaurant_name'],
                        'restaurant_name'
                    ),
                ]);

                $order->restaurant_id = $restaurant->id;
            }

            if (isset($data['dispatch_id'])) {
                $order->dispatch_id = $this->cleanText(
                    $data['dispatch_id'],
                    'dispatch_id'
                );
            }

            if (isset($data['delivery_fee'])) {
                $order->delivery_fee = $this->money(
                    $data['delivery_fee']
                );
            }

            if (isset($data['dispatch_status'])) {
                $order->dispatch_status = $data['dispatch_status'];
            }

            if (array_key_exists('rider_id', $data)) {
                if ($data['rider_id'] === null || $data['rider_id'] === '') {
                    $order->rider_id = null;
                } else {
                    $rider = Rider::query()
                        ->lockForUpdate()
                        ->where(function ($query) use ($order, $data) {
                            $query->where('is_available', true);

                            if ((int) $data['rider_id'] === (int) $order->rider_id) {
                                $query->orWhere(
                                    $query->getModel()->getQualifiedKeyName(),
                                    $order->rider_id
                                );
                            }
                        })
                        ->find($data['rider_id']);

                    if (! $rider) {
                        throw ValidationException::withMessages([
                            'rider_id' => [
                                'The selected rider is unavailable. Please choose another rider.',
                            ],
                        ]);
                    }

                    $order->rider_id = $rider->id;
                }
            } elseif (
                in_array($order->dispatch_status, ['pending', 'assigned'], true)
                && ! $order->rider_id
            ) {
                $rider = $this->assignRider();

                if ($rider) {
                    $order->rider_id = $rider->id;
                    $order->dispatch_status = 'assigned';
                }
            }

            $order->save();

            if (isset($data['items'])) {
                $order->items()->delete();

                foreach ($data['items'] as $index => $item) {
                    $menuItemName = $this->cleanText(
                        $item['menu_item_name'],
                        "items.{$index}.menu_item_name"
                    );

                    $order->items()->create([
                        'menu_item_name' => $menuItemName,
                        'item_price' => $this->itemPrice($menuItemName, $item['item_price']),
                        'quantity' => (int) $item['quantity'],
                    ]);
                }
            }

            $this->recalculate($order);

            return $order->fresh([
                'customer',
                'restaurant',
                'rider',
                'items',
            ]);
        }, 3);
    }

    public function getDashboardStats(): array
    {
        $activeStatuses = [
            'pending',
            'assigned',
            'preparing',
            'picked_up',
            'out_for_delivery',
        ];

        $activeOrders = FoodOrder::query()->whereNull('archived_at');
        $statusCounts = (clone $activeOrders)
            ->selectRaw('dispatch_status, COUNT(*) as aggregate')
            ->groupBy('dispatch_status')
            ->pluck('aggregate', 'dispatch_status')
            ->all();

        $today = now()->startOfDay();
        $ordersByDate = (clone $activeOrders)
            ->where('created_at', '>=', $today->copy()->subDays(6))
            ->get(['created_at', 'dispatch_status'])
            ->groupBy(fn (FoodOrder $order): string => $order->created_at->toDateString());

        return [
            'stats' => [
                'totalOrders' => (clone $activeOrders)->count(),
                'activeOrders' => (clone $activeOrders)->whereIn('dispatch_status', $activeStatuses)->count(),
                'deliveredOrders' => (clone $activeOrders)->where('dispatch_status', 'delivered')->count(),
                'pendingOrders' => $statusCounts['pending'] ?? 0,
                'onDeliveryOrders' => ($statusCounts['picked_up'] ?? 0)
                    + ($statusCounts['out_for_delivery'] ?? 0),
                'revenue' => (clone $activeOrders)->where('dispatch_status', 'delivered')->sum('total_bill'),
            ],
            'statusCounts' => [
                'delivered' => $statusCounts['delivered'] ?? 0,
                'inTransit' => ($statusCounts['picked_up'] ?? 0)
                    + ($statusCounts['out_for_delivery'] ?? 0),
                'preparing' => ($statusCounts['assigned'] ?? 0)
                    + ($statusCounts['preparing'] ?? 0),
                'pending' => $statusCounts['pending'] ?? 0,
                'cancelled' => $statusCounts['cancelled'] ?? 0,
            ],
            'weeklyOrders' => collect(range(6, 0))
                ->map(function (int $daysAgo) use ($today, $ordersByDate): array {
                    $date = $today->copy()->subDays($daysAgo);
                    $orders = $ordersByDate->get($date->toDateString(), collect());

                    return [
                        'day' => $date->format('D'),
                        'orders' => $orders->count(),
                        'delivered' => $orders->where('dispatch_status', 'delivered')->count(),
                    ];
                })
                ->all(),
            'liveDelivery' => (clone $activeOrders)->with([
                'customer:id,customer_name',
                'rider:id,rider_name',
            ])
                ->whereIn('dispatch_status', ['picked_up', 'out_for_delivery'])
                ->latest()
                ->first([
                    'id',
                    'dispatch_id',
                    'customer_id',
                    'rider_id',
                    'dispatch_status',
                ]),
            'recentOrders' => (clone $activeOrders)->with([
                'customer:id,customer_name',
                'restaurant:id,restaurant_name',
                'items:id,food_order_id,menu_item_name',
            ])
                ->latest()
                ->limit(5)
                ->get([
                    'id',
                    'dispatch_id',
                    'customer_id',
                    'restaurant_id',
                    'total_bill',
                    'dispatch_status',
                    'created_at',
                ]),
        ];
    }

    public function archive(FoodOrder $order): void
    {
        if (! $order->archived_at) {
            $order->forceFill(['archived_at' => now()])->save();
        }
    }

    public function restore(FoodOrder $order): void
    {
        if ($order->archived_at) {
            $order->forceFill(['archived_at' => null])->save();
        }
    }

    private function assignRider(): ?Rider
    {
        return Rider::query()
            ->where('is_available', true)
            ->inRandomOrder()
            ->lockForUpdate()
            ->first();
    }

    private function nextDispatchId(Connection $connection): string
    {
        $year = (int) now()->format('Y');

        $connection->table('dispatch_id_sequences')->insertOrIgnore([
            'year' => $year,
            'last_number' => 0,
        ]);
        do {
            $connection->table('dispatch_id_sequences')
                ->where('year', $year)
                ->increment('last_number');

            $number = $connection->table('dispatch_id_sequences')
                ->where('year', $year)
                ->value('last_number');
            $dispatchId = sprintf('FD-%d-%03d', $year, $number);
        } while ($connection->table('food_orders')->where('dispatch_id', $dispatchId)->exists());

        return $dispatchId;
    }

    private function recalculate(FoodOrder $order): void
    {
        $subtotal = $order->items()
            ->get()
            ->sum(
                fn (OrderItem $item) => (float) $item->item_price * $item->quantity
            );

        $subtotal = round($subtotal, 2);
        $deliveryFee = round((float) $order->delivery_fee, 2);

        $order->update([
            'subtotal' => $subtotal,
            'total_bill' => round($subtotal + $deliveryFee, 2),
        ]);
    }

    private function cleanAddress(string $address): string
    {
        return $this->cleanText($address, 'delivery_address');
    }

    private function cleanName(string $value, string $field): string
    {
        $cleaned = $this->cleanText($value, $field);

        return preg_replace_callback(
            "/(^|[\\s'-])(\\p{Ll})/u",
            fn (array $matches): string => $matches[1].mb_strtoupper($matches[2]),
            $cleaned
        ) ?? $cleaned;
    }

    private function cleanText(string $value, string $field): string
    {
        $plainText = strip_tags($value);
        $cleaned = preg_replace('/\s+/u', ' ', trim($plainText)) ?? trim($plainText);

        if ($cleaned === '') {
            throw ValidationException::withMessages([
                $field => ['This field must contain valid text.'],
            ]);
        }

        return mb_substr($cleaned, 0, 255);
    }

    private function itemPrice(string $menuItemName, int|float|string $submittedPrice): string
    {
        $menuPrice = MenuItem::query()
            ->where('name', $menuItemName)
            ->value('price');

        return $this->money(is_numeric($menuPrice) ? (string) $menuPrice : $submittedPrice);
    }

    private function money(int|float|string $value): string
    {
        return number_format((float) $value, 2, '.', '');
    }
}
