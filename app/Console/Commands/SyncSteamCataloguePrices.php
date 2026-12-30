<?php

namespace App\Console\Commands;

use App\Models\MarketItem;
use App\Models\MarketPriceHistory;
use App\Services\CurrencyConverter;
use App\Services\SteamMarketService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class SyncSteamCataloguePrices extends Command
{
    protected $signature = 'market:sync-steam {--limit=20}';

    protected $description = 'Synchronize global CS2 catalogue prices from Steam Market';

    public function handle(
        SteamMarketService $steam,
        CurrencyConverter $converter
    ): int {
        $limit = max(1, (int) $this->option('limit'));

        $this->info('Starting global Steam catalogue synchronization...');

        try {
            $exchange = $converter->rateToDkk('USD');
            $usdToDkk = $exchange['rate'];

            $this->info("USD to DKK exchange rate: {$usdToDkk}");

            $recentCutoff = now()->subDay();

            $items = MarketItem::query()->where('game', 'cs2')
                ->whereNotNull('market_hash_name')
                ->whereNotExists(function ($query) use ($recentCutoff) {
                    $query->selectRaw('1')
                        ->from('market_price_histories')
                        ->whereColumn(
                            'market_price_histories.market_item_id',
                            'market_items.id'
                        )
                        ->where('market_price_histories.provider', 'Steam')
                        ->where('market_price_histories.recorded_at', '>=', $recentCutoff);
                })
                ->orderBy('market_hash_name')
                ->limit(50000)
                ->get(['id', 'market_hash_name']);

            $items = $items
                ->reject(fn ($item) => Cache::has(
                    'steam-catalogue-unavailable-cs2-' . sha1($item->market_hash_name)
                ))
                ->take($limit)
                ->values();

            if ($items->isEmpty()) {
                $this->info('No catalogue items need a Steam price update.');
                return self::SUCCESS;
            }

            $updated = 0;
            $unavailable = 0;
            $failed = 0;

            foreach ($items as $index => $item) {
                $name = $item->market_hash_name;

                try {
                    $this->line("Checking Steam: {$name}");

                    $result = $steam->getPrice($name);

                    if ($result === null) {
                        $unavailable++;

                        Cache::put(
                            'steam-catalogue-unavailable-cs2-' . sha1($name),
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

                        MarketPriceHistory::updateOrCreate(
                            [
                                'market_item_id' => $item->id,
                                'provider' => 'Steam',
                                'recorded_at' => $now->copy()->startOfHour(),
                            ],
                            [
                                'price' => $priceDkk,
                                'currency' => 'DKK',
                                'quantity' => $result['volume'],
                            ]
                        );

                        $updated++;

                        $this->info(
                            'Steam price saved: ' .
                            number_format($priceDkk, 2) . ' DKK'
                        );
                    }
                } catch (Throwable $exception) {
                    $failed++;

                    Log::warning('Steam catalogue price lookup failed', [
                        'market_hash_name' => $name,
                        'message' => $exception->getMessage(),
                    ]);

                    $this->warn($exception->getMessage());

                    if (str_contains(strtolower($exception->getMessage()), 'rate limit')) {
                        $this->error('Steam rate limit reached. Stopping this run.');
                        break;
                    }
                }

                if ($index < $items->count() - 1) {
                    sleep(3);
                }
            }

            $this->newLine();
            $this->info('Steam catalogue synchronization completed.');
            $this->info("Steam history records saved: {$updated}");
            $this->info("Unavailable prices: {$unavailable}");
            $this->info("Failed lookups: {$failed}");

            Log::info('Steam catalogue pricing sync completed', [
                'updated' => $updated,
                'unavailable' => $unavailable,
                'failed' => $failed,
            ]);

            return self::SUCCESS;

        } catch (Throwable $exception) {
            Log::error('Steam catalogue pricing sync failed', [
                'message' => $exception->getMessage(),
            ]);

            $this->error($exception->getMessage());

            return self::FAILURE;
        }
    }
}
