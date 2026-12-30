<?php

namespace App\Console\Commands;
use Illuminate\Support\Facades\Cache;
use App\Models\PriceHistory;
use App\Models\Skin;
use App\Services\CurrencyConverter;
use App\Services\SteamMarketService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class SyncSteamPrices extends Command
{
    protected $signature = 'prices:sync-steam {--limit=20} {--name=}';

    protected $description = 'Synchronize CS2 skin prices from Steam Market';

    public function handle(
        SteamMarketService $steam,
        CurrencyConverter $converter
    ): int {
        $limit = max(1, (int) $this->option('limit'));

        $this->info('Starting Steam Market price synchronization...');

        try {
            $exchange = $converter->rateToDkk('USD');
            $usdToDkk = $exchange['rate'];

            $this->info(
                'USD to DKK exchange rate: ' . $usdToDkk
            );

            $recentCutoff = now()->subDay();

            $nameOption = trim((string) $this->option('name'));

if ($nameOption !== '') {
    $names = Skin::query()->where('game', 'cs2')->where('status', 'owned')
        ->where('market_hash_name', $nameOption)
        ->select('market_hash_name')
        ->distinct()
        ->pluck('market_hash_name');
} else {
    $names = Skin::query()->where('game', 'cs2')->where('status', 'owned')
        ->whereNotNull('market_hash_name')
        ->whereNotExists(function ($query) use ($recentCutoff) {
            $query->select(DB::raw(1))
                ->from('price_histories')
                ->whereColumn('price_histories.skin_id', 'skins.id')
                ->whereColumn('price_histories.user_id', 'skins.user_id')
                ->where('price_histories.provider', 'Steam')
                ->where('price_histories.currency', 'DKK')
                ->where('price_histories.captured_at', '>=', $recentCutoff);
        })
        ->select('market_hash_name')
        ->distinct()
        ->orderBy('market_hash_name')
        ->get()
        ->pluck('market_hash_name')
        ->reject(function ($name) {
            return Cache::has(
                'steam-unavailable-cs2-' . sha1($name)
            );
        })
        ->take($limit)
        ->values();
}

            if ($names->isEmpty()) {
                $this->info('No skins need a Steam price update.');
                return self::SUCCESS;
            }

            $updated = 0;
            $unavailable = 0;
            $failed = 0;

            foreach ($names as $index => $name) {
                try {
                    $this->line("Checking Steam: {$name}");

                    $result = $steam->getPrice($name);
if ($result === null) {
    $unavailable++;

    Cache::put(
        'steam-unavailable-cs2-' . sha1($name),
        true,
        now()->addHours(24)
    );

    $this->warn('No Steam price available. Skipping for 24 hours.');
} else {
                        $priceDkk = round(
                            $result['lowest_price_usd'] * $usdToDkk,
                            2
                        );

                        $now = now();

                        $skins = Skin::query()->where('game', 'cs2')->where('status', 'owned')
                            ->where('market_hash_name', $name)
                            ->get(['id', 'user_id']);

                        DB::transaction(function () use (
                            $skins,
                            $priceDkk,
                            $now,
                            &$updated
                        ) {
                            $rows = [];

                            foreach ($skins as $skin) {
                                $rows[] = [
                                    'user_id' => $skin->user_id,
                                    'skin_id' => $skin->id,
                                    'provider' => 'Steam',
                                    'price' => $priceDkk,
                                    'currency' => 'DKK',
                                    'captured_at' => $now,
                                    'created_at' => $now,
                                    'updated_at' => $now,
                                ];
                            }

                            foreach (array_chunk($rows, 500) as $batch) {
    PriceHistory::insert($batch);
}

// Update the current inventory valuation using Steam DKK.
// Steam prices are recorded in history, but do not
// overwrite the trusted Skinport valuation.

$updated += count($rows);
                        });

                        $this->info(
                            'Steam price saved: ' .
                            number_format($priceDkk, 2) . ' DKK'
                        );
                    }
                } catch (Throwable $exception) {
                    $failed++;

                    Log::warning('Steam price lookup failed', [
                        'market_hash_name' => $name,
                        'message' => $exception->getMessage(),
                    ]);

                    $this->warn($exception->getMessage());

                    if (str_contains($exception->getMessage(), 'rate limit')) {
                        $this->error('Steam rate limit reached. Stopping this run.');
                        break;
                    }
                }

                // Stay below Steam's commonly reported request limits.
                if ($index < $names->count() - 1) {
                    sleep(3);
                }
            }

            $this->newLine();
            $this->info('Steam synchronization completed.');
            $this->info("History records saved: {$updated}");
            $this->info("Unavailable prices: {$unavailable}");
            $this->info("Failed lookups: {$failed}");

            Log::info('Steam pricing sync completed', [
                'updated' => $updated,
                'unavailable' => $unavailable,
                'failed' => $failed,
            ]);

            return self::SUCCESS;

        } catch (Throwable $exception) {
            Log::error('Steam pricing sync failed', [
                'message' => $exception->getMessage(),
            ]);

            $this->error($exception->getMessage());

            return self::FAILURE;
        }
    }
}
