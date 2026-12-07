<?php

namespace App\Http\Controllers;

use App\Models\FoodOrder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TrackingController extends Controller
{
    private const ACTIVE_STATUSES = [
        'pending',
        'assigned',
        'preparing',
        'picked_up',
        'out_for_delivery',
    ];

    public function __invoke(Request $request): Response
    {
        $foodOrders = FoodOrder::query()
            ->with([
                'customer:id,customer_name',
                'restaurant:id,restaurant_name',
                'rider:id,rider_name',
            ])
            ->whereIn('dispatch_status', self::ACTIVE_STATUSES)
            ->latest()
            ->paginate($request->integer('per_page', 10))
            ->withQueryString();

        $statusCounts = FoodOrder::query()
            ->whereIn('dispatch_status', self::ACTIVE_STATUSES)
            ->selectRaw('dispatch_status, COUNT(*) as aggregate')
            ->groupBy('dispatch_status')
            ->pluck('aggregate', 'dispatch_status');

        return Inertia::render('tracking/index', [
            'foodOrders' => $foodOrders,
            'statusCounts' => [
                'pending' => (int) ($statusCounts->get('pending', 0) + $statusCounts->get('assigned', 0)),
                'preparing' => (int) $statusCounts->get('preparing', 0),
                'onTheWay' => (int) ($statusCounts->get('picked_up', 0) + $statusCounts->get('out_for_delivery', 0)),
            ],
        ]);
    }
}
