<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('menu_items')
            ->where('name', 'Mango Smoothie')
            ->update(['name' => 'Mango Shake']);
    }

    public function down(): void
    {
        DB::table('menu_items')
            ->where('name', 'Mango Shake')
            ->update(['name' => 'Mango Smoothie']);
    }
};
