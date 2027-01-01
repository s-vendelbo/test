<?php

namespace App\Console\Commands;

use App\Models\Collection;
use App\Models\MarketItem;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class ImportCs2Collections extends Command
{
    protected $signature = 'app:import-cs2-collections';

    protected $description = 'Import CS2 collections and their official skin membership';

    public function handle(): int
    {
        $file = database_path('data/cs2-collections.json');

        if (!is_file($file)) {
            $this->error("Collection data file not found: {$file}");
            return self::FAILURE;
        }

        try {
            $collections = json_decode(
                file_get_contents($file),
                true,
                512,
                JSON_THROW_ON_ERROR
            );

            if (!is_array($collections)) {
                throw new RuntimeException('Invalid collection JSON structure.');
            }

            $imported = 0;
            $matched = 0;
            $unmatched = 0;

            foreach ($collections as $data) {
                $name = $data['name'] ?? null;
                $image = collect([
                    $data['image_url'] ?? null,
                    $data['image'] ?? null,
                    $data['crates'][0]['image'] ?? null,
                    $data['crates'][0]['image_url'] ?? null,
                    $data['crates'][0]['icon_url'] ?? null,
                ])->first(fn ($value) => is_string($value) && trim($value) !== '');
                $contains = $data['contains'] ?? [];

                if (!is_string($name) || !is_array($contains)) {
                    continue;
                }

                DB::transaction(function () use (
                    $name,
                    $image,
                    $contains,
                    &$imported,
                    &$matched,
                    &$unmatched
                ) {
                    $values = ['slug' => Str::slug($name)];

                    // Do not erase a previously imported image when a source
                    // record omits artwork or uses a different JSON shape.
                    if (is_string($image) && trim($image) !== '') {
                        $values['image_url'] = trim($image);
                    }

                    $collection = Collection::updateOrCreate(
                        ['name' => $name],
                        $values
                    );

                    $ids = [];

                    foreach ($contains as $skin) {
                        $skinName = $skin['name'] ?? null;

                        if (!is_string($skinName) || trim($skinName) === '') {
                            continue;
                        }

                        $prefix = $skinName . ' (';

                        $items = MarketItem::query()->where('game', 'cs2')
                            ->where(function ($query) use ($skinName, $prefix) {
                                $query->where('market_hash_name', $skinName)
                                    ->orWhereRaw(
                                        'LEFT(market_hash_name, ?) = ?',
                                        [strlen($prefix), $prefix]
                                    );
                            })
                            ->pluck('id');

                        if ($items->isEmpty()) {
                            $unmatched++;
                            continue;
                        }

                        $matched += $items->count();

                        foreach ($items as $id) {
                            $ids[] = $id;
                        }
                    }

                    $ids = array_values(array_unique($ids));

                    if (!empty($ids)) {
                        $collection->marketItems()->sync($ids);
                    }

                    $imported++;
                });
            }

            $this->info("Collections imported: {$imported}");
            $this->info("Market item matches: {$matched}");
            $this->warn("Unmatched skins: {$unmatched}");

            return self::SUCCESS;

        } catch (Throwable $exception) {
            $this->error($exception->getMessage());
            return self::FAILURE;
        }
    }
}
