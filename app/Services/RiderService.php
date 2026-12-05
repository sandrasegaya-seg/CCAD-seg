<?php

namespace App\Services;

use App\Models\Rider;
use Illuminate\Support\Facades\DB;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

class RiderService
{
    private const ACTIVE_STATUSES = [
        'pending',
        'assigned',
        'preparing',
        'picked_up',
        'out_for_delivery',
    ];

    public function create(array $data): Rider
    {
        $connection = DB::connection();

        return $connection->transaction(function () use ($data, $connection) {
            return Rider::on($connection->getName())->create([
                'rider_name' => $this->cleanText($data['rider_name']),
                'is_available' => $data['is_available'] ?? true,
            ]);
        }, 3);
    }

    public function update(Rider $rider, array $data): Rider
    {
        $connection = DB::connection();

        return $connection->transaction(function () use ($rider, $data, $connection) {
            $rider = Rider::on($connection->getName())
                ->whereKey($rider->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (
                array_key_exists('is_available', $data)
                && ! $data['is_available']
                && $rider->foodOrders()
                    ->whereIn('dispatch_status', self::ACTIVE_STATUSES)
                    ->exists()
            ) {
                throw ValidationException::withMessages([
                    'is_available' => [
                        'A rider with active dispatches cannot be marked unavailable.',
                    ],
                ]);
            }

            $updates = $data;

            if (array_key_exists('rider_name', $updates)) {
                $updates['rider_name'] = $this->cleanText($updates['rider_name']);
            }

            $rider->update($updates);

            return $rider->fresh();
        }, 3);
    }

    public function paginate(string $search, int $perPage = 10): LengthAwarePaginator
    {
        $connection = DB::connection();
        $activeOrders = $connection->table('food_orders')
            ->select('rider_id')
            ->selectRaw('COUNT(*) as active_dispatches_count')
            ->whereIn('dispatch_status', self::ACTIVE_STATUSES)
            ->groupBy('rider_id');

        return $connection->table('riders')
            ->leftJoinSub($activeOrders, 'active_orders', function ($join) {
                $join->on('riders.id', '=', 'active_orders.rider_id');
            })
            ->select([
                'riders.id',
                'riders.rider_name',
                'riders.is_available',
                'riders.created_at',
            ])
            ->selectRaw('COALESCE(active_orders.active_dispatches_count, 0) as active_dispatches_count')
            ->when($search !== '', function ($query) use ($search) {
                $query->where('riders.rider_name', 'like', "%{$search}%");
            })
            ->orderBy('riders.rider_name')
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (object $rider): array => [
                'id' => (int) $rider->id,
                'rider_name' => $rider->rider_name,
                'is_available' => (bool) $rider->is_available,
                'active_dispatches_count' => (int) $rider->active_dispatches_count,
                'created_at' => $rider->created_at,
            ]);
    }

    public function getSummary(): array
    {
        $summary = DB::connection()->table('riders')
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('COALESCE(SUM(CASE WHEN is_available = 1 THEN 1 ELSE 0 END), 0) as available')
            ->first();

        return [
            'total' => (int) $summary->total,
            'available' => (int) $summary->available,
        ];
    }

    private function cleanText(string $value): string
    {
        $plainText = strip_tags($value);
        $cleaned = preg_replace('/\s+/u', ' ', trim($plainText)) ?? trim($plainText);

        if ($cleaned === '') {
            throw ValidationException::withMessages([
                'rider_name' => ['The rider name must contain non-HTML text.'],
            ]);
        }

        return mb_substr($cleaned, 0, 255);
    }
}
