<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('opening_containers') && !Schema::hasColumn('opening_containers', 'stars_required')) {
            Schema::table('opening_containers', function (Blueprint $table) {
                $table->unsignedTinyInteger('stars_required')->nullable()->after('type');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('opening_containers') && Schema::hasColumn('opening_containers', 'stars_required')) {
            Schema::table('opening_containers', function (Blueprint $table) {
                $table->dropColumn('stars_required');
            });
        }
    }
};
