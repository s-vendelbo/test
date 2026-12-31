<?php

namespace App\Http\Controllers;

use App\Models\MarketItem;
use App\Models\MarketPriceHistory;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class AdvancedController extends Controller
{
    public function index(Request $request, string $game)
    {
        abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);

        $period = in_array($request->query('period'), ['1d', '7d', '30d', '90d', '1y'], true)
            ? $request->query('period')
            : '30d';

        $items = MarketItem::query()
            ->where('game', $game)
            ->where('source', 'Skinport')
            ->whereNotNull('min_price')
            ->where('min_price', '>', 0)
            ->whereHas('priceHistory', function ($query) {
                $query->where('provider', 'Skinport')->where('price', '>', 0);
            })
            ->orderByDesc('quantity')
            ->orderByDesc('last_updated')
            ->limit(100)
            ->get([
                'id',
                'market_hash_name',
                'image_url',
                'min_price',
                'currency',
                'quantity',
                'last_updated',
            ]);

        $selected = $items->firstWhere('id', (int) $request->query('item')) ?? $items->first();

        if (!$selected) {
            return Inertia::render('Advanced/Index', [
                'game' => $game,
                'items' => [],
                'selectedItem' => null,
                'period' => $period,
                'candles' => [],
                'dataQuality' => ['observations' => 0, 'first_observation' => null, 'last_observation' => null],
            ]);
        }

        $days = ['1d' => 1, '7d' => 7, '30d' => 30, '90d' => 90, '1y' => 365][$period];
        $from = now()->subDays($days);
        $historyQuery = MarketPriceHistory::query()
            ->where('market_item_id', $selected->id)
            ->where('provider', 'Skinport')
            ->where('currency', $selected->currency)
            ->where('price', '>', 0)
            ->where('recorded_at', '>=', $from)
            ->whereNotExists(function ($flags) {
                $flags->selectRaw('1')
                    ->from('market_price_flags as flags')
                    ->whereColumn('flags.market_item_id', 'market_price_histories.market_item_id')
                    ->whereColumn('flags.currency', 'market_price_histories.currency')
                    ->where('flags.provider', 'Skinport')
                    ->where('flags.status', 'suspicious')
                    ->whereNull('flags.reviewed_at')
                    ->whereRaw('ABS(market_price_histories.price - flags.observed_price) <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)');
            });

        $observations = $historyQuery
            ->orderBy('recorded_at')
            ->get(['price', 'quantity', 'recorded_at']);

        $bucket = match ($period) {
            '1d' => 'hour',
            '7d' => 'six_hours',
            '1y' => 'week',
            default => 'day',
        };

        $grouped = $observations->groupBy(function ($row) use ($bucket) {
            $date = Carbon::parse($row->recorded_at);
            return match ($bucket) {
                'hour' => $date->copy()->startOfHour()->toDateTimeString(),
                'six_hours' => $date->copy()->setTime((int) (floor($date->hour / 6) * 6), 0)->toDateTimeString(),
                'week' => $date->copy()->startOfWeek()->toDateTimeString(),
                default => $date->copy()->startOfDay()->toDateTimeString(),
            };
        });

        $candles = $grouped->map(function ($rows, $date) {
            $prices = $rows->pluck('price')->map(fn ($price) => (float) $price);
            return [
                'date' => $date,
                'timestamp' => Carbon::parse($date)->timestamp,
                'open' => $prices->first(),
                'high' => $prices->max(),
                'low' => $prices->min(),
                'close' => $prices->last(),
                'observations' => $rows->count(),
                'listed_supply' => $rows->pluck('quantity')->filter(fn ($quantity) => $quantity !== null)->avg(),
            ];
        })->values();

        $closes = [];
        foreach ($candles as $index => $candle) {
            $closes[] = (float) $candle['close'];
            $candles[$index]['sma_7'] = count($closes) >= 7 ? array_sum(array_slice($closes, -7)) / 7 : null;
            $candles[$index]['sma_20'] = count($closes) >= 20 ? array_sum(array_slice($closes, -20)) / 20 : null;
            $candles[$index]['rsi_14'] = null;

            if (count($closes) >= 15) {
                $changes = [];
                for ($i = count($closes) - 14; $i < count($closes); $i++) {
                    $changes[] = $closes[$i] - $closes[$i - 1];
                }
                $gains = array_sum(array_map(fn ($change) => max(0, $change), $changes)) / 14;
                $losses = array_sum(array_map(fn ($change) => max(0, -$change), $changes)) / 14;
                $candles[$index]['rsi_14'] = $losses == 0 ? 100 : 100 - (100 / (1 + ($gains / $losses)));
            }
        }

        return Inertia::render('Advanced/Index', [
            'game' => $game,
            'items' => $items->map(fn ($item) => [
                'id' => $item->id,
                'name' => $item->market_hash_name,
                'price' => (float) $item->min_price,
                'currency' => $item->currency,
            ])->values(),
            'selectedItem' => [
                'id' => $selected->id,
                'name' => $selected->market_hash_name,
                'image_url' => $selected->image_url,
                'price' => (float) $selected->min_price,
                'currency' => $selected->currency,
                'quantity' => $selected->quantity,
                'last_updated' => $selected->last_updated,
                'source' => $selected->source,
            ],
            'period' => $period,
            'candles' => $candles,
            'dataQuality' => [
                'observations' => $observations->count(),
                'first_observation' => $observations->first()?->recorded_at,
                'last_observation' => $observations->last()?->recorded_at,
            ],
        ]);
    }
}
