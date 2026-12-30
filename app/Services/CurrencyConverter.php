<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class CurrencyConverter
{
    public function rateToDkk(string $currency, ?string $date = null): array
    {
        $currency = strtoupper($currency);
        $date = $date ?: now()->toDateString();

        if (!in_array($currency, ['DKK', 'USD', 'EUR', 'GBP'], true)) {
            throw new RuntimeException("Unsupported currency: {$currency}");
        }

        if ($currency === 'DKK') {
            return ['rate' => 1.0, 'date' => $date];
        }

        $cacheKey = "currency-rate:{$currency}:DKK:{$date}";

        return Cache::remember($cacheKey, now()->addDays(30), function () use ($currency, $date) {
            $response = Http::timeout(20)->get(
                'https://api.frankfurter.dev/v2/rate/' . strtolower($currency) . '/dkk',
                ['date' => $date]
            );

            if (!$response->successful()) {
                throw new RuntimeException("Could not retrieve {$currency}/DKK exchange rate.");
            }

            $data = $response->json();

            if (!isset($data['rate']) || !is_numeric($data['rate'])) {
                throw new RuntimeException('Invalid exchange-rate response.');
            }

            return [
                'rate' => (float) $data['rate'],
                'date' => $data['date'] ?? $date,
            ];
        });
    }

    public function convertToDkk(float $amount, string $currency, ?string $date = null): array
    {
        $exchange = $this->rateToDkk($currency, $date);

        return [
            'rate' => $exchange['rate'],
            'amount_dkk' => round($amount * $exchange['rate'], 2),
            'rate_date' => $exchange['date'],
        ];
    }
}
