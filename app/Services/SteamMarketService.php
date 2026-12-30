<?php
namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class SteamMarketService
{
    private const ENDPOINT =
        'https://steamcommunity.com/market/priceoverview/';

    public function getPrice(string $marketHashName): ?array
    {
        $response = Http::timeout(20)
            ->withHeaders([
                'Accept' => 'application/json',
                'User-Agent' => 'SkinVaultPro/1.0',
                'Referer' => 'https://steamcommunity.com/market/listings/730/'
                    . rawurlencode($marketHashName),
            ])
            ->get(self::ENDPOINT, [
                'appid' => 730,
                'currency' => 1,
                'country' => 'US',
                'market_hash_name' => $marketHashName,
            ]);

        if ($response->status() === 429) {
            throw new RuntimeException('Steam rate limit reached.');
        }

        if (!$response->successful()) {
            throw new RuntimeException(
                'Steam returned HTTP ' . $response->status()
            );
        }

        $data = $response->json();

        if (!is_array($data) || !($data['success'] ?? false)) {
            return null;
        }

        $lowestPrice = $this->parseUsd(
            $data['lowest_price'] ?? null
        );

        if ($lowestPrice === null || $lowestPrice <= 0) {
            return null;
        }

        return [
            'lowest_price_usd' => $lowestPrice,
            'median_price_usd' => $this->parseUsd(
                $data['median_price'] ?? null
            ),
            'volume' => $this->parseVolume(
                $data['volume'] ?? null
            ),
        ];
    }

    private function parseUsd(mixed $value): ?float
    {
        if (!is_string($value) || trim($value) === '') {
            return null;
        }

        // USD format: $1,234.56
        $normalized = str_replace(',', '', $value);
        $normalized = preg_replace('/[^0-9.\-]/', '', $normalized);

        return is_numeric($normalized)
            ? (float) $normalized
            : null;
    }

    private function parseVolume(mixed $value): ?int
    {
        if (!is_string($value) && !is_numeric($value)) {
            return null;
        }

        $normalized = preg_replace(
            '/[^0-9]/',
            '',
            (string) $value
        );

        return $normalized !== ''
            ? (int) $normalized
            : null;
    }
}
