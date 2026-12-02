<?php

namespace App\Http\Controllers;
use App\Http\Requests\StoreFoodOrderRequest;
use App\Http\Requests\UpdateFoodOrderRequest;
use App\Models\Customer;
use App\Models\FoodOrder;
use App\Models\Restaurant;
use App\Models\Rider;
use App\Services\FoodOrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class FoodOrderController extends Controller
{
    public function __construct(
        private FoodOrderService $foodOrderService
    ) {
    }

    /**
     * Display the food orders table.
     */
    public function index(Request $request): JsonResponse|InertiaResponse
    {
        $orders = FoodOrder::with([
            'customer',
            'restaurant',
            'rider',
            'items',
        ])
            ->latest()
            ->paginate($request->integer('per_page', 10));

        if (!$request->expectsJson()) {
            return Inertia::render('food-orders/index', [
                'foodOrders' => $orders,
                'success' => $request->session()->get('success'),
            ]);
        }

        return response()->json($orders);
    }

    /**
     * Display archived food orders.
     */
    public function archived(Request $request): InertiaResponse
    {
        $orders = FoodOrder::onlyTrashed()
            ->with([
                'customer',
                'restaurant',
                'rider',
                'items',
            ])
            ->orderByDesc('deleted_at')
            ->paginate($request->integer('per_page', 10));

        return Inertia::render('food-orders/archived', [
            'archivedOrders' => $orders,
        ]);
    }

    /**
     * Display the create food order form.
     */
    public function create(Request $request): JsonResponse|InertiaResponse
    {
        $statuses = [
            'pending',
            'assigned',
            'preparing',
            'picked_up',
            'out_for_delivery',
            'delivered',
            'cancelled',
        ];

        $riders = Rider::query()
            ->where('is_available', true)
            ->select('id', 'rider_name')
            ->orderBy('rider_name')
            ->limit(100)
            ->get();
        $nextDispatchId = $this->foodOrderService->previewNextDispatchId();

        if (!$request->expectsJson()) {
            return Inertia::render('food-orders/create', [
                'statuses' => $statuses,
                'riders' => $riders,
                'nextDispatchId' => $nextDispatchId,
            ]);
        }

        $customers = Customer::select('id', 'customer_name')
            ->orderBy('customer_name')
            ->limit(100)
            ->get();

        $restaurants = Restaurant::select('id', 'restaurant_name')
            ->orderBy('restaurant_name')
            ->limit(100)
            ->get();


        return response()->json([
            'customers' => $customers,
            'restaurants' => $restaurants,
            'available_riders' => $riders,
            'statuses' => $statuses,
            'next_dispatch_id' => $nextDispatchId,
        ]);
    }

    /**
     * Display a food order.
     */
    public function show(FoodOrder $food_order): InertiaResponse
    {
        return Inertia::render('food-orders/show', [
            'order' => $food_order->load([
                'customer',
                'restaurant',
                'rider',
                'items',
            ]),
        ]);
    }

    /**
     * Display the edit food order form.
     */
    public function edit(FoodOrder $food_order): InertiaResponse
    {
        $food_order->load([
            'customer',
            'restaurant',
            'rider',
            'items',
        ]);

        $riders = Rider::query()
            ->where('is_available', true)
            ->orWhere('id', $food_order->rider_id)
            ->select('id', 'rider_name')
            ->orderBy('rider_name')
            ->get();

        return Inertia::render('food-orders/edit', [
            'order' => $food_order,
            'riders' => $riders,
            'statuses' => [
                'pending',
                'assigned',
                'preparing',
                'picked_up',
                'out_for_delivery',
                'delivered',
                'cancelled',
            ],
        ]);
    }

    /**
     * Save a new food order.
     */
    public function store(
        StoreFoodOrderRequest $request
    ): JsonResponse|RedirectResponse {
        $order = $this->foodOrderService->create(
            $request->validated()
        );

        if (!$request->expectsJson()) {
            return redirect()
                ->route('food-orders.index')
                ->with('success', 'Food order created successfully.');
        }

        return response()->json([
            'message' => 'Food order created successfully.',
            'data' => $order,
        ], 201);
    }

    /**
     * Update an existing food order.
     */
    public function update(
        UpdateFoodOrderRequest $request,
        FoodOrder $food_order
    ): JsonResponse|RedirectResponse {
        $order = $this->foodOrderService->update(
            $food_order,
            $request->validated()
        );

        if (!$request->expectsJson()) {
            return redirect()
                ->route('food-orders.index')
                ->with('success', 'Food order updated successfully.');
        }

        return response()->json([
            'message' => 'Food order updated successfully.',
            'data' => $order,
        ]);
    }

    /**
     * Archive a food order without removing its data.
     */
    public function destroy(FoodOrder $food_order): RedirectResponse
    {
        $food_order->delete();

        return redirect()
            ->route('food-orders.index')
            ->with('success', 'Food order archived successfully.');
    }
}
