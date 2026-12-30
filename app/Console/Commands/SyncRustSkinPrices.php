<?php

namespace App\Console\Commands;

use App\Models\MarketItem;
use App\Models\PriceHistory;
use App\Models\Skin;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class SyncRustSkinPrices extends Command
{
    protected $signature = 'prices:sync-rust
        {--apply : Save verified catalogue prices to owned Rust skins}
        {--limit=0 : Maximum number of owned Rust skins to inspect}
        {--name= : Match one exact market hash name}';

    protected $description = 'Sync trusted Skinport Rust catalogue prices to owned Rust skins';

    public function handle(): int
    {
        try {
            $query = Skin::query()
                ->where('game', 'rust')
                ->where('status', 'owned')
                ->orderBy('id');

            if ($this->option('name')) {
                $query->where('market_hash_name', $this->option('name'));
            }

            $limit = max(0, (int) $this->option('limit'));

            if ($limit > 0) {
                $query->limit($limit);
            }

            $skins = $query->get([
                'id',
                'user_id',
                'market_hash_name',
            ]);

            $catalogue = MarketItem::query()
                ->where('game', 'rust')
                ->where('source', 'Skinport')
                ->where('currency', 'DKK')
                ->whereNotNull('last_updated')
                ->whereNotNull('min_price')
                ->where('min_price', '>', 0)
                ->whereIn('market_hash_name', $skins->pluck('market_hash_name')->unique())
                ->get()
                ->keyBy('market_hash_name');

            $matched = 0;
            $missing = 0;
            $updated = 0;
            $now = now();

            foreach ($skins as $skin) {
                $item = $catalogue->get($skin->market_hash_name);

                if (!$item) {
                    $missing++;
                    continue;
                }

                $price = (float) $item->min_price;

                if ($price <= 0) {
                    $missing++;
                    continue;
                }

                $matched++;

                if (!$this->option('apply')) {
                    $this->line(
                        "DRY RUN: {$skin->market_hash_name} | {$price} DKK"
                    );
                    continue;
                }

                DB::transaction(function () use ($skin, $price, $now) {
                    DB::table('skins')
                        ->where('id', $skin->id)
                        ->where('game', 'rust')
                        ->update([
                            'current_price' => $price,
                            'last_trusted_price' => $price,
                            'current_price_currency' => 'DKK',
                            'price_source' => 'Skinport',
                            'price_status' => 'verified',
                            'price_flag_reason' => null,
                            'price_verified_at' => $now,
                            'price_updated_at' => $now,
                            'updated_at' => $now,
                        ]);

                    PriceHistory::insert([
                        'user_id' => $skin->user_id,
                        'skin_id' => $skin->id,
                        'provider' => 'Skinport',
                        'price' => $price,
                        'currency' => 'DKK',
                        'captured_at' => $now,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                });

                $updated++;
            }

            $this->newLine();
            $this->info('Rust skin pricing completed.');
            $this->info('Owned Rust skins inspected: ' . $skins->count());
            $this->info("Catalogue price matches: {$matched}");
            $this->info("Without a catalogue price: {$missing}");

            if ($this->option('apply')) {
                $this->info("Skins updated: {$updated}");
            } else {
                $this->warn('DRY RUN ONLY: no database records were changed.');
                $this->info('Use --apply to save these prices.');
            }

            Log::info('Rust skin pricing sync completed', [
                'inspected' => $skins->count(),
                'matched' => $matched,
                'missing' => $missing,
                'updated' => $updated,
                'applied' => (bool) $this->option('apply'),
            ]);

            return self::SUCCESS;
        } catch (Throwable $exception) {
            Log::error('Rust skin pricing sync failed', [
                'message' => $exception->getMessage(),
            ]);

            $this->error($exception->getMessage());

            return self::FAILURE;
        }
    }
}
