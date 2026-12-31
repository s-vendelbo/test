<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Illuminate\Database\QueryException;
use RuntimeException;
use Throwable;

class SyncOpeningCatalogue extends Command
{
    protected $signature = 'opening:sync-catalogue';

    protected $description = 'Synchronize CS2 cases, capsules, souvenir packages and configured Armory offers';

    public function handle(): int
    {
        $cratesUrl = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json';
        $collectionsUrl = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/collections.json';
        $skinsUrl = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins_not_grouped.json';

        try {
            $this->info('Downloading the CS2 container and collection catalogues...');

            $cratesResponse = Http::timeout(120)->retry(2, 1000)->acceptJson()->get($cratesUrl);
            if (!$cratesResponse->successful()) {
                throw new RuntimeException('Container source returned HTTP ' . $cratesResponse->status());
            }

            $collectionsResponse = Http::timeout(120)->retry(2, 1000)->acceptJson()->get($collectionsUrl);
            if (!$collectionsResponse->successful()) {
                throw new RuntimeException('Collection source returned HTTP ' . $collectionsResponse->status());
            }

            $skinsResponse = Http::timeout(120)->retry(2, 1000)->acceptJson()->get($skinsUrl);
            if (!$skinsResponse->successful()) {
                throw new RuntimeException('Skin variant source returned HTTP ' . $skinsResponse->status());
            }

            $crates = $cratesResponse->json();
            $collections = $collectionsResponse->json();
            $skins = $skinsResponse->json();

            if (!is_array($crates) || count($crates) < 100) {
                throw new RuntimeException('The source returned an invalid or unexpectedly small crate catalogue. Existing data was left untouched.');
            }

            if (!is_array($collections) || count($collections) < 50) {
                throw new RuntimeException('The source returned an invalid or unexpectedly small collection catalogue. Existing data was left untouched.');
            }

            if (!is_array($skins) || count($skins) < 10000) {
                throw new RuntimeException('The source returned an invalid or unexpectedly small skin-variant catalogue. Existing data was left untouched.');
            }

            $skinMetadata = $this->buildSkinMetadata($skins);
            $now = now();
            $rows = [];
            $counts = [
                'armory' => 0,
                'cases' => 0,
                'capsules' => 0,
                'souvenir' => 0,
            ];

            foreach ($crates as $record) {
                $sourceType = $record['type'] ?? null;

                $type = match ($sourceType) {
                    'Case' => 'cases',
                    'Sticker Capsule', 'Autograph Capsule' => 'capsules',
                    'Souvenir', 'Souvenir Highlight' => 'souvenir',
                    default => null,
                };

                if (!$type || empty($record['id']) || empty($record['name'])) {
                    continue;
                }

                $contains = $this->normalizeDrops($record['contains'] ?? [], $skinMetadata);
                $rare = $this->normalizeDrops($record['contains_rare'] ?? [], $skinMetadata);

                if (count($contains) + count($rare) === 0) {
                    continue;
                }

                $rows[] = [
                    'source_id' => (string) $record['id'],
                    'name' => (string) $record['name'],
                    'market_hash_name' => is_string($record['market_hash_name'] ?? null)
                        ? $record['market_hash_name']
                        : null,
                    'type' => $type,
                    'stars_required' => null,
                    'image_url' => is_string($record['image'] ?? null) ? $record['image'] : null,
                    'description' => is_string($record['description'] ?? null) ? $record['description'] : null,
                    'contains' => json_encode($contains, JSON_THROW_ON_ERROR),
                    'contains_rare' => json_encode($rare, JSON_THROW_ON_ERROR),
                    'source_url' => $cratesUrl,
                    'synced_at' => $now,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];

                $counts[$type]++;
            }

            $configuredOffers = config('opening.armory_offers', []);
            $collectionsByName = collect($collections)->keyBy('name');

            foreach ($configuredOffers as $offerName => $starsRequired) {
                $record = $collectionsByName->get($offerName);

                if (!$record || empty($record['id'])) {
                    $this->warn('Configured Armory collection was not found in the source: ' . $offerName);
                    continue;
                }

                $rows[] = [
                    'source_id' => (string) $record['id'],
                    'name' => (string) $record['name'],
                    'market_hash_name' => null,
                    'type' => 'armory',
                    'stars_required' => max(1, (int) $starsRequired),
                    'image_url' => is_string($record['image'] ?? null) ? $record['image'] : null,
                    'description' => is_string($record['description'] ?? null) ? $record['description'] : null,
                    'contains' => json_encode($this->normalizeDrops($record['contains'] ?? [], $skinMetadata), JSON_THROW_ON_ERROR),
                    'contains_rare' => json_encode([], JSON_THROW_ON_ERROR),
                    'source_url' => $collectionsUrl,
                    'synced_at' => $now,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];

                $counts['armory']++;
            }

            if (count($rows) < 100) {
                throw new RuntimeException('Too few supported containers were found. Existing data was left untouched.');
            }

            foreach (array_chunk($rows, 5) as $batch) {
                DB::table('opening_containers')->upsert(
                    $batch,
                    ['source_id'],
                    [
                        'name',
                        'market_hash_name',
                        'type',
                        'stars_required',
                        'image_url',
                        'description',
                        'contains',
                        'contains_rare',
                        'source_url',
                        'synced_at',
                        'updated_at',
                    ]
                );
            }

            Cache::forget('opening:catalogue:v2');
            Cache::forget('opening:catalogue:roi:v1');

            $this->newLine();
            $this->info('CS2 Opening catalogue synchronized.');
            $this->info('Configured Armory offers: ' . $counts['armory']);
            $this->info('Weapon cases: ' . $counts['cases']);
            $this->info('Sticker and autograph capsules: ' . $counts['capsules']);
            $this->info('Souvenir packages: ' . $counts['souvenir']);
            $this->info('Total imported: ' . count($rows));
            $this->info('Skin variants indexed: ' . count($skinMetadata));
            $this->warn('The catalogue now includes skin float ranges and StatTrak eligibility. Souvenir wear remains an estimated community model; ROI is withheld when exact fresh variant prices or supported package odds are missing.');

            return self::SUCCESS;
        } catch (QueryException $exception) {
            $sqlState = $exception->errorInfo[0] ?? 'unknown';
            $driverCode = $exception->errorInfo[1] ?? 'unknown';
            $databaseMessage = $exception->errorInfo[2] ?? $exception->getMessage();

            $this->error("Opening catalogue synchronization failed [{$sqlState}/{$driverCode}]: {$databaseMessage}");

            return self::FAILURE;
        } catch (Throwable $exception) {
            $this->error('Opening catalogue synchronization failed: ' . $exception->getMessage());

            return self::FAILURE;
        }
    }

    private function buildSkinMetadata(array $skins): array
    {
        $metadata = [];

        foreach (collect($skins)->filter(fn ($skin) => is_array($skin) && !empty($skin['skin_id']))->groupBy('skin_id') as $skinId => $variants) {
            $normalVariant = $variants->first(
                fn ($variant) => empty($variant['stattrak']) && empty($variant['souvenir'])
            );

            if (!$normalVariant) {
                continue;
            }

            $metadata[(string) $skinId] = [
                'float_min' => isset($normalVariant['min_float']) && is_numeric($normalVariant['min_float'])
                    ? (float) $normalVariant['min_float']
                    : null,
                'float_max' => isset($normalVariant['max_float']) && is_numeric($normalVariant['max_float'])
                    ? (float) $normalVariant['max_float']
                    : null,
                'wearless' => empty($normalVariant['wear']),
                'stattrak' => $variants->contains(fn ($variant) => !empty($variant['stattrak'])),
                'souvenir' => $variants->contains(fn ($variant) => !empty($variant['souvenir'])),
            ];
        }

        return $metadata;
    }

    private function normalizeDrops(mixed $drops, array $skinMetadata = []): array
    {
        if (!is_array($drops)) {
            return [];
        }

        $normalized = [];

        foreach ($drops as $drop) {
            if (!is_array($drop) || !is_string($drop['name'] ?? null)) {
                continue;
            }

            $sourceId = isset($drop['id']) ? (string) $drop['id'] : null;
            $name = $drop['name'];
            $variantMetadata = $sourceId ? ($skinMetadata[$sourceId] ?? []) : [];
            $marketName = $drop['market_hash_name'] ?? null;

            if (!is_string($marketName) || $marketName === '') {
                if (str_starts_with($sourceId ?? '', 'sticker-')) {
                    $marketName = str_starts_with($name, 'Sticker |') ? $name : 'Sticker | ' . $name;
                } elseif (str_starts_with($sourceId ?? '', 'keychain-')) {
                    $marketName = str_starts_with($name, 'Charm |') ? $name : 'Charm | ' . $name;
                } else {
                    $marketName = $name;
                }
            }

            $normalized[] = [
                'id' => $sourceId,
                'name' => $name,
                'market_name' => $marketName,
                'rarity' => $drop['rarity']['name'] ?? null,
                'image_url' => $drop['image'] ?? null,
                'paint_index' => $drop['paint_index'] ?? null,
                'phase' => $drop['phase'] ?? null,
                'float_min' => $variantMetadata['float_min'] ?? (isset($drop['min_float']) && is_numeric($drop['min_float']) ? (float) $drop['min_float'] : null),
                'float_max' => $variantMetadata['float_max'] ?? (isset($drop['max_float']) && is_numeric($drop['max_float']) ? (float) $drop['max_float'] : null),
                'wearless' => (bool) ($variantMetadata['wearless'] ?? false),
                'stattrak' => (bool) ($variantMetadata['stattrak'] ?? ($drop['stattrak'] ?? false)),
                'souvenir' => (bool) ($variantMetadata['souvenir'] ?? ($drop['souvenir'] ?? false)),
            ];
        }

        return $normalized;
    }
}
