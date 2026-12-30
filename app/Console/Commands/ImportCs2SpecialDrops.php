<?php

namespace App\Console\Commands;

use App\Models\Collection;
use App\Models\MarketItem;
use Illuminate\Console\Command;

class ImportCs2SpecialDrops extends Command
{
    protected $signature = 'cs2:import-special-drops';

    protected $description = 'Import CS2 rare knife and glove drops for collections';

    public function handle(): int
    {
        $collectionsPath = database_path('data/cs2-collections.json');
        $cratesPath = database_path('data/cs2-crates.json');

        if (!file_exists($collectionsPath) || !file_exists($cratesPath)) {
            $this->error('Could not find the CS2 collections or crates JSON file.');
            return self::FAILURE;
        }

        $collectionData = json_decode(
            file_get_contents($collectionsPath),
            true,
            512,
            JSON_THROW_ON_ERROR
        );

        $crateData = json_decode(
            file_get_contents($cratesPath),
            true,
            512,
            JSON_THROW_ON_ERROR
        );

        $cratesByName = [];

        foreach ($crateData as $crate) {
            if (!empty($crate['name'])) {
                $cratesByName[$crate['name']] = $crate;
            }
        }

        $linkedCollections = 0;
        $linkedItems = 0;
        $unmatchedDrops = [];

        foreach ($collectionData as $entry) {
            if (empty($entry['name']) || empty($entry['crates'])) {
                continue;
            }

            $collection = Collection::where('name', $entry['name'])->first();

            if (!$collection) {
                continue;
            }

            $itemIds = [];

            foreach ($entry['crates'] as $crateReference) {
                $crateName = $crateReference['name'] ?? null;

                if (!$crateName || !isset($cratesByName[$crateName])) {
                    continue;
                }

                $crate = $cratesByName[$crateName];

                if (($crate['type'] ?? null) !== 'Case') {
                    continue;
                }

                foreach (($crate['contains_rare'] ?? []) as $drop) {
                    $dropName = trim($drop['name'] ?? '');

                    // CS2 knives and gloves use the star prefix.
                    if ($dropName === '' || !str_starts_with($dropName, '★ ')) {
                        continue;
                    }

                    $matches = MarketItem::query()
                        ->where('game', 'cs2')
                        ->where(function ($query) use ($dropName) {
                            $query->where('market_hash_name', $dropName)
                                ->orWhere('market_hash_name', 'like', $dropName . ' (%)');
                        })
                        ->pluck('id')
                        ->all();

                    if (count($matches) === 0) {
                        $unmatchedDrops[$dropName] = true;
                        continue;
                    }

                    $itemIds = array_merge($itemIds, $matches);
                }
            }

            $itemIds = array_values(array_unique($itemIds));

            if (count($itemIds) > 0) {
                $collection->specialDrops()->sync($itemIds);

                $linkedCollections++;
                $linkedItems += count($itemIds);

                $this->line(
                    $collection->name . ': ' . count($itemIds) . ' special-drop items linked.'
                );
            }
        }

        $this->newLine();
        $this->info('Special-drop import completed.');
        $this->info('Collections linked: ' . $linkedCollections);
        $this->info('Market items linked: ' . $linkedItems);
        $this->info('Unmatched rare drop names: ' . count($unmatchedDrops));

        foreach (array_keys($unmatchedDrops) as $name) {
            $this->warn('Not found in market database: ' . $name);
        }

        return self::SUCCESS;
    }
}
