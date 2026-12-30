<?php

namespace App\Console\Commands;

use App\Services\PriceAlertService;
use Illuminate\Console\Command;

class CheckPriceAlerts extends Command
{
    protected $signature = 'prices:check-alerts';

    protected $description = 'Check watchlist target prices and trigger price alerts';

    public function handle(PriceAlertService $alertService): int
    {
        $this->info('Checking watchlist price targets...');

        $triggered = $alertService->check();

        $this->info("Price alerts triggered: {$triggered}");

        return self::SUCCESS;
    }
}
