<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('dispatch_id_sequences', function (Blueprint $table) {
            $table->unsignedSmallInteger('year')->primary();
            $table->unsignedInteger('last_number')->default(0);
        });

        $maxByYear = [];

        foreach (DB::connection()->table('food_orders')->pluck('dispatch_id') as $dispatchId) {
            if (preg_match('/^FD-(\d{4})-(\d+)$/', $dispatchId, $matches) === 1) {
                $year = (int) $matches[1];
                $maxByYear[$year] = max($maxByYear[$year] ?? 0, (int) $matches[2]);
            }
        }

        foreach ($maxByYear as $year => $lastNumber) {
            DB::connection()->table('dispatch_id_sequences')->insert([
                'year' => $year,
                'last_number' => $lastNumber,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('dispatch_id_sequences');
    }
};
