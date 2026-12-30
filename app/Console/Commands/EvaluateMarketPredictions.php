<?php

namespace App\Console\Commands;

use App\Models\MarketPrediction;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class EvaluateMarketPredictions extends Command
{
    protected $signature = 'market:evaluate-predictions
                            {--limit=500 : Maximum number of predictions to evaluate}
                            {--dry-run : Preview evaluations without saving them}';

    protected $description = 'Evaluate matured market predictions against actual Skinport prices';

    public function handle(): int
    {
        $limit = max(1, (int) $this->option('limit'));
        $dryRun = (bool) $this->option('dry-run');

        $predictions = MarketPrediction::query()
            ->whereHas('marketItem', function ($query) {
                $query->where('game', 'cs2');
            })
            ->where('provider', 'Skinport')
            ->where('status', 'pending')
            ->whereNotNull('target_at')
            ->where('target_at', '<=', now())
            ->orderBy('target_at')
            ->limit($limit)
            ->get();

        $evaluated = 0;
        $waiting = 0;
        $directionCorrect = 0;
        $directionChecked = 0;
        $totalError = 0;

        foreach ($predictions as $prediction) {
            $actual = DB::table('market_price_histories')
                ->where('market_item_id', $prediction->market_item_id)
                ->where('provider', $prediction->provider)
                ->where('currency', $prediction->currency)
                ->where('price', '>', 0)
                ->where('recorded_at', '>=', $prediction->target_at)
                ->where('recorded_at', '<=', $prediction->target_at->copy()->addDays(7))
                ->whereNotExists(function ($flags) use ($prediction) {
                    $flags->selectRaw('1')
                        ->from('market_price_flags as flags')
                        ->whereColumn(
                            'flags.market_item_id',
                            'market_price_histories.market_item_id'
                        )
                        ->where('flags.provider', $prediction->provider)
                        ->where('flags.currency', $prediction->currency)
                        ->where('flags.status', 'suspicious')
                        ->whereNull('flags.reviewed_at')
                        ->whereRaw(
                            'ABS(market_price_histories.price - flags.observed_price) <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)'
                        );
                })
                ->orderBy('recorded_at')
                ->value('price');

            if ($actual === null) {
                $waiting++;
                continue;
            }

            $actual = (float) $actual;
            $expected = (float) $prediction->expected_sell_price;
            $buy = (float) $prediction->buy_price;

            if ($expected > 0) {
                $totalError += abs(($actual - $expected) / $expected) * 100;
            }

            $predictedDirection = $expected <=> $buy;
            $actualDirection = $actual <=> $buy;

            $directionChecked++;

            if ($predictedDirection === $actualDirection) {
                $directionCorrect++;
            }

            if (!$dryRun) {
                $prediction->actual_price = $actual;
                $prediction->evaluated_at = now();
                $prediction->status = 'evaluated';
                $prediction->save();
            }

            $evaluated++;
        }

        $this->info($dryRun ? 'DRY RUN â€” nothing was saved.' : 'Evaluation completed.');
        $this->info("Predictions evaluated: {$evaluated}");
        $this->info("Waiting for valid target-date prices: {$waiting}");

        if ($evaluated > 0) {
            $this->info(
                'Average absolute percentage error: ' .
                number_format($totalError / $evaluated, 2) . '%'
            );

            if ($directionChecked > 0) {
                $this->info(
                    'Directional accuracy: ' .
                    number_format(($directionCorrect / $directionChecked) * 100, 2) .
                    '% (' . $directionCorrect . '/' . $directionChecked . ')'
                );
            }
        }

        return self::SUCCESS;
    }
}
