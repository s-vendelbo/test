<?php

namespace App\Console\Commands;

use App\Services\SteamNewsIntelligenceService;
use Illuminate\Console\Command;
use Throwable;

class SyncSteamNewsIntelligence extends Command
{
    protected $signature = 'intelligence:sync-steam-news';
    protected $description = 'Collect relevant CS2 announcements from the official Steam News feed';

    public function handle(SteamNewsIntelligenceService $service): int
    {
        try {
            $result = $service->sync();
            $this->info("Steam news: {$result['fetched']} fetched, {$result['created']} new, {$result['updated']} updated, {$result['ignored']} not market-relevant.");
            return self::SUCCESS;
        } catch (Throwable $exception) {
            report($exception);
            $this->error('Steam news sync failed: ' . $exception->getMessage());
            return self::FAILURE;
        }
    }
}
