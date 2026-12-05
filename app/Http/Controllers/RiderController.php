<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreRiderRequest;
use App\Http\Requests\UpdateRiderRequest;
use App\Models\Rider;
use App\Services\RiderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class RiderController extends Controller
{
    public function __construct(
        private RiderService $riderService
    ) {
    }

    public function index(Request $request): JsonResponse|InertiaResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);
        $search = trim($filters['search'] ?? '');
        $perPage = $filters['per_page'] ?? 10;
        $riders = $this->riderService->paginate($search, $perPage);

        if (! $request->expectsJson()) {
            return Inertia::render('riders/index', [
                'riders' => $riders,
                'summary' => $this->riderService->getSummary(),
                'filters' => ['search' => $search],
                'success' => $request->session()->get('success'),
            ]);
        }

        return response()->json($riders);
    }

    public function create(): JsonResponse
    {
        return response()->json([
            'fields' => [
                'rider_name' => 'required|string|max:255',
                'is_available' => 'boolean',
            ],
        ]);
    }

    public function store(StoreRiderRequest $request): JsonResponse|RedirectResponse
    {
        $rider = $this->riderService->create($request->validated());

        if (! $request->expectsJson()) {
            return redirect()
                ->route('riders.index')
                ->with('success', 'Rider added successfully.');
        }

        return response()->json([
            'message' => 'Rider created successfully.',
            'data' => $rider,
        ], 201);
    }

    public function update(
        UpdateRiderRequest $request,
        Rider $rider
    ): JsonResponse|RedirectResponse {
        $updatedRider = $this->riderService->update(
            $rider,
            $request->validated()
        );

        if (! $request->expectsJson()) {
            return redirect()
                ->route('riders.index')
                ->with('success', 'Rider updated successfully.');
        }

        return response()->json([
            'message' => 'Rider updated successfully.',
            'data' => $updatedRider,
        ]);
    }
}