<?php

namespace App\Console\Commands;

use App\Models\Collection;
use App\Models\MarketItem;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class SyncCollections extends Command
{
    protected $signature = 'app:sync-collections';

    protected $description = 'Import CS2 collections and link market items';

    public function handle(): int
    {
        $path = database_path('data/cs2-collections.json');

        if (!File::exists($path)) {
            $this->error("JSON file not found: {$path}");
            return self::FAILURE;
        }

        $data = json_decode(File::get($path), true);

        if (!is_array($data)) {
            $this->error('Invalid collection JSON.');
            return self::FAILURE;
        }

        $created = 0;
        $linked = 0;
        $missing = 0;

        foreach ($data as $entry) {
            if (empty($entry['name'])) {
                continue;
            }

            DB::transaction(function () use (
                $entry,
                &$created,
                &$linked,
                &$missing
            ) {
                $image = collect([
                    $entry['image_url'] ?? null,
                    $entry['image'] ?? null,
                    $entry['crates'][0]['image'] ?? null,
                    $entry['crates'][0]['image_url'] ?? null,
                    $entry['crates'][0]['icon_url'] ?? null,
                ])->first(fn ($value) => is_string($value) && trim($value) !== '');

                $values = ['name' => $entry['name']];

                // Preserve existing artwork when this source record has none.
                if (is_string($image) && trim($image) !== '') {
                    $values['image_url'] = trim($image);
                }

                $collection = Collection::updateOrCreate(
                    ['slug' => Str::slug($entry['name'])],
                    $values
                );

                if ($collection->wasRecentlyCreated) {
                    $created++;
                }

                $marketItemIds = [];

                foreach ($entry['contains'] ?? [] as $skin) {
                    if (empty($skin['name'])) {
                        continue;
                    }

                    // Match all wear variants of the base skin name.
                    $skinName = $skin['name'];

$matches = MarketItem::query()->where('game', 'cs2')
    ->where(function ($query) use ($skinName) {
        $query
            // Normal skins with wear variants
            ->where('market_hash_name', 'like', $skinName . ' (%)')

            // Stickers and other items
            ->orWhere('market_hash_name', 'like', '% | ' . $skinName)
            ->orWhere('market_hash_name', 'like', '% | ' . $skinName . ' |%')

            // Agents with exact names
            ->orWhere('market_hash_name', $skinName);
    })
    ->pluck('id');

                    if ($matches->isEmpty()) {
                        $missing++;
                        continue;
                    }

                    foreach ($matches as $id) {
                        $marketItemIds[] = $id;
                    }
                }

                $marketItemIds = array_values(array_unique($marketItemIds));

                $collection->marketItems()->sync($marketItemIds);

                $linked += count($marketItemIds);
            });
        }

        $this->newLine();
        $this->info('Collection synchronization completed.');
        $this->info("New collections: {$created}");
        $this->info("Skin links created/updated: {$linked}");
        $this->info("Skins not found in market_items: {$missing}");

        return self::SUCCESS;
    }
}
