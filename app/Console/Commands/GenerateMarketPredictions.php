<?php

namespace App\Console\Commands;

use App\Models\MarketItem;
use App\Services\MarketPredictionService;
use Illuminate\Console\Command;

class GenerateMarketPredictions extends Command
{
    protected $signature = 'market:generate-predictions
                            {--limit=100 : Maximum number of skins to process}';

    protected $description = 'Generate short-term and long-term Skinport market predictions';

    public function handle(MarketPredictionService $predictionService): int
    {
        $limit = max(1, (int) $this->option('limit'));

        $items = MarketItem::query()
            ->where('game', 'cs2')
            ->whereNotNull('min_price')
            ->where('min_price', '>', 0)
            ->where('source', 'Skinport')
            ->orderByDesc('quantity')
            ->limit($limit)
            ->get();

        $created = 0;
        $skipped = 0;

        foreach ($items as $item) {
            foreach (['short_term', 'long_term'] as $strategy) {
                $prediction = $predictionService->generate($item, $strategy);

                if ($prediction) {
                    $created++;
                } else {
                    $skipped++;
                }
            }
        }

        $this->info("Predictions created: {$created}");
        $this->info("Skipped forecasts: {$skipped}");

        return self::SUCCESS;
    }
}
