<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

class ImportCs2Rarities extends Command
{
    protected $signature = 'rarity:sync-cs2 {--apply : Actually update the database}';

    protected $description = 'Import official CS2 item rarities from ByMykel';

    public function handle(): int
    {
        $baseUrl = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';

        $endpoints = [
            'skins_not_grouped.json',
            'stickers.json',
            'sticker_slabs.json',
            'graffiti.json',
            'keychains.json',
            'patches.json',
            'music_kits.json',
            'collectibles.json',
            'agents.json',
            'crates.json',
            'keys.json',
            'base_weapons.json',
            'highlights.json',
            'pets.json',
            'tools.json',
        ];

        $this->info('Downloading CS2 item rarity datasets...');

        try {
            $raritiesByName = [];
            $totalEntries = 0;

            foreach ($endpoints as $endpoint) {
                $this->line("Downloading: {$endpoint}");

                $response = Http::timeout(180)
                    ->retry(2, 1000)
                    ->get($baseUrl . $endpoint);

                if (!$response->successful()) {
                    throw new RuntimeException(
                        "{$endpoint} returned HTTP " . $response->status()
                    );
                }

                $items = $response->json();

                if (!is_array($items)) {
                    throw new RuntimeException(
                        "Invalid response from {$endpoint}"
                    );
                }

                $totalEntries += count($items);

                foreach ($items as $item) {
                    $name = $item['market_hash_name'] ?? null;
                    $rarity = $item['rarity']['name'] ?? null;

                    if (!$name || !$rarity) {
                        continue;
                    }

                    $raritiesByName[$name][$rarity] = true;
                }
            }

            $matched = 0;
            $updated = 0;
            $ambiguous = 0;

            foreach ($raritiesByName as $name => $rarities) {
                // Never guess if different datasets disagree.
                if (count($rarities) !== 1) {
                    $ambiguous++;
                    continue;
                }

                $rarity = array_key_first($rarities);

                $query = DB::table('market_items')->where('game', 'cs2')
                    ->where('market_hash_name', $name)
                    ->whereNull('rarity');

                $count = (clone $query)->count();

                $matched += $count;

                if ($this->option('apply') && $count > 0) {
                    $updated += $query->update([
                        'rarity' => $rarity,
                        'updated_at' => now(),
                    ]);
                }
            }

            $this->newLine();
            $this->info("API entries received: {$totalEntries}");
            $this->info("Unique market names with rarity: " . count($raritiesByName));
            $this->info("Missing rarity matches found: {$matched}");
            $this->info("Ambiguous names skipped: {$ambiguous}");

            if ($this->option('apply')) {
                $this->info("Records updated: {$updated}");
            } else {
                $this->warn('DRY RUN: No database records were changed.');
                $this->info('Run with --apply to update the database.');
            }

            return self::SUCCESS;

        } catch (Throwable $exception) {
            $this->error($exception->getMessage());

            return self::FAILURE;
        }
    }
}
