<?php

namespace App\Http\Controllers;

use App\Models\FoodOrder;
use App\Services\TrackingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TrackingController extends Controller
{
    private const STATUSES = [
        'pending',
        'assigned',
        'preparing',
        'picked_up',
        'out_for_delivery',
        'delivered',
        'cancelled',
    ];

    public function __construct(private TrackingService $trackingService)
    {
    }

    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', 'in:active,in_transit,all,pending,assigned,preparing,picked_up,out_for_delivery,delivered,cancelled'],
        ]);
        $search = trim($filters['search'] ?? '');
        $status = $filters['status'] ?? 'active';

        return Inertia::render('tracking/index', [
            'orders' => $this->trackingService->paginate($search, $status),
            'summary' => $this->trackingService->getSummary(),
            'filters' => ['search' => $search, 'status' => $status],
            'statuses' => self::STATUSES,
            'success' => $request->session()->get('success'),
        ]);
    }

    public function update(Request $request, FoodOrder $food_order): RedirectResponse
    {
        $validated = $request->validate([
            'dispatch_status' => ['required', 'string', 'in:'.implode(',', self::STATUSES)],
        ]);

        $this->trackingService->updateStatus($food_order, $validated['dispatch_status']);

        return redirect()
            ->route('tracking.index', $request->only(['search', 'status', 'page']))
            ->with('success', "{$food_order->dispatch_id} status updated.");
    }
}
