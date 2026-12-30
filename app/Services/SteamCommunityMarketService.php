<?php

namespace App\Services;

use App\Models\SteamInventoryItem;
use Illuminate\Support\Facades\Http;

class SteamCommunityMarketService
{
    private const ENDPOINT = 'https://steamcommunity.com/market/priceoverview/';

    public function updatePrices(int $userId): array
    {
        $items = SteamInventoryItem::where('user_id', $userId)
            ->where('app_id', 753)
            ->where('context_id', 6)
            ->where('is_marketable', true)
            ->whereNotNull('market_hash_name')
            ->where(function ($query) {
                $query->whereNull('market_price_updated_at')
                    ->orWhere('market_price_updated_at', '<', now()->subHours(24));
            })
            ->get()
            ->groupBy('market_hash_name');

        $updated = 0;
        $skipped = 0;
        $checked = 0;
        $rateLimited = false;

        $converter = app(CurrencyConverter::class);

        foreach ($items->take(10) as $hashName => $matchingItems) {
            $checked++;

            try {
                $response = Http::timeout(20)
                    ->withHeaders([
                        'Accept' => 'application/json',
                        'User-Agent' => 'SkinVaultPro/1.0',
                        'Referer' => 'https://steamcommunity.com/market/listings/753/'
                            . rawurlencode($hashName),
                    ])
                    ->get(self::ENDPOINT, [
                        'appid' => 753,
                        'currency' => 1,
                        'market_hash_name' => $hashName,
                    ]);

                if ($response->status() === 429) {
                    $rateLimited = true;
                    $skipped += $items->count() - $checked + 1;
                    break;
                }

                if (!$response->successful()) {
                    $skipped++;
                    continue;
                }

                $data = $response->json();

                if (!is_array($data) || !($data['success'] ?? false)) {
                    $skipped++;
                    continue;
                }

                $usd = $this->parseUsd($data['lowest_price'] ?? null);

                if ($usd === null || $usd <= 0) {
                    $skipped++;
                    continue;
                }

                $conversion = $converter->convertToDkk($usd, 'USD');

                $updated += SteamInventoryItem::where('user_id', $userId)
                    ->where('app_id', 753)
                    ->where('context_id', 6)
                    ->where('market_hash_name', $hashName)
                    ->update([
                        'market_price_usd' => $usd,
                        'market_price_dkk' => $conversion['amount_dkk'],
                        'market_price_updated_at' => now(),
                    ]);

                usleep(2500000);
            } catch (\Throwable $exception) {
                report($exception);
                $skipped++;
            }
        }

        return [
            'checked' => $checked,
            'updated' => $updated,
            'skipped' => $skipped,
            'rate_limited' => $rateLimited,
        ];
    }

    private function parseUsd(mixed $value): ?float
    {
        if (!is_string($value) || !preg_match('/^\s*\$[0-9,]+(?:\.[0-9]{1,2})?\s*$/', $value)) {
            return null;
        }

        return (float) str_replace(',', '', trim(substr(trim($value), 1)));
    }
}