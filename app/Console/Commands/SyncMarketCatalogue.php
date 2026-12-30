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

class SyncMarketCatalogue extends Command
{
    protected $signature = 'market:sync {--limit=0 : Maximum number of items to process; 0 means all}';

    protected $description = 'Import the global CS2 market catalogue from Skinport';

    public function handle(PriceValidationService $validator): int
    {
        $this->info('Downloading the global CS2 catalogue from Skinport...');

        try {
            $now = now();

            /*
             * Download the free CS2 image index.
             */
            $this->info('Downloading the CS2 image index...');

            $imageIndex = [];

            try {
                $imageResponse = Http::timeout(60)
                    ->get(
                        'https://raw.githubusercontent.com/0xM14N/cs2-item-icons-csgoroll/main/cs2-item-icons.json'
                    );

                if ($imageResponse->successful()) {
                    $decodedImages = $imageResponse->json();

                    if (is_array($decodedImages)) {
                        $imageIndex = $decodedImages;
                    }
                }
            } catch (Throwable $exception) {
                Log::warning('CS2 image index unavailable', [
                    'message' => $exception->getMessage(),
                ]);
            }

            $this->info('Image index entries: ' . count($imageIndex));

            /*
             * Download Skinport market prices.
             */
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

            if (!is_array($items)) {
                throw new RuntimeException(
                    'Skinport returned an invalid response.'
                );
            }

            $limit = (int) $this->option('limit');

            if ($limit > 0) {
                $items = array_slice($items, 0, $limit);
            }

            if (empty($items)) {
                throw new RuntimeException(
                    'Skinport returned an empty catalogue. Existing catalogue data was left untouched.'
                );
            }

            $this->info('Skinport items received: ' . count($items));

            /*
             * Load known inventory metadata.
             */
            $knownSkins = Skin::query()
                ->where('game', 'cs2')->whereNotNull('market_hash_name')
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
             * Load existing catalogue items and images.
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
                    ->where('game', 'cs2')->whereIn('market_hash_name', $nameBatch)
                    ->get()
                    ->keyBy('market_hash_name');

                $existingMarketItems = $existingMarketItems->merge($existing);
            }

            $validator->preloadHistory(
                $existingMarketItems,
                'Skinport',
                'DKK'
            );

            $existingImages = collect();

            foreach (array_chunk($marketNames, 500) as $nameBatch) {
                $images = MarketItem::query()
                    ->where('game', 'cs2')->whereIn('market_hash_name', $nameBatch)
                    ->whereNotNull('image_url')
                    ->where('image_url', '!=', '')
                    ->pluck('image_url', 'market_hash_name');

                $existingImages = $existingImages->merge($images);
            }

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
                $name = $item['market_hash_name'] ?? null;
                $price = $item['min_price'] ?? null;

                if (!$name) {
                    $skipped++;
                    continue;
                }

                $hasListingPrice = is_numeric($price) && (float) $price > 0;

                // Never assign an ambiguous variant-specific price.
                if (!empty($item['version'])) {
                    $skipped++;
                    continue;
                }

                $parts = explode(' | ', $name, 2);

                $weaponName = count($parts) === 2
                    ? $parts[0]
                    : null;

                $skinName = count($parts) === 2
                    ? $parts[1]
                    : $name;

                $exterior = null;

                if (preg_match('/\(([^()]*)\)$/', $name, $matches)) {
                    $exterior = $matches[1];
                }

                $known = $knownSkins->get($name);
$existingMarketItem = $existingMarketItems->get($name);

$rarity = $known?->rarity
    ?: $existingMarketItem?->rarity;

                /*
                 * Image priority:
                 * 1. Existing catalogue image.
                 * 2. Steam inventory image.
                 * 3. Free CS2 image index.
                 * 4. Skinport image.
                 */
                $imageUrl = $existingImages->get($name)
                    ?: $known?->image_url
                    ?: ($imageIndex[$name] ?? null)
                    ?: ($item['image'] ?? null);

                if ($imageUrl) {
                    $imagesFound++;
                }

                if ($hasListingPrice) {
                    $observedPrices[$name] = (float) $price;
                }

              

                $cataloguePrice = $hasListingPrice
                    ? (float) $price
                    : ($existingMarketItem?->min_price);

                // A new listing establishes the initial baseline. Existing items
                // only receive a fresh price timestamp after validation passes.
                $priceWasAccepted = $hasListingPrice && !$existingMarketItem;

                /*
                 * Validate only actual positive listing prices.
                 * Missing listings must not be treated as zero.
                 */
                if ($existingMarketItem && $hasListingPrice) {
                    $validation = $validator->validate(
                        $existingMarketItem,
                        (float) $price,
                        'Skinport',
                        'DKK'
                    );

                    $candidateReason = strtolower((string) ($validation['reason'] ?? ''));

                if (
                    ($validation['status'] ?? 'unknown') === 'uncertain'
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
                        $validationStatus = (string) ($validation['status'] ?? 'unknown');
                        $validationReason = trim((string) ($validation['reason'] ?? 'No reason provided'));

                        $protectedByStatus[$validationStatus] = ($protectedByStatus[$validationStatus] ?? 0) + 1;
                        $protectedByReason[$validationReason] = ($protectedByReason[$validationReason] ?? 0) + 1;

                        $untrustedPrices[$name] = true;
                        $existingPrice = $existingMarketItem->min_price;

                        $cataloguePrice = (float) ($existingPrice ?? $price);
                        $protectedCount++;

                        if (
                            $existingPrice !== null &&
                            abs((float) $existingPrice - (float) $price) > 0.001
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

                $rowsByName[$name] = [
                    'market_hash_name' => $name,
                    'game' => 'cs2',
                    'market_name' => $name,
                    'weapon_name' => $weaponName,
                    'skin_name' => $skinName,
                    'exterior' => $exterior,
                    'rarity' => $rarity,
                    'category' => $known?->category,
                    'image_url' => $imageUrl,
                    'min_price' => $cataloguePrice,
                    'currency' => 'DKK',
                    'quantity' => isset($item['quantity'])
                        ? (int) $item['quantity']
                        : null,
                    'source' => 'Skinport',
                    // Do not make a retained old price look freshly synced.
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
                    'No valid catalogue rows were received. Existing catalogue data was left untouched.'
                );
            }

            /*
             * Save catalogue and hourly history in batches.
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
                        ->where('game', 'cs2')->whereIn('market_hash_name', $names)
                        ->get([
                            'id',
                            'market_hash_name',
                            'min_price',
                            'currency',
                            'quantity',
                        ]);

                    $historyRows = [];

                    foreach ($marketItems as $item) {
                        if (isset($untrustedPrices[$item->market_hash_name])) {
                            continue;
                        }

                        $historyPrice = $observedPrices[$item->market_hash_name] ?? null;

                        if ($historyPrice === null || (float) $historyPrice <= 0) {
                            continue;
                        }

                        $historyRows[] = [
                            'market_item_id' => $item->id,
                            'provider' => 'Skinport',
                            'price' => (float) $historyPrice,
                            'currency' => $item->currency,
                            'quantity' => $item->quantity,
                            'recorded_at' => $hour,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ];
                    }

                    if (!empty($historyRows)) {
                        MarketPriceHistory::upsert(
                            $historyRows,
                            ['market_item_id', 'provider', 'recorded_at'],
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

            $this->info('Market catalogue synchronization completed.');
            $this->info("Catalogue items imported or updated: {$imported}");
            $this->info("Suspicious prices protected: {$protectedCount}");
            $this->info("Actual price changes prevented: {$preventedChanges}");

            if ($protectedCount > 0) {
                $this->newLine();
                $this->info('Protected prices by validation status:');

                arsort($protectedByStatus);
                foreach ($protectedByStatus as $status => $count) {
                    $this->line("  {$status}: {$count}");
                }

                $this->newLine();
                $this->info('Protected prices by validation reason:');

                arsort($protectedByReason);
                foreach ($protectedByReason as $reason => $count) {
                    $this->line("  {$count} - {$reason}");
                }
            }
            $this->info("Items skipped: {$skipped}");
            $this->info("Items with image URLs: {$imagesFound}");
            $this->info("Hourly history records inserted or updated: {$historyCount}");

            Log::info('Global Skinport catalogue sync completed', [
                'imported' => $imported,
                'skipped' => $skipped,
                'protected' => $protectedCount,
                'prevented_changes' => $preventedChanges,
                'protected_by_status' => $protectedByStatus,
                'protected_by_reason' => $protectedByReason,
                'images_found' => $imagesFound,
                'history_records' => $historyCount,
            ]);

            return self::SUCCESS;

        } catch (Throwable $exception) {
            Log::error('Global Skinport catalogue sync failed', [
                'message' => $exception->getMessage(),
            ]);

            $this->error('Catalogue synchronization failed.');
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
            // Serialize candidate updates for this market item.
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

            // Never count multiple observations in the same hour.
            if ($hour->lessThanOrEqualTo($lastHour)) {
                return false;
            }

            $elapsedSeconds = $now->getTimestamp()
                - strtotime($candidate->last_observed_at);

            $priceDifference = abs($price - (float) $candidate->candidate_price)
                / max((float) $candidate->candidate_price, 0.01);

            // A changed price level or a long gap starts a new candidate.
            if ($priceDifference > 0.05) {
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

            // Ignore observations that arrive too soon without resetting the candidate.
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
