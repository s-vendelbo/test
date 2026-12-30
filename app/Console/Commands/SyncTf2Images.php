<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use JsonException;

class SyncTf2Images extends Command
{
    protected $signature = 'market:sync-tf2-images
        {--dry-run : Preview matches without updating the database}';

    protected $description = 'Fill missing TF2 market item images from the Steam item schema';

    public function handle(): int
    {
        $schemaPath = storage_path('app/tf2-item-schema.json');

        if (!is_file($schemaPath)) {
            $this->error("TF2 schema file not found: {$schemaPath}");
            return self::FAILURE;
        }

        try {
            $schema = json_decode(
                file_get_contents($schemaPath),
                true,
                512,
                JSON_THROW_ON_ERROR
            );
        } catch (JsonException $e) {
            $this->error('Could not read TF2 schema JSON: ' . $e->getMessage());
            return self::FAILURE;
        }

        $items = $schema['result']['items'] ?? [];

        if (!is_array($items) || empty($items)) {
            $this->error('No TF2 items were found in the schema.');
            return self::FAILURE;
        }

        // Build an exact-name lookup of available Steam image URLs.
        $images = [];

        foreach ($items as $item) {
            $name = trim($item['name'] ?? '');
            $url = trim($item['image_url'] ?? '');

            if ($name !== '' && filter_var($url, FILTER_VALIDATE_URL)) {
                $images[$name] = $url;
            }
        }

        $this->info('TF2 schema items with images: ' . count($images));

        // Only match TF2 records with an exact market name and no image.
        $query = DB::table('market_items')
            ->where('game', 'tf2')
            ->whereNull('image_url')
            ->whereIn('market_hash_name', array_keys($images));

        $matches = $query->count();

        $this->info("Exact database matches with missing images: {$matches}");

        if ($this->option('dry-run')) {
            $this->warn('DRY RUN: no database records were changed.');
            return self::SUCCESS;
        }

        $updated = 0;

        $query->orderBy('id')->chunkById(500, function ($rows) use ($images, &$updated) {
            foreach ($rows as $row) {
                $url = $images[$row->market_hash_name] ?? null;

                if (!$url) {
                    continue;
                }

                $changed = DB::table('market_items')
                    ->where('id', $row->id)
                    ->where('game', 'tf2')
                    ->whereNull('image_url')
                    ->update(['image_url' => $url]);

                $updated += $changed;
            }
        });

        $this->info("TF2 images added: {$updated}");
        $this->info('Existing images were left unchanged.');

        return self::SUCCESS;
    }
}
