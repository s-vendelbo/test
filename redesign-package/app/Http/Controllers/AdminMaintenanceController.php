<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Cache;
use Throwable;

class AdminMaintenanceController extends Controller
{
    private function ensureAdmin(): void
    {
        abort_unless(
            request()->user()
                && in_array((int) request()->user()->id, config('admin.user_ids', []), true),
            403
        );
    }

    private function recoverStaleRun(array $status): array
    {
        $state = $status['state'] ?? 'idle';
        $timestamp = $state === 'queued'
            ? ($status['requested_at'] ?? null)
            : ($status['started_at'] ?? null);

        if (!in_array($state, ['queued', 'running'], true) || !$timestamp) {
            return $status;
        }

        try {
            $ageInMinutes = now()->diffInMinutes(\Illuminate\Support\Carbon::parse($timestamp));
        } catch (Throwable) {
            $ageInMinutes = 0;
        }

        $timeout = $state === 'queued' ? 15 : 195;

        if ($ageInMinutes <= $timeout) {
            return $status;
        }

        Cache::forget('admin.maintenance.requested');
        Cache::forget('admin.maintenance.runner');

        $status['state'] = 'failed';
        $status['current_step'] = null;
        $status['finished_at'] = now()->toIso8601String();
        $status['message'] = $state === 'queued'
            ? 'The refresh was not picked up by Laravel’s scheduler within 15 minutes. Check that the scheduler is running, then start a new refresh.'
            : 'The refresh stopped responding after more than three hours. Check the application logs before starting another run.';
        $status['results'] = $status['results'] ?? [];
        $status['results'][] = [
            'label' => 'Maintenance watchdog',
            'state' => 'failed',
            'exit_code' => null,
            'output' => $status['message'],
        ];

        Cache::put('admin.maintenance.status', $status, now()->addHours(6));

        return $status;
    }

    public function start()
    {
        $this->ensureAdmin();

        $status = $this->recoverStaleRun(Cache::get('admin.maintenance.status', []));

        if (in_array($status['state'] ?? 'idle', ['queued', 'running'], true)) {
            return response()->json([
                'message' => 'A maintenance run is already queued or running.',
                'status' => $status,
            ], 409);
        }

        $status = [
            'state' => 'queued',
            'requested_at' => now()->toIso8601String(),
            'started_at' => null,
            'finished_at' => null,
            'current_step' => null,
            'completed_steps' => 0,
            'total_steps' => 12,
            'results' => [],
            'message' => 'Waiting for the next maintenance tick. Updates run one step at a time to limit memory use.',
        ];

        Cache::put('admin.maintenance.status', $status, now()->addHours(6));

        if (!Cache::add('admin.maintenance.requested', true, now()->addHours(6))) {
            return response()->json([
                'message' => 'A maintenance request is already waiting to start.',
                'status' => Cache::get('admin.maintenance.status', $status),
            ], 409);
        }

        return response()->json(['status' => $status], 202);
    }

    public function status()
    {
        $this->ensureAdmin();

        $status = $this->recoverStaleRun(
            Cache::get('admin.maintenance.status', ['state' => 'idle'])
        );

        return response()->json($status);
    }
}
