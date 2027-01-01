<?php

namespace App\Http\Controllers;

use App\Models\InvestmentReport;
use Illuminate\Http\Request;
use Inertia\Inertia;

class InvestmentIntelligenceController extends Controller
{
    public function index(Request $request, string $game)
    {
        abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);

        $reportsTotal = InvestmentReport::query()->where('game', $game)->count();
        $reports = InvestmentReport::query()
            ->where('game', $game)
            ->withCount('opportunities')
            ->orderByDesc('published_at')
            ->limit(20)
            ->get();

        $selected = $reports->firstWhere('id', (int) $request->query('report'))
            ?? $reports->first();

        $opportunities = $selected
            ? $selected->opportunities()->orderByDesc('opportunity_score')->get()
            : collect();

        $evaluated = $opportunities->flatMap(function ($opportunity) {
            $tracking = $opportunity->tracking_snapshot ?? [];
            return collect(['7', '30', '90'])->map(fn ($horizon) => $tracking[$horizon] ?? []);
        })->filter(fn ($row) => ($row['status'] ?? null) === 'evaluated');

        $summary = [
            'reports_available' => $reportsTotal,
            'opportunities' => $opportunities->count(),
            'evaluated_horizons' => $evaluated->count(),
            'average_actual_net_roi' => $evaluated->isNotEmpty()
                ? round($evaluated->avg('actual_net_roi_percent'), 2)
                : null,
            'average_forecast_error' => $evaluated->isNotEmpty()
                ? round($evaluated->avg('absolute_forecast_error_percent'), 2)
                : null,
            'directional_accuracy_percent' => $evaluated->isNotEmpty()
                ? round($evaluated->whereNotNull('direction_correct')->avg(fn ($row) => $row['direction_correct'] ? 100 : 0), 2)
                : null,
        ];

        return Inertia::render('Investment/Index', [
            'game' => $game,
            'reports' => $reports->map(fn ($report) => [
                'id' => $report->id,
                'week_key' => $report->week_key,
                'published_at' => $report->published_at,
                'opportunities_count' => $report->opportunities_count,
                'items_scanned' => $report->items_scanned,
                'eligible_items' => $report->eligible_items,
                'model_version' => $report->model_version,
            ])->values(),
            'selectedReport' => $selected ? [
                'id' => $selected->id,
                'week_key' => $selected->week_key,
                'published_at' => $selected->published_at,
                'items_scanned' => $selected->items_scanned,
                'eligible_items' => $selected->eligible_items,
                'opportunities_count' => $selected->opportunities_count,
                'summary' => $selected->summary,
                'model_version' => $selected->model_version,
            ] : null,
            'opportunities' => $opportunities->map(fn ($opportunity) => [
                'id' => $opportunity->id,
                'market_item_id' => $opportunity->market_item_id,
                'name' => $opportunity->item_name,
                'image_url' => $opportunity->image_url,
                'currency' => $opportunity->currency,
                'entry_price' => (float) $opportunity->entry_price,
                'expected_price_7d' => $opportunity->expected_price_7d === null ? null : (float) $opportunity->expected_price_7d,
                'expected_price_30d' => $opportunity->expected_price_30d === null ? null : (float) $opportunity->expected_price_30d,
                'expected_price_90d' => $opportunity->expected_price_90d === null ? null : (float) $opportunity->expected_price_90d,
                'expected_net_roi_7d' => $opportunity->expected_net_roi_7d === null ? null : (float) $opportunity->expected_net_roi_7d,
                'expected_net_roi_30d' => $opportunity->expected_net_roi_30d === null ? null : (float) $opportunity->expected_net_roi_30d,
                'expected_net_roi_90d' => $opportunity->expected_net_roi_90d === null ? null : (float) $opportunity->expected_net_roi_90d,
                'confidence_score' => $opportunity->confidence_score,
                'risk_score' => $opportunity->risk_score,
                'opportunity_score' => (float) $opportunity->opportunity_score,
                'forecast' => $opportunity->forecast_snapshot,
                'tracking' => $opportunity->tracking_snapshot ?? [],
            ])->values(),
            'summary' => $summary,
        ]);
    }
}
