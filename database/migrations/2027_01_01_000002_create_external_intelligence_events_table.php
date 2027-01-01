<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('external_intelligence_events')) {
            return;
        }

        Schema::create('external_intelligence_events', function (Blueprint $table) {
            $table->id();
            $table->string('source', 40);
            $table->string('external_id', 100);
            $table->string('game', 20)->default('cs2')->index();
            $table->string('category', 40)->index();
            $table->string('title', 500);
            $table->text('url')->nullable();
            $table->text('summary')->nullable();
            $table->json('matched_terms')->nullable();
            $table->unsignedTinyInteger('relevance_score')->default(0)->index();
            $table->timestamp('published_at')->nullable()->index();
            $table->timestamp('captured_at');
            $table->string('content_hash', 64)->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->unique(['source', 'external_id'], 'ext_intel_source_id_uq');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('external_intelligence_events');
    }
};
