<?php

namespace App\Console\Commands;

use App\Models\PriceHistory;
use App\Models\Skin;
use App\Services\CurrencyConverter;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class SyncRustSteamPrices extends Command
{
    protected $signature = 'prices:sync-rust-steam
        {--apply : Save Steam price observations to price history}
        {--limit=0 : Maximum unique Rust item names to inspect}
        {--name= : Inspect one exact market hash name}';

    protected $description = 'Fetch Rust prices from Steam Community Market';

    public function handle(CurrencyConverter $converter): int
    {
        try {
            $query = Skin::query()
                ->where('game', 'rust')
                ->where('status', 'owned')
                ->where('marketable', true)
                ->whereNotNull('market_hash_name');

            if ($this->option('name')) {
                $query->where('market_hash_name', $this->option('name'));
            }

            $names = $query->select('market_hash_name')
                ->distinct()
                ->orderBy('market_hash_name')
                ->pluck('market_hash_name');

            $recentCutoff = now()->subDay();

            $names = $names->reject(function ($name) use ($recentCutoff) {
                $recent = DB::table('skins')
                    ->join('price_histories', function ($join) {
                        $join->on('price_histories.skin_id', '=', 'skins.id')
                            ->on('price_histories.user_id', '=', 'skins.user_id');
                    })
                    ->where('skins.game', 'rust')
                    ->where('skins.status', 'owned')
                    ->where('skins.market_hash_name', $name)
                    ->where('price_histories.provider', 'Steam Community Market')
                    ->where('price_histories.currency', 'DKK')
                    ->where('price_histories.captured_at', '>=', $recentCutoff)
                    ->exists();

                return $recent;
            })->reject(function ($name) {
                return Cache::has('rust-steam-unavailable-' . sha1($name));
            });

            $limit = max(0, (int) $this->option('limit'));

            if ($limit > 0) {
                $names = $names->take($limit)->values();
            }

            if ($names->isEmpty()) {
                $this->info('No Rust items need a Steam price lookup.');
                return self::SUCCESS;
            }

            $exchange = $converter->rateToDkk('USD');
            $usdToDkk = $exchange['rate'];

            $this->info('Rust Steam price lookup');
            $this->info('USD to DKK: ' . $usdToDkk);
            $this->info('Unique item names: ' . $names->count());
            $this->warn($this->option('apply') ? 'APPLY MODE' : 'DRY RUN ONLY');

            $checked = 0;
            $unavailable = 0;
            $failed = 0;
            $saved = 0;

            foreach ($names as $index => $name) {
                try {
                    $this->line("Checking: {$name}");

                    $response = Http::timeout(20)
                        ->withHeaders([
                            'Accept' => 'application/json',
                            'User-Agent' => 'SkinBuddy/1.0',
                            'Referer' => 'https://steamcommunity.com/market/listings/252490/'
                                . rawurlencode($name),
                        ])
                        ->get('https://steamcommunity.com/market/priceoverview/', [
                            'appid' => 252490,
                            'currency' => 1,
                            'country' => 'US',
                            'market_hash_name' => $name,
                        ]);

                    if ($response->status() === 429) {
                        $this->error('Steam rate limit reached. Stopping.');
                        break;
                    }

                    if (!$response->successful()) {
                        throw new RuntimeException(
                            'Steam returned HTTP ' . $response->status()
                        );
                    }

                    $data = $response->json();

                    $lowest = $this->parseUsd($data['lowest_price'] ?? null);
                    $median = $this->parseUsd($data['median_price'] ?? null);
                    $volume = $this->parseVolume($data['volume'] ?? null);

                    if (!is_array($data) || !($data['success'] ?? false)
                        || $lowest === null || $lowest <= 0) {
                        $unavailable++;

                        if ($this->option('apply')) {
                            Cache::put(
                                'rust-steam-unavailable-' . sha1($name),
                                true,
                                now()->addHours(24)
                            );
                        }

                        $this->warn('No Steam listing price available.');
                    } else {
                        $priceDkk = round($lowest * $usdToDkk, 2);
                        $medianDkk = $median !== null
                            ? round($median * $usdToDkk, 2)
                            : null;

                        $this->info(
                            'Lowest: $' . number_format($lowest, 2)
                            . ' / ' . number_format($priceDkk, 2) . ' DKK'
                        );

                        $this->line(
                            'Median: ' . ($medianDkk !== null
                                ? number_format($medianDkk, 2) . ' DKK'
                                : 'Unavailable')
                            . ' | 24h volume: ' . ($volume ?? 'Unavailable')
                        );

                        $checked++;

                        if ($this->option('apply')) {
                            $skins = Skin::query()
                                ->where('game', 'rust')
                                ->where('status', 'owned')
                                ->where('marketable', true)
                                ->where('market_hash_name', $name)
                                ->get(['id', 'user_id']);

                            $now = now();

                            DB::transaction(function () use (
                                $skins, $priceDkk, $now, &$saved
                            ) {
                                $rows = [];

                                foreach ($skins as $skin) {
                                    $rows[] = [
                                        'user_id' => $skin->user_id,
                                        'skin_id' => $skin->id,
                                        'provider' => 'Steam Community Market',
                                        'price' => $priceDkk,
                                        'currency' => 'DKK',
                                        'captured_at' => $now,
                                        'created_at' => $now,
                                        'updated_at' => $now,
                                    ];
                                }

                                if ($rows) {
                                    PriceHistory::insert($rows);
                                    $saved += count($rows);
                                }
                            });
                        }
                    }
                } catch (Throwable $exception) {
                    $failed++;

                    Log::warning('Rust Steam price lookup failed', [
                        'market_hash_name' => $name,
                        'message' => $exception->getMessage(),
                    ]);

                    $this->warn($exception->getMessage());

                    if (str_contains(strtolower($exception->getMessage()), '429')) {
                        $this->error('Rate limit detected. Stopping.');
                        break;
                    }
                }

                if ($index < $names->count() - 1) {
                    sleep(4);
                }
            }

            $this->newLine();
            $this->info('Rust Steam price lookup completed.');
            $this->info("Items with prices: {$checked}");
            $this->info("Unavailable: {$unavailable}");
            $this->info("Failed: {$failed}");

            if ($this->option('apply')) {
                $this->info("History records saved: {$saved}");
                $this->info('Skinport trusted prices were not changed.');
            } else {
                $this->warn('DRY RUN: no database records were changed.');
            }

            return self::SUCCESS;
        } catch (Throwable $exception) {
            Log::error('Rust Steam price sync failed', [
                'message' => $exception->getMessage(),
            ]);

            $this->error($exception->getMessage());

            return self::FAILURE;
        }
    }

    private function parseUsd(mixed $value): ?float
    {
        if (!is_string($value) || trim($value) === '') {
            return null;
        }

        $normalized = str_replace(',', '', $value);
        $normalized = preg_replace('/[^0-9.\-]/', '', $normalized);

        return is_numeric($normalized) ? (float) $normalized : null;
    }

    private function parseVolume(mixed $value): ?int
    {
        if (!is_string($value) && !is_numeric($value)) {
            return null;
        }

        $normalized = preg_replace('/[^0-9]/', '', (string) $value);

        return $normalized !== '' ? (int) $normalized : null;
    }
}