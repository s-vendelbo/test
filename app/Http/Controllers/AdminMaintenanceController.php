<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Cache;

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

    public function start()
    {
        $this->ensureAdmin();

        $status = Cache::get('admin.maintenance.status', []);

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
            'total_steps' => 10,
            'results' => [],
            'message' => 'Waiting for the Laravel scheduler to start the maintenance run.',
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

        return response()->json(
            Cache::get('admin.maintenance.status', ['state' => 'idle'])
        );
    }
}
