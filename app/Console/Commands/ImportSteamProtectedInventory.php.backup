<?php

namespace App\Console\Commands;

use App\Models\Skin;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ImportSteamProtectedInventory extends Command
{
    protected $signature = 'steam:import-protected
        {file : Path to exported Steam context-16 JSON}
        {--user= : SkinBuddy user ID}
        {--apply : Save changes to the database}';

    protected $description = 'Import CS2 Steam trade-protected inventory metadata';

    public function handle(): int
    {
        $userId = (int) $this->option('user');
        $file = $this->argument('file');

        if ($userId <= 0 || !User::query()->find($userId)) {
            $this->error('A valid --user ID is required.');
            return self::FAILURE;
        }

        if (!is_file($file) || !is_readable($file)) {
            $this->error('JSON file does not exist or cannot be read.');
            return self::FAILURE;
        }

        $data = json_decode(file_get_contents($file), true);

        if (
            !is_array($data)
            || empty($data['success'])
            || !isset($data['rgInventory'])
            || !is_array($data['rgInventory'])
            || !isset($data['rgDescriptions'])
            || !is_array($data['rgDescriptions'])
        ) {
            $this->error('Invalid Steam context-16 JSON structure.');
            return self::FAILURE;
        }

        if (!empty($data['more'])) {
            $this->error('Export has more pages. Import refused to avoid partial inventory.');
            return self::FAILURE;
        }

        $findTag = function (array $tags, string $category): ?string {
            foreach ($tags as $tag) {
                if (strcasecmp($tag['category'] ?? '', $category) === 0) {
                    return $tag['localized_tag_name']
                        ?? $tag['localized_category_name']
                        ?? $tag['internal_name']
                        ?? null;
                }
            }

            return null;
        };

        $items = [];
        $unmatched = 0;
        $missingDescriptions = 0;
        $notProtected = 0;

        foreach ($data['rgInventory'] as $key => $asset) {
            $assetId = (string) ($asset['id'] ?? $key);
            $classId = (string) ($asset['classid'] ?? '');
            $instanceId = (string) ($asset['instanceid'] ?? '');

            if ($assetId === '' || $classId === '' || $instanceId === '') {
                $unmatched++;
                continue;
            }

            $descriptionKey = $classId . '_' . $instanceId;
            $description = $data['rgDescriptions'][$descriptionKey] ?? null;

            if (!is_array($description)) {
                $missingDescriptions++;
                continue;
            }

            $marketHashName = trim((string) ($description['market_hash_name'] ?? ''));

            if ($marketHashName === '') {
                $unmatched++;
                continue;
            }

            $expiryLines = [];

            foreach ($description['owner_descriptions'] ?? [] as $line) {
                $text = trim(html_entity_decode(
                    strip_tags((string) ($line['value'] ?? '')),
                    ENT_QUOTES | ENT_HTML5,
                    'UTF-8'
                ));

                if (
                    $text !== ''
                    && preg_match('/trade-protected/i', $text)
                ) {
                    $expiryLines[] = $text;
                }
            }

            $expiryText = implode(' | ', array_unique($expiryLines));

            if ($expiryText === '') {
                $notProtected++;
                continue;
            }

            $existing = Skin::query()
                ->where('user_id', $userId)
                ->where('game', 'cs2')
                ->where('asset_id', $assetId)
                ->first();

            $tags = $description['tags'] ?? [];
            $itemName = $description['name'] ?? $marketHashName;
            $nameParts = preg_split('/\s+\|\s+/', $itemName, 2);

            $weaponName = $nameParts[0] ?? null;
            $skinName = $nameParts[1] ?? null;

            if ($skinName) {
                $skinName = preg_replace('/\s+\([^)]*\)$/', '', $skinName);
            }

            $quality = $findTag($tags, 'Quality');

            $items[] = [
                'asset_id' => $assetId,
                'class_id' => $classId,
                'instance_id' => $instanceId,
                'market_hash_name' => $marketHashName,
                'weapon_name' => $weaponName,
                'skin_name' => $skinName,
                'category' => $findTag($tags, 'Type'),
                'exterior' => $findTag($tags, 'Exterior'),
                'rarity' => $findTag($tags, 'Rarity'),
                'image_url' => !empty($description['icon_url'])
                    ? 'https://community.cloudflare.steamstatic.com/economy/image/'
                        . $description['icon_url']
                    : null,
                'is_stattrak' => $quality !== null
                    && stripos($quality, 'stattrak') !== false,
                'is_souvenir' => $quality !== null
                    && stripos($quality, 'souvenir') !== false,
                'expiry_text' => $expiryText,
                'existing_id' => $existing?->id,
                'existing_status' => $existing?->status,
            ];
        }

        $creates = array_filter($items, fn ($item) => $item['existing_id'] === null);
        $updates = array_filter($items, fn ($item) => $item['existing_id'] !== null);

        $this->info('Steam context-16 import inspection');
        $this->line('Database: ' . DB::connection()->getDatabaseName());
        $this->line('User ID: ' . $userId);
        $this->line('Assets in export: ' . count($data['rgInventory']));
        $this->line('Protected items ready: ' . count($items));
        $this->line('New records to create: ' . count($creates));
        $this->line('Existing records to update: ' . count($updates));
        $this->line('Unmatched assets: ' . $unmatched);
        $this->line('Missing descriptions: ' . $missingDescriptions);
        $this->line('Without explicit protection message: ' . $notProtected);

        foreach ($items as $item) {
            $action = $item['existing_id'] === null ? 'CREATE' : 'UPDATE';

            $this->line(
                $action . ' | ' . $item['asset_id']
                . ' | ' . $item['market_hash_name']
                . ' | ' . $item['expiry_text']
            );
        }

        if (!$this->option('apply')) {
            $this->warn('DRY RUN: no database changes were made.');
            $this->line('Use --apply only after reviewing the records.');
            return self::SUCCESS;
        }

        DB::transaction(function () use ($items, $userId) {
            foreach ($items as $item) {
                $protectionValues = [
                    'trade_protected' => true,
                    'trade_protection_text' => $item['expiry_text'],
                    'trade_protected_until' => null,
                    'tradable' => false,
                    'marketable' => false,
                ];

                if ($item['existing_id'] !== null) {
                    Skin::query()
                        ->whereKey($item['existing_id'])
                        ->where('user_id', $userId)
                        ->where('game', 'cs2')
                        ->update($protectionValues);

                    continue;
                }

                Skin::create(array_merge([
                    'user_id' => $userId,
                    'game' => 'cs2',
                    'asset_id' => $item['asset_id'],
                    'class_id' => $item['class_id'],
                    'instance_id' => $item['instance_id'],
                    'market_hash_name' => $item['market_hash_name'],
                    'weapon_name' => $item['weapon_name'],
                    'skin_name' => $item['skin_name'],
                    'category' => $item['category'],
                    'exterior' => $item['exterior'],
                    'rarity' => $item['rarity'],
                    'image_url' => $item['image_url'],
                    'is_stattrak' => $item['is_stattrak'],
                    'is_souvenir' => $item['is_souvenir'],
                    'status' => 'owned',
                ], $protectionValues));
            }
        });

        $this->info('New protected records created: ' . count($creates));
        $this->info('Existing records updated: ' . count($updates));

        return self::SUCCESS;
    }
}