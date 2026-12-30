<?php

namespace App\Console\Commands;

use App\Models\Skin;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ImportSteamWebApiProtectedInventory extends Command
{
    protected $signature = 'steam:import-webapi-protected
        {file : Path to SteamWebAPI JSON file}
        {--user= : SkinVault user ID}
        {--apply : Save changes to the database}';

    protected $description = 'Import CS2 trade-protected items from SteamWebAPI JSON';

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

       $json = file_get_contents($file);
$json = preg_replace('/^\xEF\xBB\xBF/', '', $json);
$data = json_decode($json, true);
        if (!is_array($data) || !array_is_list($data)) {
            $this->error('Invalid SteamWebAPI JSON. Expected an array of inventory items.');
            return self::FAILURE;
        }

        $items = [];
        $seenAssets = [];
        $duplicates = 0;
        $invalid = 0;

        foreach ($data as $item) {
            if (!is_array($item)) {
                $invalid++;
                continue;
            }

            // Only import explicitly protected context-16 items.
            if (
                (int) ($item['contextid'] ?? 0) !== 16
                || ($item['tradeprotected'] ?? false) !== true
            ) {
                continue;
            }

            $assetId = (string) ($item['assetid'] ?? '');
            $classId = (string) ($item['classid'] ?? '');
            $instanceId = (string) ($item['instanceid'] ?? '');

            $marketHashName = trim(
                (string) ($item['markethashname'] ?? '')
            );

            if (
                $assetId === ''
                || $classId === ''
                || $instanceId === ''
                || $marketHashName === ''
            ) {
                $invalid++;
                continue;
            }

            if (isset($seenAssets[$assetId])) {
                $duplicates++;
                continue;
            }

            $seenAssets[$assetId] = true;

            $nameParts = preg_split(
                '/\s+\|\s+/',
                $marketHashName,
                2
            );

            $weaponName = trim($nameParts[0] ?? '');
            $skinName = trim($nameParts[1] ?? '');

            // Remove special quality prefixes from the weapon name.
            $weaponName = preg_replace(
                '/^(?:StatTrak™|Souvenir)\s+/u',
                '',
                $weaponName
            );

            // Remove the exterior suffix from the skin name.
            if ($skinName !== '') {
                $skinName = preg_replace(
                    '/\s+\([^)]*\)$/',
                    '',
                    $skinName
                );
            }

            $floatData = is_array($item['float'] ?? null)
                ? $item['float']
                : [];

            $wear = $item['wear'] ?? null;

            if (!is_string($wear) || $wear === '') {
                preg_match(
                    '/\(([^()]*)\)\s*$/',
                    $marketHashName,
                    $wearMatch
                );

                $wear = $wearMatch[1] ?? null;
            }

            $protectionDays = (int) (
                $item['tradeprotectedmaxdays'] ?? 0
            );

            $protectionText = $protectionDays > 0
                ? "SteamWebAPI reports trade protection (maximum {$protectionDays} days)."
                : 'SteamWebAPI reports trade protection.';

            $existing = Skin::query()
                ->where('user_id', $userId)
                ->where('game', 'cs2')
                ->where('asset_id', $assetId)
                ->first();

            $values = [
                'game' => 'cs2',
                'asset_id' => $assetId,
                'class_id' => $classId,
                'instance_id' => $instanceId,
                'market_hash_name' => $marketHashName,
                'weapon_name' => $weaponName ?: null,
                'skin_name' => $skinName ?: null,
                'category' => !empty($item['itemgroup'])
                    ? ucwords((string) $item['itemgroup'])
                    : null,
                'exterior' => $wear,
                'is_stattrak' => (bool) ($item['isstattrak'] ?? false),
                'is_souvenir' => (bool) ($item['issouvenir'] ?? false),
                'tradable' => (bool) ($item['tradable'] ?? false),
                'marketable' => (bool) ($item['marketable'] ?? false),
                'trade_protected' => true,
                'trade_protection_text' => $protectionText,
            ];

            if (is_string($item['rarity'] ?? null)) {
                $values['rarity'] = $item['rarity'];
            }

            if (
                isset($floatData['floatvalue'])
                && is_numeric($floatData['floatvalue'])
            ) {
                $values['float_value'] = (string) $floatData['floatvalue'];
            }

            if (
                isset($floatData['paintseed'])
                && is_numeric($floatData['paintseed'])
            ) {
                $values['paint_seed'] = (int) $floatData['paintseed'];
            }

            if (
                !empty($item['image'])
                && is_string($item['image'])
            ) {
                $values['image_url'] = $item['image'];
            }

            if (
                !empty($item['inspectlink'])
                && is_string($item['inspectlink'])
            ) {
                $values['inspect_link'] = $item['inspectlink'];
            }

            if (!empty($floatData['stickers']) && is_array($floatData['stickers'])) {
                $values['stickers'] = $floatData['stickers'];
            }

            if (!empty($floatData['keychains']) && is_array($floatData['keychains'])) {
                $values['charms'] = $floatData['keychains'];
            }

            $items[] = [
                'asset_id' => $assetId,
                'market_hash_name' => $marketHashName,
                'existing_id' => $existing?->id,
                'values' => $values,
            ];
        }

        $creates = array_filter(
            $items,
            fn ($item) => $item['existing_id'] === null
        );

        $updates = array_filter(
            $items,
            fn ($item) => $item['existing_id'] !== null
        );

        $this->info('SteamWebAPI protected inventory inspection');
        $this->line('Database: ' . DB::connection()->getDatabaseName());
        $this->line('User ID: ' . $userId);
        $this->line('Items in JSON: ' . count($data));
        $this->line('Protected items found: ' . count($items));
        $this->line('New records to create: ' . count($creates));
        $this->line('Existing records to update: ' . count($updates));
        $this->line('Duplicate assets skipped: ' . $duplicates);
        $this->line('Invalid items skipped: ' . $invalid);

        foreach ($items as $item) {
            $action = $item['existing_id'] === null
                ? 'CREATE'
                : 'UPDATE';

            $this->line(
                $action . ' | '
                . $item['asset_id'] . ' | '
                . $item['market_hash_name']
            );
        }

        if (!$this->option('apply')) {
            $this->warn('DRY RUN: no database changes were made.');
            $this->line('Use --apply after reviewing the results.');
            return self::SUCCESS;
        }

        DB::transaction(function () use ($items, $userId) {
            foreach ($items as $item) {
                if ($item['existing_id'] !== null) {
                    Skin::query()
                        ->whereKey($item['existing_id'])
                        ->where('user_id', $userId)
                        ->where('game', 'cs2')
                        ->update($item['values']);

                    continue;
                }

                Skin::create(array_merge(
                    $item['values'],
                    [
                        'user_id' => $userId,
                        'status' => 'owned',
                        'purchase_currency' => 'DKK',
                    ]
                ));
            }
        });

        $this->info('New protected records created: ' . count($creates));
        $this->info('Existing records updated: ' . count($updates));

        return self::SUCCESS;
    }
}
