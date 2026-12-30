<?php

namespace App\Console\Commands;

use App\Services\SteamCommunityCatalogueService;
use Illuminate\Console\Command;

class SyncSteamCommunityCatalogue extends Command
{
    protected $signature = 'steam:community-catalogue
                            {--start=0 : Starting result offset}
                            {--pages=5 : Number of pages to import}';

    protected $description = 'Import Steam Community Market catalogue items';

    public function handle(SteamCommunityCatalogueService $service): int
    {
        $start = max(0, (int) $this->option('start'));
        $pages = max(1, min(20, (int) $this->option('pages')));

        $this->info("Starting catalogue import at offset {$start}...");

        $result = $service->syncCatalogue($start, $pages);

        $this->newLine();
        $this->info('Catalogue import finished.');

        $this->table(
            ['Metric', 'Result'],
            [
                ['New items', $result['imported']],
                ['Updated items', $result['updated']],
                ['Skipped', $result['skipped']],
                ['Steam catalogue total', $result['total_count'] ?? 'Unknown'],
                ['Next offset', $result['next_start']],
                ['Rate limited', $result['rate_limited'] ? 'Yes' : 'No'],
            ]
        );

        $this->line(
            'To continue, use --start=' . $result['next_start']
        );

        return self::SUCCESS;
    }
}