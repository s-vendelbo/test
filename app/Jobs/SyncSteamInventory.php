<?php

namespace App\Jobs;

use App\Models\User;
use App\Services\SteamInventoryService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class SyncSteamInventory implements ShouldQueue, ShouldBeUnique
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;

    public int $timeout = 9600;

    public array $backoff = [60, 300];

    public int $uniqueFor = 10800;

    public function __construct(
        public int $userId,
        public string $steamId,
        public string $game = 'cs2'
    ) {
    }

    public function uniqueId(): string
    {
        return "steam-inventory:{$this->userId}:{$this->game}";
    }

    public function handle(SteamInventoryService $inventory): void
    {
        $user = User::query()->find($this->userId);

        if (!$user || $user->steam_id !== $this->steamId) {
            return;
        }

        if (
            $user->steam_synced_at
            && $user->steam_synced_at->gt(now()->subHours(6))
        ) {
            return;
        }

        $result = $inventory->sync(
            $user->id,
            $user->steam_id,
            $this->game
        );

        if (($result['inventory_complete'] ?? false) !== true) {
            throw new RuntimeException(
                'Steam inventory sync did not confirm a complete inventory.'
            );
        }

        $user->forceFill([
            'steam_synced_at' => now(),
        ])->save();

        Log::info('Background Steam inventory sync completed', [
            'user_id' => $user->id,
            'game' => $this->game,
            'created' => $result['created'] ?? null,
            'updated' => $result['updated'] ?? null,
            'skipped' => $result['skipped'] ?? null,
        ]);
    }

    public function failed(Throwable $exception): void
    {
        Log::warning('Background Steam inventory sync failed', [
            'user_id' => $this->userId,
            'game' => $this->game,
            'message' => $exception->getMessage(),
        ]);
    }
}