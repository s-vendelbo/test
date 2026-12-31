<?php

namespace App\Console\Commands;

use App\Services\WeeklyInvestmentResearchService;
use Illuminate\Console\Command;

class PublishWeeklyInvestmentReport extends Command
{
    protected $signature = 'investment:publish-weekly {--game=all : cs2, rust, tf2 or all}';
    protected $description = 'Publish immutable weekly market investment research reports';

    public function handle(WeeklyInvestmentResearchService $service): int
    {
        $game = $this->option('game');
        $games = $game === 'all' ? ['cs2', 'rust', 'tf2'] : [$game];

        foreach ($games as $market) {
            if (!in_array($market, ['cs2', 'rust', 'tf2'], true)) {
                $this->error("Unsupported game: {$market}");
                return self::FAILURE;
            }

            $report = $service->publish($market);
            if (!$report) {
                $this->warn("{$market}: no report was published.");
                continue;
            }

            $this->info("{$market}: report {$report->week_key} has {$report->opportunities_count} opportunities from {$report->items_scanned} scanned listings.");
        }

        return self::SUCCESS;
    }
}
