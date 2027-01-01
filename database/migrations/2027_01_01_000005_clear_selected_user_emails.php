<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('users') || ! Schema::hasColumn('users', 'email')) {
            return;
        }

        Schema::table('users', function (Blueprint $table): void {
            $table->string('email')->nullable()->change();
        });

        DB::table('users')
            ->whereIn('email', [
                's-vendelbo@outlook.com',
                's@s.dk',
            ])
            ->update(['email' => null]);
    }

    public function down(): void
    {
        // Intentionally irreversible: the two original email values are not
        // restored, and the column remains nullable to avoid inventing data.
    }
};
