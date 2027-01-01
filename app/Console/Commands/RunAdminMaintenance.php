<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class RunAdminMaintenance extends Command
{
    protected $signature = 'admin:run-maintenance';

    protected $description = 'Run an administrator-requested refresh of market and catalogue data';

    public function handle(): int
    {
        if (!Cache::get('admin.maintenance.requested')) {
            return self::SUCCESS;
        }

        // Cache::add is atomic and prevents two scheduler processes running the same request.
        if (!Cache::add('admin.maintenance.runner', true, now()->addHours(3))) {
            return self::SUCCESS;
        }

        $steps = [
            ['label' => 'CS2 market catalogue and prices', 'command' => 'market:sync'],
            ['label' => 'Rust market catalogue and prices', 'command' => 'market:sync-rust'],
            ['label' => 'TF2 market catalogue and prices', 'command' => 'market:sync-tf2'],
            ['label' => 'Steam market catalogue prices (up to 20 items)', 'command' => 'market:sync-steam', 'arguments' => ['--limit' => 20]],
            ['label' => 'Your tracked CS2 prices', 'command' => 'prices:sync'],
            ['label' => 'Your tracked Steam prices (up to 20 items)', 'command' => 'prices:sync-steam', 'arguments' => ['--limit' => 20]],
            ['label' => 'Steam Community catalogue (5 pages)', 'command' => 'steam:community-catalogue', 'arguments' => ['--pages' => 5]],
            ['label' => 'CS2 opening catalogue', 'command' => 'opening:sync-catalogue'],
            ['label' => 'Market cache refresh', 'command' => 'market:warm-cache'],
            ['label' => 'Watchlist price alerts', 'command' => 'prices:check-alerts'],
            ['label' => 'Steam News external intelligence', 'command' => 'intelligence:sync-steam-news'],
            ['label' => 'Evaluate 7/30/90-day investment forecasts', 'command' => 'investment:evaluate'],
        ];

        $status = Cache::get('admin.maintenance.status', []);
        $status = array_merge($status, [
            'state' => 'running',
            'started_at' => now()->toIso8601String(),
            'current_step' => null,
            'completed_steps' => 0,
            'total_steps' => count($steps),
            'message' => 'Refreshing market data. Existing price validation remains enabled.',
            'results' => [],
        ]);
        Cache::put('admin.maintenance.status', $status, now()->addHours(6));
        Cache::forget('admin.maintenance.requested');

        $failed = false;

        try {
            foreach ($steps as $index => $step) {
                $status['current_step'] = $step['label'];
                Cache::put('admin.maintenance.status', $status, now()->addHours(6));

                try {
                    $exitCode = Artisan::call($step['command'], $step['arguments'] ?? []);
                    $output = trim(Artisan::output());
                    $ok = $exitCode === self::SUCCESS;

                    if (!$ok) {
                        $failed = true;
                    }

                    $status['results'][] = [
                        'label' => $step['label'],
                        'state' => $ok ? 'success' : 'failed',
                        'exit_code' => $exitCode,
                        'output' => Str::limit($output, 1800),
                    ];
                } catch (Throwable $exception) {
                    $failed = true;
                    report($exception);
                    $status['results'][] = [
                        'label' => $step['label'],
                        'state' => 'failed',
                        'exit_code' => null,
                        'output' => Str::limit($exception->getMessage(), 1800),
                    ];
                }

                $status['completed_steps'] = $index + 1;
                Cache::put('admin.maintenance.status', $status, now()->addHours(6));
            }

            Cache::forget('admin.overview.stats');
            Cache::forget('opening:catalogue:roi:v2');

            $status['state'] = $failed ? 'completed_with_errors' : 'completed';
            $status['current_step'] = null;
            $status['finished_at'] = now()->toIso8601String();
            $status['message'] = $failed
                ? 'Refresh finished, but one or more steps failed. Review the results below.'
                : 'All refresh steps completed successfully.';
            Cache::put('admin.maintenance.status', $status, now()->addHours(6));

            Log::info('Admin maintenance run completed', [
                'state' => $status['state'],
                'results' => $status['results'],
            ]);

            return $failed ? self::FAILURE : self::SUCCESS;
        } finally {
            Cache::forget('admin.maintenance.runner');
        }
    }
}
