<?php

namespace App\\Http\\Controllers;

use Illuminate\\Support\\Facades\\Cache;
use Illuminate\\Support\\Facades\\DB;
use Illuminate\\Support\\Facades\\Schema;
use Inertia\\Inertia;

class AdminController extends Controller
{
    public function index()
    {
        $allowedEmails = config('admin.emails', []);
        $user = request()->user();

        abort_unless(
            $user && $user->email && in_array(strtolower($user->email), $allowedEmails, true),
            403
        );

        $stats = Cache::remember('admin.overview.stats', 60, function () {
            $count = fn (string $table) => Schema::hasTable($table)
                ? DB::table($table)->count()
                : null;

            $latestTimestamp = function (string $table, string $column) {
                if (!Schema::hasTable($table) || !Schema::hasColumn($table, $column)) {
                    return null;
                }

                return DB::table($table)->max($column);
            };

            return [
                'users' => $count('users'),
                'market_items' => $count('market_items'),
                'steam_market_items' => $count('steam_community_market_items'),
                'steam_inventory_items' => $count('steam_inventory_items'),
                'transactions' => $count('transactions'),
                'predictions' => $count('market_predictions'),
                'latest_user' => Schema::hasTable('users')
                    ? DB::table('users')->select('id', 'name', 'email', 'steam_name', 'created_at')
                        ->latest('created_at')->first()
                    : null,
                'recent_users' => Schema::hasTable('users')
                    ? DB::table('users')->select('id', 'name', 'email', 'steam_name', 'steam_id', 'created_at')
                        ->latest('created_at')->limit(8)->get()
                    : [],
                'market_updated_at' => $latestTimestamp('market_items', 'last_updated'),
                'steam_market_updated_at' => $latestTimestamp('steam_community_market_items', 'last_synced_at'),
                'generated_at' => now()->toIso8601String(),
            ];
        });

        return Inertia::render('Admin/Index', [
            'stats' => $stats,
            'system' => [
                'environment' => app()->environment(),
                'php' => PHP_VERSION,
                'laravel' => app()->version(),
                'database' => DB::connection()->getDriverName(),
                'cache' => config('cache.default'),
                'queue' => config('queue.default'),
                'timezone' => config('app.timezone'),
            ],
        ]);
    }
}
