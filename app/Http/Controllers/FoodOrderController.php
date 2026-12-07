<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreFoodOrderRequest;
use App\Http\Requests\UpdateFoodOrderRequest;
use App\Models\Customer;
use App\Models\FoodOrder;
use App\Models\MenuItem;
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
    ) {}

    /**
     * Display the food orders table.
     */
    public function index(Request $request): JsonResponse|InertiaResponse
    {
        $archived = $request->boolean('archived');
        $query = FoodOrder::with([
            'customer',
            'restaurant',
            'rider',
            'items',
        ]);

        $archived
            ? $query->whereNotNull('archived_at')
            : $query->whereNull('archived_at');

        $orders = $query
            ->latest()
            ->paginate($request->integer('per_page', 10))
            ->withQueryString();

        if (! $request->expectsJson()) {
            return Inertia::render('food-orders/index', [
                'foodOrders' => $orders,
                'archived' => $archived,
                'success' => $request->session()->get('success'),
            ]);
        }

        return response()->json($orders);
    }

    /**
     * Display the create food order form.
     */
    public function create(Request $request): JsonResponse|InertiaResponse
    {
        $riders = Rider::select('id', 'rider_name')
            ->where('is_available', true)
            ->orderBy('rider_name')
            ->get();
        $menuItems = MenuItem::query()
            ->orderBy('name')
            ->get(['name', 'price']);

        if (! $request->expectsJson()) {
            $customer = Customer::find($request->integer('customer_id'));
            $restaurant = Restaurant::find($request->integer('restaurant_id'));

            return Inertia::render('food-orders/create', [
                'statuses' => $this->statuses(),
                'riders' => $riders,
                'nextDispatchId' => $this->foodOrderService->nextDispatchIdPreview(),
                'menuItems' => $menuItems,
                'defaults' => [
                    'customer_name' => $customer?->customer_name ?? '',
                    'delivery_address' => $customer?->delivery_address ?? '',
                    'restaurant_name' => $restaurant?->restaurant_name ?? '',
                ],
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
            'menu_items' => $menuItems,
            'available_riders' => $riders,
            'statuses' => $this->statuses(),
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

        if (! $request->expectsJson()) {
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
        abort_if($food_order->archived_at, 404);

        $order = $this->foodOrderService->update(
            $food_order,
            $request->validated()
        );

        if (! $request->expectsJson()) {
            return redirect()
                ->route('food-orders.index')
                ->with('success', 'Food order updated successfully.');
        }

        return response()->json([
            'message' => 'Food order updated successfully.',
            'data' => $order,
        ]);
    }

    public function show(FoodOrder $food_order): InertiaResponse
    {
        return Inertia::render('food-orders/show', [
            'foodOrder' => $food_order->load([
                'customer',
                'restaurant',
                'rider',
                'items',
            ]),
        ]);
    }

    public function edit(FoodOrder $food_order): InertiaResponse
    {
        abort_if($food_order->archived_at, 404);

        $riders = Rider::query()
            ->where('is_available', true)
            ->when(
                $food_order->rider_id,
                fn ($query) => $query->orWhere(
                    $query->getModel()->getQualifiedKeyName(),
                    $food_order->rider_id
                )
            )
            ->orderBy('rider_name')
            ->get(['id', 'rider_name', 'is_available']);

        return Inertia::render('food-orders/create', [
            'statuses' => $this->statuses(),
            'riders' => $riders,
            'menuItems' => MenuItem::query()
                ->orderBy('name')
                ->get(['name', 'price']),
            'foodOrder' => $food_order->load([
                'customer',
                'restaurant',
                'rider',
                'items',
            ]),
        ]);
    }

    public function archive(Request $request, FoodOrder $food_order): RedirectResponse|JsonResponse
    {
        $this->foodOrderService->archive($food_order);

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Food order archived successfully.']);
        }

        return redirect()
            ->back()
            ->with('success', "{$food_order->dispatch_id} archived.");
    }

    public function restore(Request $request, FoodOrder $food_order): RedirectResponse|JsonResponse
    {
        $this->foodOrderService->restore($food_order);

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Food order restored successfully.']);
        }

        return redirect()
            ->back()
            ->with('success', "{$food_order->dispatch_id} restored.");
    }

    private function statuses(): array
    {
        return [
            'pending',
            'assigned',
            'preparing',
            'picked_up',
            'out_for_delivery',
            'delivered',
            'cancelled',
        ];
    }
}
