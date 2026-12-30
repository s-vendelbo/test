<?php

namespace App\Console\Commands;

use App\Models\MarketItem;
use App\Models\PriceHistory;
use App\Models\Skin;
use App\Services\PriceValidationService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class SyncSkinPrices extends Command
{
    protected $signature = 'prices:sync {--limit=0} {--name=}';

    protected $description = 'Synchronize CS2 skin prices from Skinport';

    public function handle(PriceValidationService $validator): int
    {
        $this->info('Downloading CS2 prices from Skinport...');

        try {
            $response = Http::timeout(90)
                ->withHeaders([
                    'Accept' => 'application/json',
                    'Accept-Encoding' => 'br',
                ])
                ->get('https://api.skinport.com/v1/items', [
                    'app_id' => 730,
                    'currency' => 'DKK',
                    'tradable' => 0,
                ]);

            if (!$response->successful()) {
                throw new RuntimeException(
                    'Skinport returned HTTP ' . $response->status()
                );
            }

            $items = $response->json();

            if (!is_array($items) || empty($items)) {
                throw new RuntimeException(
                    'Skinport returned an invalid or empty response. Existing prices were left untouched.'
                );
            }

            /*
             * Build a market price lookup.
             */
            $priceMap = [];

            foreach ($items as $item) {
                $name = $item['market_hash_name'] ?? null;
                $price = $item['min_price'] ?? null;

                // Avoid ambiguous phase/variant prices.
                if (!empty($item['version'])) {
                    continue;
                }

                if (
                    !$name ||
                    !is_numeric($price) ||
                    (float) $price <= 0
                ) {
                    continue;
                }

                $priceMap[$name] = (float) $price;
            }

            if (empty($priceMap)) {
                throw new RuntimeException(
                    'Skinport did not provide any valid prices. Existing prices were left untouched.'
                );
            }

            $updated = 0;
            $unavailable = 0;
            $protected = 0;
            $now = now();

$limit = max(0, (int) $this->option('limit'));
$nameOption = trim((string) $this->option('name'));

            /*
             * Process owned skins in batches.
             *
             * One batch transaction replaces the previous
             * individual transaction for every skin.
             */
$skinQuery = Skin::query()
    ->where('game', 'cs2')->where('status', 'owned')
    ->whereNotNull('market_hash_name');

if ($nameOption !== '') {
    $skinQuery->where('market_hash_name', $nameOption);
}

if ($limit > 0) {
    $skinQuery->limit($limit);
}

$skinQuery
                ->select([
                    'id',
                    'user_id',
                    'market_hash_name',
                ])
               ->chunkById($limit > 0 ? $limit : 200, function ($skins) use (
                    $priceMap,
$now,
$validator,
$limit,
&$updated,
                    &$unavailable,
                    &$protected
                ) {
                    $marketLookup = MarketItem::query()
                        ->where('game', 'cs2')->whereIn('market_hash_name', $skins->pluck('market_hash_name')->unique())
                        ->get([
                            'id',
                            'market_hash_name',
                            'min_price',
                            'currency',
                            'quantity',
                        ])
                        ->keyBy('market_hash_name');

                    $validator->preloadHistory(
                        $marketLookup->values(),
                        'Skinport',
                        'DKK'
                    );

                    $priceRows = [];

                    foreach ($skins as $skin) {
                        $price = $priceMap[$skin->market_hash_name] ?? null;

                        if ($price === null) {
                            $unavailable++;
                            continue;
                        }

                        $marketItem = $marketLookup->get($skin->market_hash_name);

                        if (!$marketItem) {
                            $protected++;
                            continue;
                        }

$validation = $validator->validate(
    $marketItem,
    (float) $price,
    'Skinport',
    'DKK'
);

if ($validation['status'] !== 'verified') {
    DB::table('skins')
        ->where('id', $skin->id)
        ->update([
            'price_status' => $validation['status'],
            'price_flag_reason' => $validation['reason'],
            'updated_at' => now(),
        ]);

    $protected++;
    continue;
}

                        $priceRows[] = [
                            'id' => $skin->id,
                            'user_id' => $skin->user_id,
                            'price' => $price,
                        ];
                    }

                    if (empty($priceRows)) {
    return $limit > 0 ? false : null;
}

                    DB::transaction(function () use (
                        $priceRows,
                        $now,
                        &$updated
                    ) {
                        /*
                         * Update different skin prices in one
                         * parameterized CASE statement.
                         */
                        $caseParts = [];
                        $bindings = [];
                        $ids = [];

                        foreach ($priceRows as $row) {
                            $caseParts[] = 'WHEN ? THEN ?';

                            $bindings[] = $row['id'];
                            $bindings[] = $row['price'];

                            $ids[] = $row['id'];
                        }



                       
$idPlaceholders = implode(
    ', ',
    array_fill(0, count($ids), '?')
);

// Keep a copy of the first CASE bindings.
$caseBindings = $bindings;

// Bind both CASE expressions.
$bindings = array_merge($caseBindings, $caseBindings);

$bindings[] = 'DKK';
$bindings[] = 'Skinport';
$bindings[] = 'verified';
$bindings[] = $now;
$bindings[] = $now;
$bindings[] = $now;

$bindings = array_merge($bindings, $ids);
                        $sql = '
                            UPDATE skins
SET
    current_price = CASE id
        ' . implode(' ', $caseParts) . '
        ELSE current_price
    END,
    last_trusted_price = CASE id
        ' . implode(' ', $caseParts) . '
        ELSE last_trusted_price
    END,
    current_price_currency = ?,
    price_source = ?,
    price_status = ?,
    price_flag_reason = NULL,
    price_verified_at = ?,
    price_updated_at = ?,
    updated_at = ?
                            WHERE id IN (' . $idPlaceholders . ')
                        ';



                        DB::update($sql, $bindings);

                        /*
                         * Insert all price history rows in batches.
                         */
                        $historyRows = [];

                        foreach ($priceRows as $row) {
                            $historyRows[] = [
                                'user_id' => $row['user_id'],
                                'skin_id' => $row['id'],
                                'provider' => 'Skinport',
                                'price' => $row['price'],
                                'currency' => 'DKK',
                                'captured_at' => $now,
                                'created_at' => $now,
                                'updated_at' => $now,
                            ];
                        }

                        foreach (array_chunk($historyRows, 500) as $historyBatch) {
                            PriceHistory::insert($historyBatch);
                        }

                        $updated += count($priceRows);
                    });
if ($limit > 0) {
    return false;
}
                });

            $this->info('Pricing synchronization completed.');
            $this->info("Items updated: {$updated}");
            $this->info("Items without a matching price: {$unavailable}");
            $this->info("Items protected from unverified prices: {$protected}");

            Log::info('Skinport pricing sync completed', [
                'updated' => $updated,
                'unavailable' => $unavailable,
                'protected' => $protected,
            ]);

            return self::SUCCESS;

        } catch (Throwable $exception) {
            Log::error('Skinport pricing sync failed', [
                'message' => $exception->getMessage(),
            ]);

            $this->error('Pricing synchronization failed.');
            $this->error($exception->getMessage());

            return self::FAILURE;
        }
    }
}
