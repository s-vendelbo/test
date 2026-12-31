<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('opening_containers', function (Blueprint $table) {
            $table->id();
            $table->string('source_id', 100)->unique();
            $table->string('name');
            $table->string('market_hash_name', 191)->nullable()->index();
            $table->string('type', 30)->index();
            $table->unsignedTinyInteger('stars_required')->nullable();
            $table->text('image_url')->nullable();
            $table->text('description')->nullable();
            $table->json('contains')->nullable();
            $table->json('contains_rare')->nullable();
            $table->text('source_url')->nullable();
            $table->timestamp('synced_at')->nullable()->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('opening_containers');
    }
};
