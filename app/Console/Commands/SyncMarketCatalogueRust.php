<?php

namespace App\Console\Commands;

use App\Models\MarketItem;
use App\Models\MarketPriceHistory;
use App\Models\Skin;
use App\Services\PriceValidationService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class SyncMarketCatalogueRust extends Command
{
    protected $signature = 'market:sync-rust
        {--limit=0 : Maximum number of items to process; 0 means all}
        {--dry-run : Validate and preview without writing anything}';

    protected $description = 'Import the global Rust market catalogue from Skinport';

    public function handle(PriceValidationService $validator): int
    {
        $dryRun = (bool) $this->option('dry-run');

        $this->info(
            $dryRun
                ? 'DRY RUN: downloading the Rust catalogue from Skinport...'
                : 'Downloading the Rust catalogue from Skinport...'
        );

        try {
            $now = now();

            $response = Http::timeout(90)
                ->withHeaders([
                    'Accept' => 'application/json',
                    'Accept-Encoding' => 'br',
                ])
                ->get('https://api.skinport.com/v1/items', [
                    'app_id' => 252490,
                    'currency' => 'DKK',
                    'tradable' => 0,
                ]);

            if (!$response->successful()) {
                throw new RuntimeException(
                    'Skinport returned HTTP ' . $response->status()
                );
            }

            $items = $response->json();

            if (!is_array($items)) {
                throw new RuntimeException(
                    'Skinport returned an invalid Rust catalogue response.'
                );
            }

            $limit = max(0, (int) $this->option('limit'));

            if ($limit > 0) {
                $items = array_slice($items, 0, $limit);
            }

            if (empty($items)) {
                throw new RuntimeException(
                    'Skinport returned no Rust items. Existing catalogue data was left untouched.'
                );
            }

            $this->info('Rust items received: ' . count($items));

            /*
             * Load Rust inventory metadata only.
             */
            $knownSkins = Skin::query()
                ->where('game', 'rust')
                ->whereNotNull('market_hash_name')
                ->select([
                    'market_hash_name',
                    'image_url',
                    'rarity',
                    'category',
                ])
                ->orderBy('id')
                ->get()
                ->unique('market_hash_name')
                ->keyBy('market_hash_name');

            /*
             * Load existing Rust catalogue records only.
             */
            $marketNames = collect($items)
                ->pluck('market_hash_name')
                ->filter()
                ->unique()
                ->values()
                ->all();

            $existingMarketItems = collect();

            foreach (array_chunk($marketNames, 500) as $nameBatch) {
                $existing = MarketItem::query()
                    ->where('game', 'rust')
                    ->whereIn('market_hash_name', $nameBatch)
                    ->get();

                $existingMarketItems = $existingMarketItems->merge($existing);
            }

            $existingMarketItems = $existingMarketItems
                ->keyBy('market_hash_name');

            $validator->preloadHistory(
                $existingMarketItems,
                'Skinport',
                'DKK'
            );

            /*
             * Prepare catalogue rows.
             */
            $rowsByName = [];
            $observedPrices = [];
            $untrustedPrices = [];

            $protectedCount = 0;
            $preventedChanges = 0;
            $protectedByStatus = [];
            $protectedByReason = [];
            $skipped = 0;
            $imagesFound = 0;

            foreach ($items as $item) {
                $name = trim((string) ($item['market_hash_name'] ?? ''));
                $price = $item['min_price'] ?? null;

                if ($name === '') {
                    $skipped++;
                    continue;
                }

                /*
                 * Skip ambiguous variant-specific entries.
                 */
                if (!empty($item['version'])) {
                    $skipped++;
                    continue;
                }

                $hasListingPrice = is_numeric($price)
                    && (float) $price > 0;

                $known = $knownSkins->get($name);
                $existingMarketItem = $existingMarketItems->get($name);

                /*
                 * Rust's API does not provide image URLs.
                 * Never replace a retained image with null.
                 */
                $imageUrl = $existingMarketItem?->image_url
                    ?: $known?->image_url
                    ?: ($item['image'] ?? null);

                if ($imageUrl) {
                    $imagesFound++;
                }

                if ($hasListingPrice) {
                    $observedPrices[$name] = (float) $price;
                }

                $cataloguePrice = $hasListingPrice
                    ? (float) $price
                    : $existingMarketItem?->min_price;

                $priceWasAccepted = $hasListingPrice
                    && !$existingMarketItem;

                /*
                 * Apply the same price validation as the CS2 importer.
                 */
                if ($existingMarketItem && $hasListingPrice) {
                    $validation = $validator->validate(
                        $existingMarketItem,
                        (float) $price,
                        'Skinport',
                        'DKK'
                    );

                    $candidateReason = strtolower(
                        (string) ($validation['reason'] ?? '')
                    );

                    /*
                     * Adaptive candidates may only be confirmed during
                     * a real run. Dry-run must remain completely read-only.
                     */
                    if (
                        !$dryRun
                        && ($validation['status'] ?? 'unknown') === 'uncertain'
                        && str_contains($candidateReason, 'adaptive')
                        && $this->confirmAdaptivePriceCandidate(
                            $existingMarketItem,
                            (float) $price,
                            $now
                        )
                    ) {
                        $validation['status'] = 'verified';
                    }

                    if (($validation['status'] ?? 'unknown') !== 'verified') {
                        $validationStatus = (string) (
                            $validation['status'] ?? 'unknown'
                        );

                        $validationReason = trim((string) (
                            $validation['reason'] ?? 'No reason provided'
                        ));

                        $protectedByStatus[$validationStatus] =
                            ($protectedByStatus[$validationStatus] ?? 0) + 1;

                        $protectedByReason[$validationReason] =
                            ($protectedByReason[$validationReason] ?? 0) + 1;

                        $untrustedPrices[$name] = true;

                        $existingPrice = $existingMarketItem->min_price;

                        $cataloguePrice = (float) (
                            $existingPrice ?? $price
                        );

                        $protectedCount++;

                        if (
                            $existingPrice !== null
                            && abs((float) $existingPrice - (float) $price) > 0.001
                        ) {
                            $preventedChanges++;
                        }

                        $this->line(
                            "PROTECTED: {$name} | Existing: {$cataloguePrice} DKK | Incoming: {$price} DKK"
                        );
                    } else {
                        $priceWasAccepted = true;
                    }
                }

                /*
                 * Rust item names are kept intact.
                 * No CS2 weapon/exterior parsing is applied.
                 */
                $rowsByName[$name] = [
                    'market_hash_name' => $name,
                    'game' => 'rust',
                    'market_name' => $name,
                    'weapon_name' => null,
                    'skin_name' => $name,
                    'exterior' => null,
                    'rarity' => $known?->rarity
                        ?: $existingMarketItem?->rarity,
                    'category' => $known?->category
                        ?: $existingMarketItem?->category,
                    'image_url' => $imageUrl,
                    'min_price' => $cataloguePrice,
                    'currency' => 'DKK',
                    'quantity' => isset($item['quantity'])
                        ? (int) $item['quantity']
                        : null,
                    'source' => 'Skinport',
                    'last_updated' => $priceWasAccepted
                        ? $now
                        : $existingMarketItem?->last_updated,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            $rows = array_values($rowsByName);

            if (empty($rows)) {
                throw new RuntimeException(
                    'No valid Rust catalogue rows were received.'
                );
            }

            $this->newLine();

            if ($dryRun) {
                $this->info('DRY RUN completed. No database records were written.');
                $this->info('Valid catalogue rows: ' . count($rows));
                $this->info("Suspicious prices protected: {$protectedCount}");
                $this->info("Potential price changes prevented: {$preventedChanges}");
                $this->info("Items skipped: {$skipped}");
                $this->info("Existing or known images retained: {$imagesFound}");

                return self::SUCCESS;
            }

            /*
             * Save Rust catalogue rows and trusted hourly history.
             */
            $imported = 0;
            $historyCount = 0;
            $hour = $now->copy()->startOfHour();

            foreach (array_chunk($rows, 500) as $batch) {
                DB::transaction(function () use (
                    $batch,
                    $hour,
                    $now,
                    $observedPrices,
                    $untrustedPrices,
                    &$imported,
                    &$historyCount
                ) {
                    MarketItem::upsert(
                        $batch,
                        ['game', 'market_hash_name'],
                        [
                            'market_name',
                            'weapon_name',
                            'skin_name',
                            'exterior',
                            'rarity',
                            'category',
                            'image_url',
                            'min_price',
                            'currency',
                            'quantity',
                            'source',
                            'last_updated',
                            'updated_at',
                        ]
                    );

                    $names = array_column($batch, 'market_hash_name');

                    $marketItems = MarketItem::query()
                        ->where('game', 'rust')
                        ->whereIn('market_hash_name', $names)
                        ->get([
                            'id',
                            'market_hash_name',
                            'min_price',
                            'currency',
                            'quantity',
                        ]);

                    $historyRows = [];

                    foreach ($marketItems as $marketItem) {
                        if (isset($untrustedPrices[$marketItem->market_hash_name])) {
                            continue;
                        }

                        $historyPrice = $observedPrices[
                            $marketItem->market_hash_name
                        ] ?? null;

                        if (
                            $historyPrice === null
                            || (float) $historyPrice <= 0
                        ) {
                            continue;
                        }

                        $historyRows[] = [
                            'market_item_id' => $marketItem->id,
                            'provider' => 'Skinport',
                            'price' => (float) $historyPrice,
                            'currency' => $marketItem->currency,
                            'quantity' => $marketItem->quantity,
                            'recorded_at' => $hour,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ];
                    }

                    if (!empty($historyRows)) {
                        MarketPriceHistory::upsert(
                            $historyRows,
                            [
                                'market_item_id',
                                'provider',
                                'recorded_at',
                            ],
                            [
                                'price',
                                'currency',
                                'quantity',
                                'updated_at',
                            ]
                        );

                        $historyCount += count($historyRows);
                    }

                    $imported += count($batch);
                });
            }

            $this->newLine();
            $this->info('Rust catalogue synchronization completed.');
            $this->info("Catalogue items imported or updated: {$imported}");
            $this->info("Suspicious prices protected: {$protectedCount}");
            $this->info("Actual price changes prevented: {$preventedChanges}");
            $this->info("Items skipped: {$skipped}");
            $this->info("Items with images: {$imagesFound}");
            $this->info("Hourly history records inserted or updated: {$historyCount}");

            Log::info('Global Rust Skinport catalogue sync completed', [
                'imported' => $imported,
                'skipped' => $skipped,
                'protected' => $protectedCount,
                'prevented_changes' => $preventedChanges,
                'images_found' => $imagesFound,
                'history_records' => $historyCount,
            ]);

            return self::SUCCESS;
        } catch (Throwable $exception) {
            Log::error('Global Rust Skinport catalogue sync failed', [
                'message' => $exception->getMessage(),
            ]);

            $this->error('Rust catalogue synchronization failed.');
            $this->error($exception->getMessage());

            return self::FAILURE;
        }
    }

    /**
     * Confirms a new adaptive price level after three stable hourly observations.
     */
    private function confirmAdaptivePriceCandidate(
        MarketItem $item,
        float $price,
        $now
    ): bool {
        return DB::transaction(function () use ($item, $price, $now) {
            DB::table('market_items')
                ->where('id', $item->id)
                ->lockForUpdate()
                ->first();

            $hour = $now->copy()->startOfHour();

            $candidate = DB::table('market_price_candidates')
                ->where('market_item_id', $item->id)
                ->where('provider', 'Skinport')
                ->where('currency', 'DKK')
                ->lockForUpdate()
                ->first();

            if (!$candidate) {
                DB::table('market_price_candidates')->insert([
                    'market_item_id' => $item->id,
                    'provider' => 'Skinport',
                    'currency' => 'DKK',
                    'candidate_price' => $price,
                    'confirmation_count' => 1,
                    'last_observed_at' => $now,
                    'last_observed_hour' => $hour,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

                return false;
            }

            $lastHour = \Illuminate\Support\Carbon::parse(
                $candidate->last_observed_hour
            );

            if ($hour->lessThanOrEqualTo($lastHour)) {
                return false;
            }

            $elapsedSeconds = $now->getTimestamp()
                - strtotime($candidate->last_observed_at);

            $priceDifference = abs(
                $price - (float) $candidate->candidate_price
            ) / max((float) $candidate->candidate_price, 0.01);

            if ($priceDifference > 0.05 || $elapsedSeconds > 7200) {
                DB::table('market_price_candidates')
                    ->where('id', $candidate->id)
                    ->update([
                        'candidate_price' => $price,
                        'confirmation_count' => 1,
                        'last_observed_at' => $now,
                        'last_observed_hour' => $hour,
                        'updated_at' => $now,
                    ]);

                return false;
            }

            if ($elapsedSeconds < 3000) {
                return false;
            }

            $confirmations = (int) $candidate->confirmation_count + 1;

            if ($confirmations >= 3) {
                DB::table('market_price_candidates')
                    ->where('id', $candidate->id)
                    ->delete();

                return true;
            }

            DB::table('market_price_candidates')
                ->where('id', $candidate->id)
                ->update([
                    'confirmation_count' => $confirmations,
                    'last_observed_at' => $now,
                    'last_observed_hour' => $hour,
                    'updated_at' => $now,
                ]);

            return false;
        });
    }
}