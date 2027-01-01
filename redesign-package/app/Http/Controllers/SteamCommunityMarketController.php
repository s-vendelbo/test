<?php

namespace App\Http\Controllers;

use App\Models\SteamCommunityMarketItem;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SteamCommunityMarketController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:191'],
            'type' => ['nullable', 'string', 'max:100'],
            'sort' => ['nullable', 'in:popular,price_low,price_high,name'],
        ]);

        $sort = $validated['sort'] ?? 'popular';

        $query = SteamCommunityMarketItem::query()
            ->where('app_id', '753')
            ->where('sell_listings', '>=', 5)
            ->where('last_synced_at', '>=', now()->subDay());

        if (!empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($builder) use ($search) {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('market_hash_name', 'like', "%{$search}%");
            });
        }

        if (!empty($validated['type'])) {
            $query->where('type', $validated['type']);
        }

        switch ($sort) {
            case 'price_low':
                $query->orderByRaw('lowest_price_dkk IS NULL')
                    ->orderBy('lowest_price_dkk');
                break;

            case 'price_high':
                $query->orderByDesc('lowest_price_dkk');
                break;

            case 'name':
                $query->orderBy('name');
                break;

            default:
                $query->orderByDesc('sell_listings');
                break;
        }

        $items = $query->paginate(48)->withQueryString();

        // Adapt Steam Community records to the shared market card format.
        $items->through(function ($item) {
            return [
                'id' => $item->id,
                'market_hash_name' => $item->market_hash_name,
                'image_url' => $item->icon_url
    ? (str_starts_with($item->icon_url, 'http')
        ? $item->icon_url
        : 'https://community.cloudflare.steamstatic.com/economy/image/' . $item->icon_url)
    : null,
                'current_price_dkk' => $item->lowest_price_dkk,
                'current_price' => $item->lowest_price_dkk,
                'current_price_currency' => 'DKK',
                'price_24h_ago' => null,
                'price_7d_ago' => null,
                'rarity' => $item->type ?: 'Steam Community',
                'weapon_name' => 'Steam Community',
                'quantity' => $item->sell_listings,
                'sell_listings' => $item->sell_listings,
                'volume' => $item->volume,
            ];
        });

        $types = SteamCommunityMarketItem::query()
            ->where('app_id', '753')
            ->whereNotNull('type')
            ->distinct()
            ->orderBy('type')
            ->pluck('type');

        $catalogueStats = [
            'total' => SteamCommunityMarketItem::where('app_id', '753')->count(),
            'priced' => SteamCommunityMarketItem::where('app_id', '753')
                ->whereNotNull('lowest_price_dkk')
                ->where('sell_listings', '>=', 5)
                ->where('last_synced_at', '>=', now()->subDay())
                ->count(),
            'history' => 0,
            'last_synced_at' => SteamCommunityMarketItem::where('app_id', '753')
                ->max('last_synced_at'),
        ];

        return Inertia::render('Market/Index', [
            'game' => 'steam',
            'skins' => $items,
            'filters' => [
                'search' => $validated['search'] ?? '',
                'type' => $validated['type'] ?? '',
                'sort' => $sort,
            ],
            'steamTypes' => $types,
            'catalogueStats' => $catalogueStats,
            'gainers' => [],
            'losers' => [],
            'opportunities' => [],
            'shortTermPredictions' => [],
            'longTermPredictions' => [],
            'predictionAccuracy' => [],
            'predictionHistory' => [],
            'watchlistIds' => [],
            'watchlistTargets' => [],
        ]);
    }
}