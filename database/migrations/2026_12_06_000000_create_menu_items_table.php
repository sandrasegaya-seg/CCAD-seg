<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu_items', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->decimal('price', 10, 2);
            $table->timestamps();
        });

        $now = now();

        DB::table('menu_items')->insert([
            ['name' => 'Matcha', 'price' => '120.00', 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Milk Tea', 'price' => '100.00', 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Iced Coffee', 'price' => '110.00', 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Mango Smoothie', 'price' => '130.00', 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Chocolate Cake', 'price' => '150.00', 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('menu_items');
    }
};
