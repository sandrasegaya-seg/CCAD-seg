<?php

namespace App\Http\Controllers;

use App\Services\DirectoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DirectoryController extends Controller
{
    public function __construct(private DirectoryService $directoryService)
    {
    }

    public function restaurants(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
        ]);
        $search = trim($filters['search'] ?? '');

        return Inertia::render('restaurants/index', [
            'restaurants' => $this->directoryService->paginateRestaurants($search),
            'summary' => $this->directoryService->getSummary(),
            'filters' => ['search' => $search],
            'success' => $request->session()->get('success'),
        ]);
    }

    public function customers(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
        ]);
        $search = trim($filters['search'] ?? '');

        return Inertia::render('customers/index', [
            'customers' => $this->directoryService->paginateCustomers($search),
            'summary' => $this->directoryService->getSummary(),
            'filters' => ['search' => $search],
            'success' => $request->session()->get('success'),
        ]);
    }
}
