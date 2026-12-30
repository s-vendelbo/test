<?php

namespace App\Http\Controllers;

use App\Services\SteamInventoryService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Laravel\Socialite\Facades\Socialite;
use App\Services\SteamCommunityInventoryService;
use Throwable;

class SteamController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $communityItems = $user->steamInventoryItems()
            ->where('app_id', '753')
            ->where('context_id', '6')
            ->orderBy('name')
            ->get();

        $pricedCommunityItems = $communityItems->filter(
            fn ($item) => $item->market_price_dkk !== null
        );

        $communityCollectionValueDkk = $communityItems->sum(
            fn ($item) => (float) ($item->market_price_dkk ?? 0)
                * (int) $item->quantity
        );

        return inertia('Steam', [
            'communityItems' => $communityItems,
            'communityCollectionValueDkk' => round($communityCollectionValueDkk, 2),
            'communityPricedItemsCount' => $pricedCommunityItems->count(),

            'steamAccount' => [
                'connected' => (bool) $user->steam_id,
                'steam_id' => $user->steam_id,
                'name' => $user->steam_name,
                'avatar' => $user->steam_avatar,
                'profile_url' => $user->steam_profile_url,
                'synced_at' => $user->steam_synced_at?->toDateTimeString(),
            ],

            'flash' => [
                'success' => session('success'),
                'error' => session('error'),
            ],
        ]);
    }
    public function redirect()
    {
        return Socialite::driver('steam')->redirect();
    }

    public function callback(Request $request)
    {
        try {
            $steamUser = Socialite::driver('steam')->user();

            $steamId = (string) $steamUser->getId();

            if (!preg_match('/^7656119\d{10}$/', $steamId)) {
                return redirect()
                    ->route('steam.index')
                    ->with('error', 'Steam returned an invalid account ID.');
            }

            $alreadyConnected = \App\Models\User::where('steam_id', $steamId)
                ->where('id', '!=', $request->user()->id)
                ->exists();

            if ($alreadyConnected) {
                return redirect()
                    ->route('steam.index')
                    ->with('error', 'That Steam account is already connected to another SkinVault account.');
            }

            $request->user()->forceFill([
                'steam_id' => $steamId,
                'steam_name' => $steamUser->getNickname()
                    ?: $steamUser->getName(),
                'steam_avatar' => $steamUser->getAvatar(),
                'steam_profile_url' => 'https://steamcommunity.com/profiles/'.$steamId,
            ])->save();

            return redirect()
                ->route('steam.index')
                ->with('success', 'Steam account connected successfully.');

        } catch (Throwable $exception) {
            Log::warning('Steam connection failed', [
                'user_id' => $request->user()->id,
                'message' => $exception->getMessage(),
            ]);

            return redirect()
                ->route('steam.index')
                ->with('error', 'Steam connection failed. Please try again.');
        }
    }

    public function sync(
        Request $request,
        SteamInventoryService $inventory
    ) {
        $user = $request->user();

        try {
            if (!$user->steam_id) {
                return redirect()
                    ->route('steam.index')
                    ->with('error', 'Please connect your Steam account first.');
            }

            $game = $request->validate([
                'game' => ['sometimes', 'in:cs2,rust,tf2'],
            ])['game'] ?? 'cs2';

            $result = $inventory->sync(
                $user->id,
                $user->steam_id,
                $game
            );

            if ($game === 'cs2') {
                $user->forceFill([
                    'steam_synced_at' => now(),
                ])->save();
            }

            $message = "Inventory synced! Created: {$result['created']}, Updated: {$result['updated']}, Total: {$result['total']}.";

            if ($result['missing_check_reliable'] ?? false) {
                $message .= " Existing owned items not found in Steam: {$result['missing_count']}. No items were deleted or marked sold.";
            } else {
                $message .= " Missing-item comparison could not be verified reliably. No items were deleted or marked sold.";
            }

            return redirect()
                ->route('steam.index')
                ->with('success', $message);

        } catch (Throwable $exception) {
            Log::warning('Steam inventory sync failed', [
                'user_id' => $user->id,
                'message' => $exception->getMessage(),
            ]);

            return redirect()
                ->route('steam.index')
                ->with('error', 'Steam inventory sync failed: '.$exception->getMessage());
        }
    }
    
public function importProtectedInventory(Request $request)
{
    $user = $request->user();

    if (!$user->steam_id) {
        return response()->json([
            'message' => 'No Steam account is connected.',
        ], 403);
    }

    $validated = $request->validate([
        'steam_id' => ['required', 'string'],
        'items' => ['required', 'array', 'min:1', 'max:100'],
        'items.*.asset_id' => ['required', 'string', 'max:64'],
        'items.*.class_id' => ['required', 'string', 'max:64'],
        'items.*.instance_id' => ['nullable', 'string', 'max:64'],
        'items.*.market_hash_name' => ['required', 'string', 'max:255'],
        'items.*.name' => ['nullable', 'string', 'max:255'],
        'items.*.owner_descriptions' => ['required', 'array'],
        'items.*.float_value' => ['nullable', 'numeric'],
        'items.*.paint_seed' => ['nullable', 'integer'],
        'items.*.pattern_index' => ['nullable', 'integer'],
        'items.*.tradable' => ['required', 'boolean'],
        'items.*.marketable' => ['required', 'boolean'],
        'items.*.image_url' => ['nullable', 'string', 'max:1000'],
        'items.*.inspect_link' => ['nullable', 'string', 'max:2000'],
    ]);

    if ($validated['steam_id'] !== $user->steam_id) {
        return response()->json([
            'message' => 'Steam account does not match.',
        ], 403);
    }

    $created = 0;
    $updated = 0;

    \Illuminate\Support\Facades\DB::transaction(function () use (
        $validated,
        $user,
        &$created,
        &$updated
    ) {
        foreach ($validated['items'] as $item) {
            $protectionText = null;

            foreach ($item['owner_descriptions'] as $description) {
                $text = is_array($description)
                    ? ($description['value'] ?? '')
                    : $description;

                if (
                    is_string($text)
                    && stripos($text, 'trade-protected') !== false
                ) {
                    $protectionText = $text;
                    break;
                }
            }

            if (!$protectionText) {
                continue;
            }

            $name = $item['name'] ?? $item['market_hash_name'];
            $parts = preg_split('/\s+\|\s+/', $name, 2);

            $skinName = $parts[1] ?? null;

            if ($skinName) {
                $skinName = preg_replace('/\s+\([^)]*\)$/', '', $skinName);
            }

            $protectedUntil = null;

            if (preg_match('/\[date\](\d+)\[\/date\]/i', $protectionText, $matches)) {
                $protectedUntil = \Illuminate\Support\Carbon::createFromTimestamp(
                    (int) $matches[1]
                );
            } elseif (preg_match('/until\s+(.+)$/i', $protectionText, $matches)) {
                try {
                    $expiry = preg_replace(
                        '/\s+/',
                        ' ',
                        trim(str_replace('@', '', $matches[1]))
                    );

                    $protectedUntil = \Illuminate\Support\Carbon::createFromFormat(
                        '!j M, Y g:ia',
                        strtolower($expiry)
                    );
                } catch (\Throwable $exception) {
                    $protectedUntil = null;
                }
            }

            $values = [
                'game' => 'cs2',
                'class_id' => $item['class_id'],
                'instance_id' => $item['instance_id'] ?? '0',
                'market_hash_name' => $item['market_hash_name'],
                'weapon_name' => $parts[0] ?? null,
                'skin_name' => $skinName,
                'float_value' => $item['float_value'] ?? null,
                'paint_seed' => $item['paint_seed'] ?? null,
                'pattern_index' => $item['pattern_index'] ?? null,
                'tradable' => false,
                'marketable' => false,
                'trade_protected' => true,
                'trade_protected_until' => $protectedUntil,
                'trade_protection_text' => $protectionText,
                'image_url' => $item['image_url'] ?? null,
                'inspect_link' => $item['inspect_link'] ?? null,
            ];

            $skin = \App\Models\Skin::where('user_id', $user->id)
                ->where('game', 'cs2')
                ->where('asset_id', $item['asset_id'])
                ->first();

            if ($skin) {
                $skin->update($values);
                $updated++;
            } else {
                \App\Models\Skin::create(array_merge($values, [
                    'user_id' => $user->id,
                    'asset_id' => $item['asset_id'],
                    'purchase_currency' => 'DKK',
                    'status' => 'owned',
                ]));

                $created++;
            }
        }
    });

    return response()->json([
        'created' => $created,
        'updated' => $updated,
        'message' => 'Protected CS2 inventory imported.',
    ]);
}

public function syncCommunity(
    Request $request,
    SteamCommunityInventoryService $inventory
) {
    $user = $request->user();

    try {
        if (!$user->steam_id) {
            return redirect()
                ->route('steam.index')
                ->with('error', 'Please connect your Steam account first.');
        }

        $result = $inventory->sync($user->id, $user->steam_id);

        return redirect()
            ->route('steam.index')
            ->with(
                'success',
                "Steam Community inventory synced! Created: {$result['created']}, Updated: {$result['updated']}, Total: {$result['total']}."
            );

    } catch (Throwable $exception) {
        Log::warning('Steam Community inventory sync failed', [
            'user_id' => $user->id,
            'message' => $exception->getMessage(),
        ]);

        return redirect()
            ->route('steam.index')
            ->with(
                'error',
                'Steam Community inventory sync failed: '.$exception->getMessage()
            );
    }
}
    public function syncCommunityPrices(
        Request $request,
        \App\Services\SteamCommunityMarketService $market
    ) {
        $user = $request->user();

        if (!$user->steam_id) {
            return redirect()
                ->route('steam.index')
                ->with('error', 'Please connect your Steam account first.');
        }

        try {
            $result = $market->updatePrices($user->id);

            $message = "Community prices checked: {$result['checked']}, updated: {$result['updated']}, skipped: {$result['skipped']}.";

            if ($result['rate_limited'] ?? false) {
                $message .= ' Steam temporarily limited requests. Wait before updating prices again.';
            } else {
                $message .= ' You can update prices again later to continue refreshing the collection.';
            }

            return redirect()
                ->route('steam.index')
                ->with('success', $message);

        } catch (Throwable $exception) {
            Log::warning('Steam Community price update failed', [
                'user_id' => $user->id,
                'message' => $exception->getMessage(),
            ]);

            return redirect()
                ->route('steam.index')
                ->with('error', 'Steam Community price update failed: '.$exception->getMessage());
        }
    }
    public function disconnect(Request $request)
    {
        $user = $request->user();

        // Steam-only accounts must keep Steam connected to remain accessible.
        if (!$user->email && !$user->password) {
            return redirect()
                ->route('steam.index')
                ->with('error', 'Steam cannot be disconnected because it is your only login method.');
        }

        $user->forceFill([
            'steam_id' => null,
            'steam_name' => null,
            'steam_avatar' => null,
            'steam_profile_url' => null,
            'steam_synced_at' => null,
        ])->save();

        return redirect()
            ->route('steam.index')
            ->with('success', 'Steam account disconnected. Existing portfolio items were preserved.');
    }
}
