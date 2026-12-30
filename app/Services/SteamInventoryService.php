<?php
namespace App\Services;

use App\Models\Skin;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class SteamInventoryService
{
    private const PAGE_SIZE = 2000;
    private const MAX_PAGES = 100;

    public function sync(int $userId, string $steamId, string $game = 'cs2'): array
    {
if (!in_array($game, ['cs2', 'rust', 'tf2'], true)) {
    throw new \InvalidArgumentException('Unsupported Steam inventory game.');
}

$appId = match ($game) {
    'rust' => '252490',
    'tf2' => '440',
    default => '730',
};
        $baseUrl = "https://steamcommunity.com/inventory/{$steamId}/{$appId}/2";

        $assets = [];
$descriptions = [];
$assetProperties = [];
        $startAssetId = null;
        $seenCursors = [];
        $pages = 0;
        $complete = false;

        /*
         * Fetch the entire inventory before changing the database.
         * If pagination fails or reaches the safety limit, no partial
         * inventory update is performed.
         */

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
                    'Steam inventory request failed with HTTP '
                    . $response->status()
                );
            }

            $data = $response->json();

            if (
                !is_array($data)
                || !($data['success'] ?? false)
                || !isset($data['assets'])
                || !is_array($data['assets'])
                || !isset($data['descriptions'])
                || !is_array($data['descriptions'])
            ) {
                throw new RuntimeException(
                    'Steam returned an invalid inventory response.'
                );
            }

            $assets = array_merge($assets, $data['assets']);
$descriptions = array_merge($descriptions, $data['descriptions']);

$assetProperties = array_merge(
    $assetProperties,
    is_array($data['asset_properties'] ?? null)
        ? $data['asset_properties']
        : []
);

            $pages++;

            if (empty($data['more_items'])) {
                $complete = true;
                break;
            }

            $nextCursor = $data['last_assetid'] ?? null;

            if (!$nextCursor) {
                throw new RuntimeException(
                    'Steam reported more inventory items without providing a pagination cursor.'
                );
            }

            if (isset($seenCursors[$nextCursor])) {
                throw new RuntimeException(
                    'Steam returned a repeated pagination cursor. Sync stopped to prevent duplicate processing.'
                );
            }

            $seenCursors[$nextCursor] = true;
            $startAssetId = $nextCursor;
        }

        if (!$complete) {
            throw new RuntimeException(
                'Steam inventory exceeded the safety limit of '
                . self::MAX_PAGES
                . ' pages. No inventory changes were saved.'
            );
        }

        if (count($assets) === 0) {
            throw new RuntimeException(
                'Steam returned an empty inventory. Sync stopped for safety.'
            );
        }


        /*
         * Build a description lookup using class ID and instance ID.
         */
        $descriptionMap = [];

        foreach ($descriptions as $description) {
            if (!is_array($description)) {
                continue;
            }

            $classId = $description['classid'] ?? null;

            if (!$classId) {
                continue;
            }

            $instanceId = (string) ($description['instanceid'] ?? '0');

            $key = $classId . '_' . $instanceId;

            $descriptionMap[$key] = $description;
        }

        $assetPropertiesMap = [];

foreach ($assetProperties as $record) {
    if (!is_array($record)) {
        continue;
    }

    $assetId = (string) ($record['assetid'] ?? '');

    if ($assetId === '') {
        continue;
    }

    $assetPropertiesMap[$assetId] = $record['asset_properties'] ?? [];
}

$user = User::query()->findOrFail($userId);
$isInitialSync = $game === 'cs2'
    ? $user->steam_synced_at === null
    : !Skin::query()
        ->where('user_id', $userId)
        ->where('game', $game)
        ->whereNotNull('asset_id')
        ->exists();
$syncBatchId = (string) Str::uuid();
   $created = 0;
$updated = 0;
$skipped = 0;
$seenAssets = [];
$missingAssets = [];
$missingCount = 0;
$processedAssets = 0;

        DB::transaction(function () use (
            $assets,
            $descriptionMap,
             $assetPropertiesMap,
            $userId,
            $steamId,
$game,
            $user,
$isInitialSync,
$syncBatchId,
            &$created,
            &$updated,
                        &$skipped,
            &$seenAssets,
            &$missingAssets,
            &$missingCount,
            &$processedAssets
        ) {
            foreach ($assets as $asset) {
                if (!is_array($asset)) {
                    $skipped++;
                    continue;
                }

                $assetId = $asset['assetid'] ?? null;
                $classId = $asset['classid'] ?? null;
                $instanceId = (string) ($asset['instanceid'] ?? '0');

                if (!$assetId || !$classId) {
                    $skipped++;
                    continue;
                }

                $assetId = (string) $assetId;

               // Duplicate asset IDs make reconciliation unreliable.
if (isset($seenAssets[$assetId])) {
    $skipped++;
    continue;
}

                $seenAssets[$assetId] = true;

                $key = $classId . '_' . $instanceId;

                $description = $descriptionMap[$key] ?? null;

                if (!$description) {
                    $skipped++;
                    continue;
                }

                $marketHashName =
                    $description['market_hash_name'] ?? null;

                if (!$marketHashName) {
                    $skipped++;
                    continue;
                }

                /*
                 * Only match by the exact Steam asset ID.
                 *
                 * Never attach an imported item to a manual record
                 * simply because the market hash name is identical.
                 */
                $skin = Skin::query()
                    ->where('game', $game)
                    ->where('user_id', $userId)
                    ->where('asset_id', $assetId)
                    ->first();

                    $properties = $assetPropertiesMap[$assetId] ?? [];

                $values = $this->buildSkinValues(
                    $description,
                    $assetId,
                    $classId,
                    $instanceId,
                    $steamId,
                    $marketHashName,
                    $game,
                    $properties
                );

                if ($skin) {
                    /*
                     * Do not overwrite purchase information,
                     * acquisition dates, notes or ownership status.
                     */
                    $skin->update($values);
                    $updated++;
               } else {
    $newSkin = Skin::create(array_merge($values, [
        'user_id' => $userId,
        'purchase_currency' => 'DKK',
        'status' => 'owned',
    ]));

    if (!$isInitialSync) {
        $user->portfolioActivities()->create([
            'skin_id' => $newSkin->id,
            'game' => $newSkin->game ?? 'cs2',
            'market_hash_name' => $newSkin->market_hash_name,
            'skin_name' => $newSkin->skin_name,
            'image_url' => $newSkin->image_url,
            'type' => 'added',
            'quantity' => 1,
            'source' => 'steam_sync',
            'batch_id' => $syncBatchId,
            'unit_value_dkk' => (
                $newSkin->last_trusted_price !== null
                && $newSkin->price_status === 'verified'
            ) ? $newSkin->last_trusted_price : null,
            'occurred_at' => now(),
        ]);
    }

    $created++;
}

                $processedAssets++;
            }

            /*
             * Only compare inventories when every asset was processed.
             * If anything was skipped, missing-item results are unreliable.
             */
            if (
    $skipped === 0
    && $processedAssets === count($assets)
) {
                $existingAssetIds = Skin::query()
                    ->where('game', $game)
                    ->where('user_id', $userId)
                    ->where('status', 'owned')
                    ->whereNotNull('asset_id')
                    ->where('asset_id', '<>', '')
                    ->pluck('asset_id')
                    ->map(fn ($id) => (string) $id)
                    ->all();

                $missingAssets = array_values(array_diff(
                    $existingAssetIds,
                    array_keys($seenAssets)
                ));

                $missingCount = count($missingAssets);
            }
        });

                return [
            'created' => $created,
            'updated' => $updated,
            'total' => $created + $updated,
            'skipped' => $skipped,
            'pages' => $pages,
            'inventory_complete' => $complete,
            'missing_count' => $missingCount,
            'missing_asset_ids' => $missingAssets,
            'missing_check_reliable' => (
    $complete
    && $skipped === 0
    && $processedAssets === count($assets)
),
        ];
    }

    private function buildSkinValues(
    array $description,
    string $assetId,
    string $classId,
    string $instanceId,
    string $steamId,
    string $marketHashName,
    string $game,
    array $properties = []
): array {
        $tags = $description['tags'] ?? [];

        $exterior = $this->findTag($tags, 'Exterior');
        $rarity = $this->findTag($tags, 'Rarity');
        $category = $game === 'rust' ? $this->findTag($tags, 'steamcat') : $this->findTag($tags, 'Type');
        $quality = $this->findTag($tags, 'Quality');

        $itemName = $description['name'] ?? $marketHashName;

        $nameParts = $game === 'cs2'
            ? preg_split('/\s+\|\s+/', $itemName, 2)
            : [];

        $weaponName = $game === 'cs2' ? ($nameParts[0] ?? null) : ($game === 'rust' ? $this->findTag($tags, 'itemclass') : null);
        $skinName = $game === 'cs2' ? ($nameParts[1] ?? null) : $marketHashName;

        if ($game === 'cs2' && $skinName) {
            $skinName = preg_replace(
                '/\s+\([^)]*\)$/',
                '',
                $skinName
            );
        }

        $values = [
            'game' => $game,
            'asset_id' => $assetId,
            'class_id' => $classId,
            'instance_id' => $instanceId,
            'market_hash_name' => $marketHashName,
        ];

        // Read CS2 properties supplied directly by Steam.
if ($game === 'cs2') {
    $steamPropertiesById = [];

    foreach ($properties as $property) {
        if (!is_array($property)) {
            continue;
        }

        $propertyId = (int) ($property['propertyid'] ?? 0);
        $steamPropertiesById[$propertyId] = $property;
    }

    // Property 2 contains the actual float value.
    $floatValue = $steamPropertiesById[2]['float_value'] ?? null;

    if ($floatValue !== null && is_numeric($floatValue)) {
        $values['float_value'] = (string) $floatValue;
    }

    // Property 1 contains the paint seed.
    $paintSeed = $steamPropertiesById[1]['int_value'] ?? null;

    if ($paintSeed !== null && is_numeric($paintSeed)) {
        $values['paint_seed'] = (int) $paintSeed;
    }
}
            
        foreach (['tradable', 'marketable'] as $flag) {
            if (array_key_exists($flag, $description)
                && $description[$flag] !== null) {
                $values[$flag] = (bool) $description[$flag];
            }
        }
        if ($game === 'cs2') {
            $protectionText = null;

            foreach (($description['owner_descriptions'] ?? []) as $ownerDescription) {
                $text = $ownerDescription['value'] ?? null;

                if (is_string($text) && stripos($text, 'trade-protected') !== false) {
                    $protectionText = $text;
                    break;
                }
            }

            $values['trade_protected'] = $protectionText !== null;
            $values['trade_protection_text'] = $protectionText;
            $values['trade_protected_until'] = null;

            if ($protectionText) {
    if (preg_match('/\[date\](\d+)\[\/date\]/i', $protectionText, $matches)) {
        $values['trade_protected_until'] =
            \Illuminate\Support\Carbon::createFromTimestamp((int) $matches[1]);
    } elseif (preg_match('/until\s+(.+)$/i', $protectionText, $matches)) {
        try {
            $expiry = preg_replace(
                '/\s+/',
                ' ',
                trim(str_replace('@', '', $matches[1]))
            );

            $values['trade_protected_until'] =
                \Illuminate\Support\Carbon::createFromFormat(
                    '!j M, Y g:ia',
                    strtolower($expiry)
                );
        } catch (\Throwable $exception) {
            $values['trade_protected_until'] = null;
        }
    }
}
        }
        if ($weaponName) {
            $values['weapon_name'] = $weaponName;
        }

        if ($skinName) {
            $values['skin_name'] = $skinName;
        }

        if ($category) {
            $values['category'] = $category;
        }

        if ($exterior) {
            $values['exterior'] = $exterior;
        }

        if ($rarity) {
            $values['rarity'] = $rarity;
        }

        if ($game === 'cs2' && $quality) {
            $values['is_stattrak'] =
                stripos($quality, 'stattrak') !== false
                || strtolower($quality) === 'strange';

            $values['is_souvenir'] =
                stripos($quality, 'souvenir') !== false
                || strtolower($quality) === 'tournament';
        }

        if (!empty($description['icon_url'])) {
            $values['image_url'] =
                'https://community.cloudflare.steamstatic.com/economy/image/'
                . $description['icon_url'];
        }

        $inspectLink = $this->getInspectLink(
            $description,
            $assetId,
            $steamId
        );

if ($inspectLink) {
    if (
        $game === 'cs2'
        && str_contains($inspectLink, '%propid:6%')
    ) {
        $inspectPayload =
            $steamPropertiesById[6]['string_value'] ?? null;

        if (is_string($inspectPayload) && $inspectPayload !== '') {
            $inspectLink = str_replace(
                '%propid:6%',
                $inspectPayload,
                $inspectLink
            );
        } else {
            // Do not save an incomplete inspect link.
            $inspectLink = null;
        }
    }

    if ($inspectLink) {
        $values['inspect_link'] = $inspectLink;
    }
}

        $collections = $this->extractCollections($description);

        if (!empty($collections['stickers'])) {
            $values['stickers'] = $collections['stickers'];
        }

        if (!empty($collections['charms'])) {
            $values['charms'] = $collections['charms'];
        }

        return $values;
    }

    private function findTag(
        array $tags,
        string $category
    ): ?string {
        foreach ($tags as $tag) {
            if (
                strtolower($tag['category'] ?? '')
                === strtolower($category)
            ) {
                return $tag['localized_tag_name']
                    ?? $tag['localized_category_name']
                    ?? $tag['internal_name']
                    ?? null;
            }
        }

        return null;
    }

    private function getInspectLink(
        array $description,
        string $assetId,
        string $steamId
    ): ?string {
        foreach ($description['actions'] ?? [] as $action) {
            $link = $action['link'] ?? '';

            if (!$link) {
                continue;
            }

            return str_replace(
                ['%assetid%', '%owner_steamid%'],
                [$assetId, $steamId],
                $link
            );
        }

        return null;
    }

    private function extractCollections(
        array $description
    ): array {
        $stickers = [];
        $charms = [];

        foreach ($description['descriptions'] ?? [] as $line) {
            $value = trim(
                strip_tags($line['value'] ?? '')
            );

            if (!$value) {
                continue;
            }

            if (preg_match(
                '/^Sticker:\s*(.+)$/i',
                $value,
                $matches
            )) {
                $stickers[] = [
                    'name' => trim($matches[1]),
                ];
            }

            if (preg_match(
                '/^Charm:\s*(.+)$/i',
                $value,
                $matches
            )) {
                $charms[] = [
                    'name' => trim($matches[1]),
                ];
            }
        }

        return [
            'stickers' => $stickers,
            'charms' => $charms,
        ];
    }
}
