<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('dispatch_id_sequences')) {
            Schema::create('dispatch_id_sequences', function (Blueprint $table) {
                $table->unsignedSmallInteger('year')->primary();
                $table->unsignedInteger('last_number')->default(0);
            });
        } elseif (
            Schema::hasColumn('dispatch_id_sequences', 'sequence_year')
            && Schema::hasColumn('dispatch_id_sequences', 'last_sequence')
        ) {
            Schema::table('dispatch_id_sequences', function (Blueprint $table) {
                $table->renameColumn('sequence_year', 'year');
                $table->renameColumn('last_sequence', 'last_number');
            });
        } elseif (
            ! Schema::hasColumn('dispatch_id_sequences', 'year')
            || ! Schema::hasColumn('dispatch_id_sequences', 'last_number')
        ) {
            throw new RuntimeException(
                'The dispatch_id_sequences table has an unsupported schema.'
            );
        }

        $connection = DB::connection();
        $maxByYear = [];

        foreach ($connection->table('food_orders')->pluck('dispatch_id') as $dispatchId) {
            if (preg_match('/^FD-(\d{4})-(\d+)$/', $dispatchId, $matches) === 1) {
                $year = (int) $matches[1];
                $maxByYear[$year] = max($maxByYear[$year] ?? 0, (int) $matches[2]);
            }
        }

        foreach ($maxByYear as $year => $lastNumber) {
            $sequence = $connection->table('dispatch_id_sequences')->where('year', $year);
            $currentNumber = $sequence->value('last_number');

            if ($currentNumber === null) {
                $connection->table('dispatch_id_sequences')->insert([
                    'year' => $year,
                    'last_number' => $lastNumber,
                ]);
            } elseif ((int) $currentNumber < $lastNumber) {
                $sequence->update(['last_number' => $lastNumber]);
            }
        }
    }

    public function down(): void
    {
        if (
            Schema::hasTable('dispatch_id_sequences')
            && Schema::hasColumn('dispatch_id_sequences', 'created_at')
            && Schema::hasColumn('dispatch_id_sequences', 'updated_at')
        ) {
            Schema::table('dispatch_id_sequences', function (Blueprint $table) {
                $table->renameColumn('year', 'sequence_year');
                $table->renameColumn('last_number', 'last_sequence');
            });

            return;
        }

        Schema::dropIfExists('dispatch_id_sequences');
    }
};
