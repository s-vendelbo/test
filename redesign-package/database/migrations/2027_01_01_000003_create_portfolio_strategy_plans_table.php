<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('portfolio_strategy_plans')) {
            return;
        }

        Schema::create('portfolio_strategy_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('game', 20)->index();
            $table->string('item_name', 191);
            $table->string('side', 12)->default('buy');
            $table->decimal('entry_price', 14, 4);
            $table->decimal('target_price', 14, 4)->nullable();
            $table->decimal('stop_price', 14, 4)->nullable();
            $table->unsignedInteger('quantity')->default(1);
            $table->unsignedSmallInteger('horizon_days')->default(30);
            $table->string('status', 20)->default('planned');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'game', 'status'], 'psp_user_game_status_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('portfolio_strategy_plans');
    }
};
