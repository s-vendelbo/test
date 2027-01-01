<?php

namespace App\Http\Controllers;

use App\Models\MarketItem;
use App\Models\WatchlistItem;
use App\Services\CurrencyConverter;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Throwable;

class WatchlistController extends Controller
{
    public function index(
        Request $request,
        CurrencyConverter $converter
    ) {
        $userId = $request->user()->id;

        $requestedGame = $request->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true)
            ? $requestedGame
            : 'cs2';

        $watchlistForTotal = WatchlistItem::query()
            ->with('marketItem:id,min_price,currency,quantity,last_updated')
            ->where('user_id', $userId)
            ->whereHas('marketItem', fn ($query) => $query->where('game', $game))
            ->get();

        $totalWatchlistValue = 0;
        $unconvertedWatchlistItems = 0;
        $rates = [];

        foreach ($watchlistForTotal as $watchlistItem) {
            $marketItem = $watchlistItem->marketItem;

            if (!$marketItem || $marketItem->min_price === null || (int) ($marketItem->quantity ?? 0) < 5 || !$marketItem->last_updated || $marketItem->last_updated->lessThan(now()->subDay())) {
                $unconvertedWatchlistItems++;
                continue;
            }

            $currency = strtoupper($marketItem->currency ?: 'DKK');

            try {
                if (!array_key_exists($currency, $rates)) {
                    $conversion = $converter->rateToDkk($currency);
                    $rates[$currency] = (float) $conversion['rate'];
                }

                $totalWatchlistValue +=
                    (float) $marketItem->min_price * $rates[$currency];

            } catch (Throwable $exception) {
                $unconvertedWatchlistItems++;

                Log::warning(
                    'Watchlist market value could not be converted to DKK.',
                    [
                        'watchlist_item_id' => $watchlistItem->id,
                        'market_item_id' => $marketItem->id,
                        'currency' => $currency,
                        'error' => $exception->getMessage(),
                    ]
                );
            }
        }

        $items = WatchlistItem::query()
            ->with('marketItem')
            ->where('user_id', $userId)
            ->whereHas('marketItem', fn ($query) => $query->where('game', $game))
            ->latest()
            ->paginate(30);

        // Attach the converted DKK price to each displayed market item.
        foreach ($items as $watchlistItem) {
            $marketItem = $watchlistItem->marketItem;

            if (!$marketItem || $marketItem->min_price === null || (int) ($marketItem->quantity ?? 0) < 5) {
                $marketItem?->setAttribute('min_price', null);
                $marketItem?->setAttribute('current_price_dkk', null);
                continue;
            }

            $currency = strtoupper($marketItem->currency ?: 'DKK');

            try {
                if (!array_key_exists($currency, $rates)) {
                    $conversion = $converter->rateToDkk($currency);
                    $rates[$currency] = (float) $conversion['rate'];
                }

                $marketItem->setAttribute(
                    'current_price_dkk',
                    round(
                        (float) $marketItem->min_price * $rates[$currency],
                        2
                    )
                );
            } catch (Throwable $exception) {
                $marketItem->setAttribute('current_price_dkk', null);

                Log::warning(
                    'Watchlist item price could not be converted to DKK.',
                    [
                        'watchlist_item_id' => $watchlistItem->id,
                        'market_item_id' => $marketItem->id,
                        'currency' => $currency,
                        'error' => $exception->getMessage(),
                    ]
                );
            }
        }

        return Inertia::render('Watchlist/Index', [
            'watchlist' => $items,
            'game' => $game,
            'totalWatchlistValue' => round($totalWatchlistValue, 2),
            'unconvertedWatchlistItems' => $unconvertedWatchlistItems,
            'watchlistValueComplete' => $unconvertedWatchlistItems === 0,
        ]);
    }

    public function store(
        Request $request,
        MarketItem $marketItem
    ): RedirectResponse {
        $requestedGame = $request->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true)
            ? $requestedGame
            : 'cs2';
        abort_unless($marketItem->game === $game, 404);

        WatchlistItem::firstOrCreate([
            'user_id' => $request->user()->id,
            'market_item_id' => $marketItem->id,
        ]);

        return back()->with('success', 'Skin added to your watchlist.');
    }

    public function update(
        Request $request,
        MarketItem $marketItem
    ): RedirectResponse {
        $requestedGame = $request->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true)
            ? $requestedGame
            : 'cs2';
        abort_unless($marketItem->game === $game, 404);

        $validated = $request->validate([
            'target_price' => [
                'nullable',
                'numeric',
                'min:0.01',
                'max:999999999999.99',
            ],
        ]);

        $watchlistItem = WatchlistItem::query()
            ->where('user_id', $request->user()->id)
            ->where('market_item_id', $marketItem->id)
            ->firstOrFail();

        $watchlistItem->update([
            'target_price' => $validated['target_price'] ?? null,
        ]);

        return back()->with('success', 'Target price updated.');
    }

    public function destroy(
        Request $request,
        MarketItem $marketItem
    ): RedirectResponse {
        $requestedGame = $request->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true)
            ? $requestedGame
            : 'cs2';
        abort_unless($marketItem->game === $game, 404);

        WatchlistItem::query()
            ->where('user_id', $request->user()->id)
            ->where('market_item_id', $marketItem->id)
            ->delete();

        return back()->with('success', 'Skin removed from your watchlist.');
    }
}
