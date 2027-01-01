<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;

class AdminController extends Controller
{
    public function index()
    {
        $user = request()->user();

        abort_unless(
            $user && in_array((int) $user->id, config('admin.user_ids', []), true),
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

            $table = 'market_items';
            $available = Schema::hasTable($table);
            $hasPrice = $available && Schema::hasColumn($table, 'min_price');
            $hasUpdated = $available && Schema::hasColumn($table, 'last_updated');
            $hasImage = $available && Schema::hasColumn($table, 'image_url');

            $pricing = [
                'total' => $available ? DB::table($table)->count() : null,
                'missing_or_zero' => $hasPrice
                    ? DB::table($table)->whereNull('min_price')->orWhere('min_price', '<=', 0)->count()
                    : null,
                'stale' => $hasUpdated
                    ? DB::table($table)->whereNull('last_updated')->orWhere('last_updated', '<', now()->subHours(24))->count()
                    : null,
                'future_timestamps' => $hasUpdated
                    ? DB::table($table)->where('last_updated', '>', now()->addMinutes(5))->count()
                    : null,
                'missing_images' => $hasImage
                    ? DB::table($table)->whereNull('image_url')->orWhere('image_url', '')->count()
                    : null,
                'latest_update' => $latestTimestamp($table, 'last_updated'),
            ];

            $sources = $available && Schema::hasColumn($table, 'source')
                ? DB::table($table)
                    ->select('source', DB::raw('COUNT(*) as total'))
                    ->groupBy('source')
                    ->orderByDesc('total')
                    ->limit(8)
                    ->get()
                : [];

            $gameBreakdown = $available && Schema::hasColumn($table, 'game')
                ? DB::table($table)
                    ->select('game')
                    ->selectRaw('COUNT(*) as total')
                    ->when($hasPrice, fn ($query) => $query->selectRaw('SUM(CASE WHEN min_price IS NOT NULL AND min_price > 0 THEN 1 ELSE 0 END) as priced'))
                    ->when($hasUpdated, fn ($query) => $query->selectRaw('SUM(CASE WHEN last_updated IS NOT NULL AND last_updated >= ? THEN 1 ELSE 0 END) as fresh', [now()->subHours(24)]))
                    ->when($hasUpdated, fn ($query) => $query->selectRaw('SUM(CASE WHEN last_updated IS NULL OR last_updated < ? THEN 1 ELSE 0 END) as stale', [now()->subHours(24)]))
                    ->groupBy('game')
                    ->orderBy('game')
                    ->get()
                : [];

            $sourceFreshness = $available && Schema::hasColumn($table, 'source') && $hasUpdated
                ? DB::table($table)
                    ->select('source')
                    ->selectRaw('COUNT(*) as total')
                    ->selectRaw('MAX(last_updated) as latest_update')
                    ->selectRaw('SUM(CASE WHEN last_updated IS NULL OR last_updated < ? THEN 1 ELSE 0 END) as stale', [now()->subHours(24)])
                    ->groupBy('source')
                    ->orderByDesc('total')
                    ->limit(12)
                    ->get()
                : [];

            return [
                'users' => $count('users'),
                'market_items' => $count('market_items'),
                'steam_market_items' => $count('steam_community_market_items'),
                'steam_inventory_items' => $count('steam_inventory_items'),
                'transactions' => $count('transactions'),
                'predictions' => $count('market_predictions'),
                'failed_jobs' => $count('failed_jobs'),
                'recent_users' => Schema::hasTable('users')
                    ? DB::table('users')->select('id', 'name', 'email', 'steam_name', 'steam_id', 'created_at')
                        ->latest('created_at')->limit(8)->get()
                    : [],
                'market_updated_at' => $pricing['latest_update'],
                'steam_market_updated_at' => $latestTimestamp('steam_community_market_items', 'last_synced_at'),
                'pricing' => $pricing,
                'market_sources' => $sources,
                'market_by_game' => $gameBreakdown,
                'market_source_freshness' => $sourceFreshness,
                'generated_at' => now()->toIso8601String(),
            ];
        });

        return Inertia::render('Admin/Index', [
            'stats' => $stats,
            'maintenance' => Cache::get('admin.maintenance.status', ['state' => 'idle']),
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
