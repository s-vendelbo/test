<?php

namespace App\Services;

use App\Models\SteamInventoryItem;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class SteamCommunityInventoryService
{
    private const APP_ID = '753';
    private const CONTEXT_ID = '6';
    private const PAGE_SIZE = 2000;
    private const MAX_PAGES = 100;

    public function sync(int $userId, string $steamId): array
    {
        $baseUrl = "https://steamcommunity.com/inventory/{$steamId}/"
            .self::APP_ID.'/'.self::CONTEXT_ID;

        $assets = [];
        $descriptions = [];
        $startAssetId = null;
        $seenCursors = [];
        $complete = false;

        for ($page = 0; $page < self::MAX_PAGES; $page++) {
            $query = [
                'l' => 'english',
                'count' => self::PAGE_SIZE,
            ];

            if ($startAssetId !== null) {
                $query['start_assetid'] = $startAssetId;
            }

            $response = Http::timeout(30)
                ->retry(2, 500)
                ->get($baseUrl, $query);

            if (!$response->successful()) {
                throw new RuntimeException(
                    'Steam Community inventory request failed with HTTP '
                    .$response->status().'.'
                );
            }

            $data = $response->json();

            if (!is_array($data) || (int) ($data['success'] ?? 0) !== 1) {
                throw new RuntimeException(
                    'Steam did not return a valid Community inventory. '
                    .'Check that the inventory is public.'
                );
            }

            if (!isset($data['assets'], $data['descriptions'])
                || !is_array($data['assets'])
                || !is_array($data['descriptions'])) {
                throw new RuntimeException(
                    'Steam returned an incomplete inventory response.'
                );
            }

            $assets = array_merge($assets, $data['assets']);
            $descriptions = array_merge(
                $descriptions,
                $data['descriptions']
            );

            if (empty($data['more_items'])) {
                $complete = true;
                break;
            }

            $nextCursor = (string) ($data['last_assetid'] ?? '');

            if ($nextCursor === '' || isset($seenCursors[$nextCursor])) {
                throw new RuntimeException(
                    'Steam inventory pagination could not be completed safely.'
                );
            }

            $seenCursors[$nextCursor] = true;
            $startAssetId = $nextCursor;
        }

        if (!$complete) {
            throw new RuntimeException(
                'Steam inventory exceeded the maximum page limit. '
                .'No items were removed.'
            );
        }

        $descriptionMap = [];

        foreach ($descriptions as $description) {
            $key = (string) ($description['classid'] ?? '')
                .'_'.(string) ($description['instanceid'] ?? '0');

            $descriptionMap[$key] = $description;
        }

        $created = 0;
        $updated = 0;

        foreach ($assets as $asset) {
            $assetId = (string) ($asset['assetid'] ?? '');

            if ($assetId === '') {
                continue;
            }

            $classId = (string) ($asset['classid'] ?? '');
            $instanceId = (string) ($asset['instanceid'] ?? '0');

            $description = $descriptionMap[
                $classId.'_'.$instanceId
            ] ?? [];

            $values = [
                'class_id' => $classId ?: null,
                'instance_id' => $instanceId,
                'name' => $description['name'] ?? null,
                'market_hash_name' => $description['market_hash_name'] ?? null,
                'type' => $description['type'] ?? null,
                'icon_url' => $description['icon_url'] ?? null,
                'quantity' => max(1, (int) ($asset['amount'] ?? 1)),
                'is_tradable' => (bool) ($description['tradable'] ?? false),
                'is_marketable' => (bool) ($description['marketable'] ?? false),
                'is_commodity' => (bool) ($description['commodity'] ?? false),
                'descriptions' => $description['descriptions'] ?? [],
                'tags' => $description['tags'] ?? [],
            ];

            $item = SteamInventoryItem::updateOrCreate(
                [
                    'user_id' => $userId,
                    'app_id' => self::APP_ID,
                    'context_id' => self::CONTEXT_ID,
                    'asset_id' => $assetId,
                ],
                $values
            );

            if ($item->wasRecentlyCreated) {
                $created++;
            } else {
                $updated++;
            }
        }

        return [
            'created' => $created,
            'updated' => $updated,
            'total' => count($assets),
        ];
    }
}
