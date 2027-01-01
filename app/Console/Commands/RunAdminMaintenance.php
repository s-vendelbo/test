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

        // Process exactly one step per scheduler invocation. This lets the PHP process
        // exit between imports so memory from a large API response is reclaimed.
        if (!Cache::add('admin.maintenance.runner', true, now()->addMinutes(15))) {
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
        $status['state'] = 'running';
        $status['started_at'] = $status['started_at'] ?? now()->toIso8601String();
        $status['total_steps'] = count($steps);
        $status['completed_steps'] = (int) ($status['completed_steps'] ?? 0);
        $status['results'] = $status['results'] ?? [];
        $status['message'] = 'Refreshing market data in small scheduled steps. Each step runs in its own scheduler process.';

        $index = $status['completed_steps'];

        if (!isset($steps[$index])) {
            $status['state'] = 'completed';
            $status['current_step'] = null;
            $status['finished_at'] = now()->toIso8601String();
            $status['message'] = 'All refresh steps completed successfully.';
            Cache::put('admin.maintenance.status', $status, now()->addHours(6));
            Cache::forget('admin.maintenance.requested');
            Cache::forget('admin.maintenance.runner');
            return self::SUCCESS;
        }

        $step = $steps[$index];
        $status['current_step'] = $step['label'];
        Cache::put('admin.maintenance.status', $status, now()->addHours(6));

        try {
            $exitCode = Artisan::call($step['command'], $step['arguments'] ?? []);
            $output = trim(Artisan::output());
            $ok = $exitCode === self::SUCCESS;

            $status['results'][] = [
                'label' => $step['label'],
                'state' => $ok ? 'success' : 'failed',
                'exit_code' => $exitCode,
                'output' => Str::limit($output, 1800),
            ];
        } catch (Throwable $exception) {
            $ok = false;
            report($exception);
            $status['results'][] = [
                'label' => $step['label'],
                'state' => 'failed',
                'exit_code' => null,
                'output' => Str::limit($exception->getMessage(), 1800),
            ];
        }

        $status['completed_steps'] = $index + 1;
        $status['current_step'] = null;
        $status['had_errors'] = (bool) ($status['had_errors'] ?? false) || !$ok;

        if ($status['completed_steps'] >= count($steps)) {
            Cache::forget('admin.overview.stats');
            Cache::forget('opening:catalogue:roi:v2');
            $status['state'] = $status['had_errors'] ? 'completed_with_errors' : 'completed';
            $status['finished_at'] = now()->toIso8601String();
            $status['message'] = $status['had_errors']
                ? 'Refresh finished, but one or more steps failed. Review the results below.'
                : 'All refresh steps completed successfully.';
            Cache::forget('admin.maintenance.requested');
            Log::info('Admin maintenance run completed', [
                'state' => $status['state'],
                'results' => $status['results'],
            ]);
        } else {
            $status['message'] = 'Step ' . $status['completed_steps'] . ' of ' . count($steps) . ' completed. The next step will run on the next maintenance tick.';
        }

        Cache::put('admin.maintenance.status', $status, now()->addHours(6));
        Cache::forget('admin.maintenance.runner');

        return $ok ? self::SUCCESS : self::FAILURE;
    }
}
