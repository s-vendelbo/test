<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use RuntimeException;
use Throwable;

class SyncOpeningCatalogue extends Command
{
    protected $signature = 'opening:sync-catalogue';

    protected $description = 'Synchronize CS2 cases, sticker capsules and souvenir packages from the ByMykel dataset';

    public function handle(): int
    {
        $url = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json';

        try {
            $this->info('Downloading the CS2 container catalogue...');

            $response = Http::timeout(120)
                ->retry(2, 1000)
                ->acceptJson()
                ->get($url);

            if (!$response->successful()) {
                throw new RuntimeException('Container source returned HTTP ' . $response->status());
            }

            $records = $response->json();

            if (!is_array($records) || count($records) < 100) {
                throw new RuntimeException('The source returned an invalid or unexpectedly small container catalogue. Existing data was left untouched.');
            }

            $now = now();
            $rows = [];
            $counts = [
                'cases' => 0,
                'capsules' => 0,
                'souvenir' => 0,
            ];

            foreach ($records as $record) {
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

                $contains = $this->normalizeDrops($record['contains'] ?? []);
                $rare = $this->normalizeDrops($record['contains_rare'] ?? []);

                $rows[] = [
                    'source_id' => (string) $record['id'],
                    'name' => (string) $record['name'],
                    'market_hash_name' => is_string($record['market_hash_name'] ?? null)
                        ? $record['market_hash_name']
                        : null,
                    'type' => $type,
                    'image_url' => is_string($record['image'] ?? null) ? $record['image'] : null,
                    'description' => is_string($record['description'] ?? null) ? $record['description'] : null,
                    'contains' => json_encode($contains, JSON_THROW_ON_ERROR),
                    'contains_rare' => json_encode($rare, JSON_THROW_ON_ERROR),
                    'source_url' => $url,
                    'synced_at' => $now,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];

                $counts[$type]++;
            }

            if (count($rows) < 100) {
                throw new RuntimeException('Too few supported containers were found. Existing data was left untouched.');
            }

            foreach (array_chunk($rows, 100) as $batch) {
                DB::table('opening_containers')->upsert(
                    $batch,
                    ['source_id'],
                    [
                        'name',
                        'market_hash_name',
                        'type',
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

            $this->newLine();
            $this->info('CS2 container catalogue synchronized.');
            $this->info('Cases: ' . $counts['cases']);
            $this->info('Sticker and autograph capsules: ' . $counts['capsules']);
            $this->info('Souvenir packages: ' . $counts['souvenir']);
            $this->info('Total imported: ' . count($rows));
            Cache::forget('opening:catalogue:v1');\n\n            $this->warn('The source supplies container contents, not verified per-item opening probabilities. ROI remains disabled until odds are connected.');

            return self::SUCCESS;
        } catch (Throwable $exception) {
            $this->error('Container catalogue synchronization failed: ' . $exception->getMessage());

            return self::FAILURE;
        }
    }

    private function normalizeDrops(mixed $drops): array
    {
        if (!is_array($drops)) {
            return [];
        }

        $normalized = [];

        foreach ($drops as $drop) {
            if (!is_array($drop) || !is_string($drop['name'] ?? null)) {
                continue;
            }

            $normalized[] = [
                'id' => isset($drop['id']) ? (string) $drop['id'] : null,
                'name' => $drop['name'],
                'rarity' => $drop['rarity']['name'] ?? null,
                'image_url' => $drop['image'] ?? null,
                'paint_index' => $drop['paint_index'] ?? null,
                'phase' => $drop['phase'] ?? null,
            ];
        }

        return $normalized;
    }
}
