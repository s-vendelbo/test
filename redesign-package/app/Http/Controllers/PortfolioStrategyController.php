<?php

namespace App\Http\Controllers;

use App\Models\InvestmentReport;
use App\Models\PortfolioStrategyPlan;
use App\Services\PortfolioAccountingService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PortfolioStrategyController extends Controller
{
    public function index(Request $request, string $game, PortfolioAccountingService $accounting)
    {
        abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);

        $result = $accounting->calculatePortfolio($request->user(), $game);
        $holdings = $result['skins'];
        $accountingRows = $result['skin_accounting'];
        $fresh = [];
        $unpriced = 0;
        $stale = 0;
        $weaponValues = [];
        $rarityValues = [];
        $itemValues = [];

        foreach ($holdings as $skin) {
            $account = $accountingRows[$skin->id] ?? [];
            $isTrusted = $skin->price_status === 'verified'
                && $skin->last_trusted_price !== null;
            $isFresh = $isTrusted
                && $skin->price_updated_at !== null
                && $skin->price_updated_at->greaterThanOrEqualTo(now()->subDay());
            $value = $isFresh ? (float) $skin->last_trusted_price : null;

            if ($value === null) {
                if ($isTrusted) $stale++;
                else $unpriced++;
            } else {
                $weapon = $skin->weapon_name ?: 'Other';
                $rarity = $skin->rarity ?: 'Unknown';
                $weaponValues[$weapon] = ($weaponValues[$weapon] ?? 0) + $value;
                $rarityValues[$rarity] = ($rarityValues[$rarity] ?? 0) + $value;
                $itemValues[$skin->market_hash_name] = ($itemValues[$skin->market_hash_name] ?? 0) + $value;
            }

            $fresh[] = [
                'id' => $skin->id,
                'name' => $skin->market_hash_name,
                'image_url' => $skin->image_url,
                'weapon' => $skin->weapon_name ?: 'Other',
                'rarity' => $skin->rarity ?: 'Unknown',
                'value' => $value,
                'cost_basis' => $account['cost_basis'] ?? null,
                'profit' => $value !== null && isset($account['cost_basis'])
                    ? round($value - (float) $account['cost_basis'], 2)
                    : null,
                'price_updated_at' => $skin->price_updated_at,
                'price_status' => $skin->price_status,
            ];
        }

        $portfolioValue = array_sum(array_column($fresh, 'value'));
        $toAllocation = function (array $values) use ($portfolioValue) {
            arsort($values);
            $rows = [];
            foreach ($values as $name => $value) {
                $rows[] = [
                    'name' => $name,
                    'value' => round($value, 2),
                    'share' => $portfolioValue > 0 ? round($value / $portfolioValue * 100, 2) : 0,
                ];
            }
            return array_slice($rows, 0, 8);
        };

        $topItemShare = $portfolioValue > 0 && $itemValues
            ? round(max($itemValues) / $portfolioValue * 100, 2)
            : null;
        arsort($itemValues);
        $topFiveShare = $portfolioValue > 0
            ? round(array_sum(array_slice($itemValues, 0, 5, true)) / $portfolioValue * 100, 2)
            : null;

        $insights = [];
        if ($topItemShare !== null && $topItemShare >= 35) {
            $insights[] = [
                'level' => 'warning',
                'title' => 'Single-item concentration',
                'detail' => 'Your largest item represents ' . number_format($topItemShare, 1) . '% of priced portfolio value. A single price move can materially affect the total.',
            ];
        }
        if ($topFiveShare !== null && $topFiveShare >= 70) {
            $insights[] = [
                'level' => 'warning',
                'title' => 'Top-five concentration',
                'detail' => 'The five largest item positions represent ' . number_format($topFiveShare, 1) . '% of priced value.',
            ];
        }
        if ($unpriced > 0 || $stale > 0) {
            $insights[] = [
                'level' => 'caution',
                'title' => 'Valuation coverage needs attention',
                'detail' => $unpriced . ' holdings have no verified price and ' . $stale . ' have a verified but older-than-24-hour quote. Risk and allocation figures exclude these items.',
            ];
        }
        if (($result['metrics']['incomplete_cost_basis_items'] ?? 0) > 0) {
            $insights[] = [
                'level' => 'caution',
                'title' => 'Incomplete purchase records',
                'detail' => $result['metrics']['incomplete_cost_basis_items'] . ' items do not have a complete recorded purchase cost. Their return cannot be reliably calculated.',
            ];
        }
        if (!$insights) {
            $insights[] = [
                'level' => 'positive',
                'title' => 'No major concentration warning detected',
                'detail' => 'Based on currently verified, fresh prices and the available holdings metadata. This is a portfolio diagnostic, not a guarantee of low risk.',
            ];
        }

        $latestReport = InvestmentReport::query()
            ->where('game', $game)
            ->with('opportunities')
            ->orderByDesc('published_at')
            ->first();

        $ownedNames = $holdings->pluck('market_hash_name')->filter()->map(fn ($name) => mb_strtolower($name))->all();
        $research = $latestReport?->opportunities
            ->sortByDesc('opportunity_score')
            ->take(8)
            ->map(fn ($opportunity) => [
                'id' => $opportunity->id,
                'name' => $opportunity->item_name,
                'entry_price' => (float) $opportunity->entry_price,
                'currency' => $opportunity->currency,
                'expected_net_roi_30d' => $opportunity->expected_net_roi_30d === null ? null : (float) $opportunity->expected_net_roi_30d,
                'risk_score' => $opportunity->risk_score,
                'already_owned' => in_array(mb_strtolower($opportunity->item_name), $ownedNames, true),
            ])->values() ?? collect();

        $plans = PortfolioStrategyPlan::query()
            ->where('user_id', $request->user()->id)
            ->where('game', $game)
            ->latest()
            ->get()
            ->map(fn ($plan) => [
                'id' => $plan->id,
                'item_name' => $plan->item_name,
                'side' => $plan->side,
                'entry_price' => (float) $plan->entry_price,
                'target_price' => $plan->target_price === null ? null : (float) $plan->target_price,
                'stop_price' => $plan->stop_price === null ? null : (float) $plan->stop_price,
                'quantity' => $plan->quantity,
                'horizon_days' => $plan->horizon_days,
                'status' => $plan->status,
                'notes' => $plan->notes,
                'created_at' => $plan->created_at,
            ]);

        return Inertia::render('Portfolio/StrategyLab', [
            'game' => $game,
            'metrics' => $result['metrics'],
            'risk' => [
                'priced_value' => round($portfolioValue, 2),
                'priced_items' => count(array_filter($fresh, fn ($item) => $item['value'] !== null)),
                'total_items' => count($fresh),
                'unpriced_items' => $unpriced,
                'stale_items' => $stale,
                'top_item_share' => $topItemShare,
                'top_five_share' => $topFiveShare,
                'weapons' => $toAllocation($weaponValues),
                'rarities' => $toAllocation($rarityValues),
            ],
            'holdings' => $fresh,
            'insights' => $insights,
            'research' => $research,
            'plans' => $plans,
        ]);
    }

    public function store(Request $request, string $game)
    {
        abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);
        $data = $request->validate([
            'item_name' => ['required', 'string', 'max:191'],
            'side' => ['required', 'in:buy,sell'],
            'entry_price' => ['required', 'numeric', 'gt:0', 'max:999999999'],
            'target_price' => ['nullable', 'numeric', 'gt:0', 'max:999999999'],
            'stop_price' => ['nullable', 'numeric', 'gt:0', 'max:999999999'],
            'quantity' => ['required', 'integer', 'min:1', 'max:100000'],
            'horizon_days' => ['required', 'integer', 'in:7,30,90,180'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        PortfolioStrategyPlan::create($data + [
            'user_id' => $request->user()->id,
            'game' => $game,
            'status' => 'planned',
        ]);
        return back()->with('success', 'Strategy plan saved.');
    }

    public function update(Request $request, string $game, PortfolioStrategyPlan $plan)
    {
        abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);
        abort_unless($plan->user_id === $request->user()->id && $plan->game === $game, 404);
        $data = $request->validate([
            'status' => ['required', 'in:planned,entered,closed,cancelled'],
        ]);
        $plan->update($data);
        return back()->with('success', 'Strategy plan updated.');
    }

    public function destroy(Request $request, string $game, PortfolioStrategyPlan $plan)
    {
        abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);
        abort_unless($plan->user_id === $request->user()->id && $plan->game === $game, 404);
        $plan->delete();
        return back()->with('success', 'Strategy plan deleted.');
    }
}
