<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class SyncTf2MarketImages extends Command
{
    protected $signature = 'market:sync-tf2-market-images
        {--limit=25 : Maximum items to process}
        {--delay=1000 : Delay between requests in milliseconds}
        {--after-id=0 : Continue after this database ID}';

    protected $description = 'Fetch missing TF2 images from Steam Market listings';

    public function handle(): int
    {
        $limit = max(1, (int) $this->option('limit'));
        $delay = max(500, (int) $this->option('delay'));
        $afterId = max(0, (int) $this->option('after-id'));

        $items = DB::table('market_items')
            ->where('game', 'tf2')
            ->whereNull('image_url')
            ->where('id', '>', $afterId)
            ->orderBy('id')
            ->limit($limit)
            ->get(['id', 'market_hash_name']);

        if ($items->isEmpty()) {
            $this->info('No more missing TF2 images in this range.');
            return self::SUCCESS;
        }

        $updated = 0;
        $notFound = 0;
        $lastId = $afterId;


foreach ($items as $item) {
    $lastId = $item->id;

    $url = 'https://steamcommunity.com/market/listings/440/'
        . rawurlencode($item->market_hash_name);

    $this->line("Checking: {$item->market_hash_name}");

    try {
        $response = Http::withUserAgent('Mozilla/5.0')
            ->timeout(20)
            ->get($url);

        if ($response->status() === 429) {
            $lastId = $item->id - 1;
            $this->warn('Steam rate limit reached. Stopping this batch.');
            break;
        }

        if (!$response->successful()) {
            $notFound++;
        } else {
            preg_match(
                '~https?://community\.steamstatic\.com/economy/image/[A-Za-z0-9_-]+~',
                $response->body(),
                $matches
            );

            if (empty($matches[0])) {
                $notFound++;
            } else {
                $changed = DB::table('market_items')
                    ->where('game', 'tf2')
                    ->where('market_hash_name', $item->market_hash_name)
                    ->whereNull('image_url')
                    ->update(['image_url' => $matches[0]]);

                $updated += $changed;

                if ($changed) {
                    $this->info('Image saved.');
                }
            }
        }
    } catch (\Throwable $e) {
        $this->warn('Request failed: ' . $e->getMessage());
        $notFound++;
    }

    // Always pause after a request, even if it failed or had no image.
    usleep($delay * 1000);
}


        $this->newLine();
        $this->info("Images saved: {$updated}");
        $this->info("Items without an image: {$notFound}");
        $this->info("Last processed database ID: {$lastId}");
        $this->comment("Continue with --after-id={$lastId}");

        return self::SUCCESS;
    }
}
