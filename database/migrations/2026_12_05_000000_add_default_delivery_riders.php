<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private const RIDER_NAMES = [
        'Jorey Caro',
        'Arjay Salanap',
    ];

    public function up(): void
    {
        $connection = DB::connection();
        $now = now();

        foreach (self::RIDER_NAMES as $riderName) {
            $exists = $connection->table('riders')
                ->where('rider_name', $riderName)
                ->exists();

            if ($exists) {
                continue;
            }

            $connection->table('riders')->insert([
                'rider_name' => $riderName,
                'is_available' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

};
