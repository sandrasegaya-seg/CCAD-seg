<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\FoodOrder;
use App\Models\OrderItem;
use App\Models\Restaurant;
use App\Models\Rider;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class FoodOrderService
{
    public function previewNextDispatchId(): string
    {
        $year = now()->year;
        $nextSequence = $this->latestDispatchSequence($year) + 1;

        return $this->formatDispatchId($year, $nextSequence);
    }

    public function create(array $data): FoodOrder
    {
        return DB::transaction(function () use ($data) {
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
            if (!empty($data['rider_id'])) {
                $rider = Rider::query()
                    ->where('is_available', true)
                    ->lockForUpdate()
                    ->find($data['rider_id']);

                if (!$rider) {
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

            $order = FoodOrder::create([
                'dispatch_id' => $this->nextDispatchId(),
                'customer_id' => $customer->id,
                'restaurant_id' => $restaurant->id,
                'rider_id' => $rider?->id,
                'delivery_fee' => $this->money($data['delivery_fee']),
                'subtotal' => 0,
                'total_bill' => 0,
                'dispatch_status' => $status,
            ]);

            foreach ($data['items'] as $index => $item) {
                $order->items()->create([
                    'menu_item_name' => $this->cleanText(
                        $item['menu_item_name'],
                        "items.{$index}.menu_item_name"
                    ),
                    'item_price' => $this->money($item['item_price']),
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

    private function nextDispatchId(): string
    {
        $year = now()->year;
        $timestamp = now();

        DB::table('dispatch_id_sequences')->insertOrIgnore([
            'sequence_year' => $year,
            'last_sequence' => 0,
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ]);

        $sequence = DB::table('dispatch_id_sequences')
            ->where('sequence_year', $year)
            ->lockForUpdate()
            ->firstOrFail();

        $nextSequence = max(
            (int) $sequence->last_sequence,
            $this->latestDispatchSequence($year)
        ) + 1;

        DB::table('dispatch_id_sequences')
            ->where('sequence_year', $year)
            ->update([
                'last_sequence' => $nextSequence,
                'updated_at' => $timestamp,
            ]);

        return $this->formatDispatchId($year, $nextSequence);
    }

    private function latestDispatchSequence(int $year): int
    {
        $prefix = sprintf('FD-%d-', $year);
        $highestSequence = (int) DB::table('dispatch_id_sequences')
            ->where('sequence_year', $year)
            ->value('last_sequence');

        $existingIds = FoodOrder::query()
            ->where('dispatch_id', 'like', $prefix.'%')
            ->pluck('dispatch_id');

        foreach ($existingIds as $dispatchId) {
            if (preg_match('/^FD-'.preg_quote((string) $year, '/').'-([0-9]+)$/', $dispatchId, $matches)) {
                $highestSequence = max($highestSequence, (int) $matches[1]);
            }
        }

        return $highestSequence;
    }

    private function formatDispatchId(int $year, int $sequence): string
    {
        return sprintf('FD-%d-%03d', $year, $sequence);
    }

    public function update(FoodOrder $order, array $data): FoodOrder
    {
        return DB::transaction(function () use ($order, $data) {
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
                        ->where('is_available', true)
                        ->lockForUpdate()
                        ->find($data['rider_id']);

                    if (!$rider) {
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
                && !$order->rider_id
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
                    $order->items()->create([
                        'menu_item_name' => $this->cleanText(
                            $item['menu_item_name'],
                            "items.{$index}.menu_item_name"
                        ),
                        'item_price' => $this->money($item['item_price']),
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

        $today = now()->startOfDay();
        $activityStart = $today->copy()->subDays(6);
        $activityByDate = FoodOrder::query()
            ->where('created_at', '>=', $activityStart)
            ->get(['created_at', 'dispatch_status'])
            ->groupBy(fn (FoodOrder $order) => $order->created_at->toDateString());
        $activity = collect(range(0, 6))
            ->map(function (int $daysAgo) use ($today, $activityByDate): array {
                $date = $today->copy()->subDays(6 - $daysAgo);
                $orders = $activityByDate->get($date->toDateString(), collect());

                return [
                    'date' => $date->toDateString(),
                    'label' => $date->format('D'),
                    'orders' => $orders->count(),
                    'delivered' => $orders->where('dispatch_status', 'delivered')->count(),
                ];
            })
            ->all();

        $statusCounts = FoodOrder::query()
            ->selectRaw('dispatch_status, COUNT(*) as aggregate')
            ->groupBy('dispatch_status')
            ->pluck('aggregate', 'dispatch_status');

        return [
            'stats' => [
                'totalOrders' => FoodOrder::count(),
                'activeOrders' => FoodOrder::whereIn('dispatch_status', $activeStatuses)->count(),
                'deliveredOrders' => FoodOrder::where('dispatch_status', 'delivered')->count(),
                'pendingOrders' => FoodOrder::whereIn('dispatch_status', ['pending', 'assigned'])->count(),
                'onDeliveryOrders' => FoodOrder::whereIn('dispatch_status', ['picked_up', 'out_for_delivery'])->count(),
                'revenue' => FoodOrder::where('dispatch_status', 'delivered')->sum('total_bill'),
            ],
            'activity' => $activity,
            'statusCounts' => [
                'delivered' => (int) $statusCounts->get('delivered', 0),
                'inTransit' => (int) ($statusCounts->get('picked_up', 0) + $statusCounts->get('out_for_delivery', 0)),
                'preparing' => (int) $statusCounts->get('preparing', 0),
                'pending' => (int) ($statusCounts->get('pending', 0) + $statusCounts->get('assigned', 0)),
                'cancelled' => (int) $statusCounts->get('cancelled', 0),
            ],
            'recentOrders' => FoodOrder::with([
                'customer:id,customer_name',
                'restaurant:id,restaurant_name',
                'items:id,food_order_id,menu_item_name,quantity',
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
    private function assignRider(): ?Rider
    {
        return Rider::query()
            ->where('is_available', true)
            ->inRandomOrder()
            ->lockForUpdate()
            ->first();
    }

    private function recalculate(FoodOrder $order): void
    {
        $subtotal = $order->items()
            ->get()
            ->sum(
                fn(OrderItem $item) =>
                    (float) $item->item_price * $item->quantity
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
            fn(array $matches): string => $matches[1] . mb_strtoupper($matches[2]),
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

    private function money(int|float|string $value): string
    {
        return number_format((float) $value, 2, '.', '');
    }
}
