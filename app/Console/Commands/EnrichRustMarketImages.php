<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class EnrichRustMarketImages extends Command
{
    protected $signature = 'market:enrich-rust-images
        {--limit=0 : Maximum Rust items to process; 0 means all}
        {--dry-run : Preview matches without updating the database}';

    protected $description = 'Enrich missing Rust marketplace images using exact Rust Wiki matches';

    public function handle(): int
    {
        $key = config('services.rust_wiki.key');

        if (!$key) {
            $this->error('Rust Wiki API key is missing from Laravel configuration.');
            return self::FAILURE;
        }

        $limit = max(0, (int) $this->option('limit'));
        $perPage = 200;
        $page = 1;
        $pages = null;
        $imageMap = [];

        $this->info('Downloading Rust Wiki skin catalogue...');

        do {
            $response = Http::timeout(30)
                ->withHeaders([
                    'Accept' => 'application/json',
                    'X-API-Key' => $key,
                ])
                ->get('https://rust.wiki/api/v1/skins', [
                    'page' => $page,
                    'per_page' => $perPage,
                ]);

            if (!$response->successful()) {
                $this->error("Rust Wiki returned HTTP {$response->status()} on page {$page}.");
                return self::FAILURE;
            }

            $data = $response->json();

            if (!is_array($data) || !isset($data['results']) || !is_array($data['results'])) {
                $this->error("Invalid Rust Wiki response on page {$page}.");
                return self::FAILURE;
            }

            foreach ($data['results'] as $skin) {
                $name = $skin['market_hash_name'] ?? null;
                $url = $skin['icon_url'] ?? null;

                if (
                    is_string($name) &&
                    $name !== '' &&
                    is_string($url) &&
                    filter_var($url, FILTER_VALIDATE_URL) &&
                    in_array(parse_url($url, PHP_URL_SCHEME), ['http', 'https'], true)
                ) {
                    $imageMap[$name] ??= $url;
                }
            }

            $pages ??= (int) ($data['pages'] ?? ceil(
                ((int) ($data['total'] ?? count($data['results']))) / $perPage
            ));

            $this->line("Downloaded page {$page} of {$pages}.");

            $page++;

            if ($page <= $pages) {
                usleep(150000);
            }
        } while ($page <= $pages);

        $query = DB::table('market_items')
            ->where('game', 'rust')
            ->where(function ($query) {
                $query->whereNull('image_url')
                    ->orWhere('image_url', '');
            })
            ->orderBy('id');

        if ($limit > 0) {
            $query->limit($limit);
        }

        $items = $query->get(['id', 'market_hash_name']);

        $matched = 0;
        $unmatched = 0;
        $updated = 0;

        foreach ($items as $item) {
            $imageUrl = $imageMap[$item->market_hash_name] ?? null;

            if (!$imageUrl) {
                $unmatched++;
                $this->line("NO MATCH: {$item->market_hash_name}");
                continue;
            }

            $matched++;
            $this->line("MATCH: {$item->market_hash_name}");

            if (!$this->option('dry-run')) {
                $updated += DB::table('market_items')
                    ->where('id', $item->id)
                    ->where('game', 'rust')
                    ->where(function ($query) {
                        $query->whereNull('image_url')
                            ->orWhere('image_url', '');
                    })
                    ->update(['image_url' => $imageUrl]);
            }
        }

        $this->newLine();
        $this->info($this->option('dry-run')
            ? 'DRY RUN completed. No database records were changed.'
            : 'Rust image enrichment completed.');

        $this->table(
            ['Result', 'Count'],
            [
                ['Rust items checked', $items->count()],
                ['Exact image matches', $matched],
                ['No exact image match', $unmatched],
                ['Images updated', $updated],
            ]
        );

        return self::SUCCESS;
    }
}