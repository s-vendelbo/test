<?php

namespace App\Services;

use App\Models\SteamCommunityMarketItem;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SteamCommunityCatalogueService
{
    private const ENDPOINT = 'https://tastyrock.com/api/public/catalog';

    public function syncCatalogue(int $start = 0, int $pages = 5): array
    {
        $count = 100;
        $imported = 0;
        $updated = 0;
        $skipped = 0;
        $totalCount = null;
        $rateLimited = false;
        $nextStart = max(0, $start);

        $converter = app(CurrencyConverter::class);
        $rate = null;

        try {
            $exchange = $converter->rateToDkk('USD');
            $rate = (float) $exchange['rate'];
        } catch (\Throwable $exception) {
            report($exception);
            Log::warning('Steam Community catalogue: USD/DKK rate unavailable.');
        }

        for ($page = 0; $page < max(1, min(20, $pages)); $page++) {
            try {
                $response = Http::acceptJson()
                    ->timeout(45)
                    ->get(self::ENDPOINT, [
                        'appid' => 753,
                        'limit' => $count,
                        'offset' => $nextStart,
                    ]);

                if ($response->status() === 429) {
                    $rateLimited = true;
                    break;
                }

                if (!$response->successful()) {
                    $skipped++;
                    Log::warning('TastyRock catalogue request failed.', [
                        'status' => $response->status(),
                        'offset' => $nextStart,
                    ]);
                    break;
                }

                $data = $response->json();

                if (!is_array($data) || !isset($data['items']) || !is_array($data['items'])) {
                    $skipped++;
                    break;
                }

                $totalCount = isset($data['total']) ? (int) $data['total'] : $totalCount;
                $items = $data['items'];

                if (count($items) === 0) {
                    break;
                }

                foreach ($items as $result) {
                    $hashName = $result['market_hash_name'] ?? null;

                    if (!is_string($hashName) || trim($hashName) === '') {
                        $skipped++;
                        continue;
                    }

                    $priceUsd = isset($result['price_cents']) && is_numeric($result['price_cents'])
                        ? ((float) $result['price_cents']) / 100
                        : null;

                    $priceDkk = ($priceUsd !== null && $rate !== null)
                        ? round($priceUsd * $rate, 2)
                        : null;

                    $item = SteamCommunityMarketItem::firstOrNew([
                        'app_id' => '753',
                        'market_hash_name' => $hashName,
                    ]);

                    $wasRecentlyCreated = !$item->exists;

                    $item->fill([
                        'name' => $result['name'] ?? $hashName,
                        'type' => $result['item_type'] ?? null,
                        'icon_url' => $result['icon'] ?? null,
                        'sell_listings' => (int) ($result['volume'] ?? 0),
                        'volume' => isset($result['volume']) ? (int) $result['volume'] : null,
                        'lowest_price_usd' => $priceUsd,
                        'lowest_price_dkk' => $priceDkk,
                        'last_synced_at' => now(),
                    ]);

                    $item->save();

                    if ($wasRecentlyCreated) {
                        $imported++;
                    } else {
                        $updated++;
                    }
                }

                $nextStart += count($items);

                if ($totalCount !== null && $nextStart >= $totalCount) {
                    break;
                }

                if ($page < $pages - 1) {
                    usleep(1600000);
                }
            } catch (\Throwable $exception) {
                report($exception);
                $skipped++;
                break;
            }
        }

        return [
            'imported' => $imported,
            'updated' => $updated,
            'skipped' => $skipped,
            'total_count' => $totalCount,
            'next_start' => $nextStart,
            'rate_limited' => $rateLimited,
        ];
    }
}