<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['portfolio_snapshots', 'steam_community_portfolio_snapshots'] as $tableName) {
            if (Schema::hasTable($tableName) && !Schema::hasColumn($tableName, 'pricing_version')) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->unsignedTinyInteger('pricing_version')->default(1)->index();
                });
            }
        }
    }

    public function down(): void
    {
        foreach (['portfolio_snapshots', 'steam_community_portfolio_snapshots'] as $tableName) {
            if (Schema::hasTable($tableName) && Schema::hasColumn($tableName, 'pricing_version')) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->dropColumn('pricing_version');
                });
            }
        }
    }
};
