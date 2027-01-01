<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('investment_reports')) {
            Schema::create('investment_reports', function (Blueprint $table) {
                $table->id();
                $table->string('game', 20)->index();
                $table->string('provider', 40)->default('Skinport');
                $table->string('week_key', 12);
                $table->string('model_version', 40);
                $table->string('status', 20)->default('published');
                $table->timestamp('published_at')->index();
                $table->unsignedInteger('items_scanned')->default(0);
                $table->unsignedInteger('eligible_items')->default(0);
                $table->unsignedInteger('opportunities_count')->default(0);
                $table->json('summary')->nullable();
                $table->timestamps();
                $table->unique(['game', 'week_key'], 'ir_game_week_uq');
            });
        }

        if (!Schema::hasTable('investment_report_opportunities')) {
            Schema::create('investment_report_opportunities', function (Blueprint $table) {
                $table->id();
                $table->foreignId('investment_report_id')->constrained('investment_reports')->cascadeOnDelete();
                $table->foreignId('market_item_id')->nullable()->constrained('market_items')->nullOnDelete();
                $table->string('item_name', 191);
                $table->text('image_url')->nullable();
                $table->string('currency', 8);
                $table->decimal('entry_price', 14, 4);
                $table->decimal('expected_price_7d', 14, 4)->nullable();
                $table->decimal('expected_price_30d', 14, 4)->nullable();
                $table->decimal('expected_price_90d', 14, 4)->nullable();
                $table->decimal('expected_net_roi_7d', 9, 3)->nullable();
                $table->decimal('expected_net_roi_30d', 9, 3)->nullable();
                $table->decimal('expected_net_roi_90d', 9, 3)->nullable();
                $table->unsignedTinyInteger('confidence_score')->nullable();
                $table->unsignedTinyInteger('risk_score')->nullable();
                $table->decimal('opportunity_score', 9, 3)->nullable();
                $table->json('forecast_snapshot');
                $table->json('tracking_snapshot')->nullable();
                $table->timestamps();
                $table->unique(['investment_report_id', 'market_item_id'], 'ir_op_report_item_uq');
                $table->index(['investment_report_id', 'opportunity_score'], 'ir_op_report_score_idx');
            });
        } else {
            // MySQL can leave the table in place when a migration fails while adding an index.
            $indexes = collect(Schema::getIndexes('investment_report_opportunities'))
                ->pluck('name')
                ->all();

            if (!in_array('ir_op_report_item_uq', $indexes, true)) {
                Schema::table('investment_report_opportunities', function (Blueprint $table) {
                    $table->unique(['investment_report_id', 'market_item_id'], 'ir_op_report_item_uq');
                });
            }

            if (!in_array('ir_op_report_score_idx', $indexes, true)) {
                Schema::table('investment_report_opportunities', function (Blueprint $table) {
                    $table->index(['investment_report_id', 'opportunity_score'], 'ir_op_report_score_idx');
                });
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('investment_report_opportunities');
        Schema::dropIfExists('investment_reports');
    }
};
