<?php

namespace App\Http\Controllers;

use App\Models\InvestmentReport;
use App\Models\InvestmentReportOpportunity;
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

        // Accuracy metrics cover every archived report for this game, not just the selected week.
        $accuracy = collect([7, 30, 90])->mapWithKeys(fn ($days) => [(string) $days => [
            'evaluated' => 0,
            'unavailable' => 0,
            'error_sum' => 0.0,
            'error_count' => 0,
            'direction_correct' => 0,
            'direction_count' => 0,
            'net_roi_sum' => 0.0,
            'net_roi_count' => 0,
            'positive_return_count' => 0,
            'target_hit_count' => 0,
            'target_count' => 0,
            'model_beats_baseline_count' => 0,
            'baseline_count' => 0,
        ]])->all();

        InvestmentReportOpportunity::query()
            ->whereHas('report', fn ($query) => $query->where('game', $game))
            ->select(['id', 'tracking_snapshot'])
            ->orderBy('id')
            ->chunkById(500, function ($rows) use (&$accuracy) {
                foreach ($rows as $row) {
                    $tracking = $row->tracking_snapshot ?? [];
                    foreach (['7', '30', '90'] as $horizon) {
                        $result = $tracking[$horizon] ?? [];
                        $status = $result['status'] ?? 'tracking';
                        if ($status === 'unavailable') {
                            $accuracy[$horizon]['unavailable']++;
                            continue;
                        }
                        if ($status !== 'evaluated') continue;

                        $accuracy[$horizon]['evaluated']++;
                        if (is_numeric($result['absolute_forecast_error_percent'] ?? null)) {
                            $accuracy[$horizon]['error_sum'] += (float) $result['absolute_forecast_error_percent'];
                            $accuracy[$horizon]['error_count']++;
                        }
                        if (array_key_exists('direction_correct', $result) && $result['direction_correct'] !== null) {
                            if ($result['direction_correct']) $accuracy[$horizon]['direction_correct']++;
                            $accuracy[$horizon]['direction_count']++;
                        }
                        if (is_numeric($result['actual_net_roi_percent'] ?? null)) {
                            $roi = (float) $result['actual_net_roi_percent'];
                            $accuracy[$horizon]['net_roi_sum'] += $roi;
                            $accuracy[$horizon]['net_roi_count']++;
                            if ($roi > 0) $accuracy[$horizon]['positive_return_count']++;
                        }
                        if (array_key_exists('target_hit', $result) && $result['target_hit'] !== null) {
                            $accuracy[$horizon]['target_count']++;
                            if ($result['target_hit']) $accuracy[$horizon]['target_hit_count']++;
                        }
                        if (array_key_exists('model_beats_entry_price_baseline', $result) && $result['model_beats_entry_price_baseline'] !== null) {
                            $accuracy[$horizon]['baseline_count']++;
                            if ($result['model_beats_entry_price_baseline']) $accuracy[$horizon]['model_beats_baseline_count']++;
                        }
                    }
                }
            });

        $accuracy = collect($accuracy)->map(function ($stats) {
            return [
                'evaluated' => $stats['evaluated'],
                'unavailable' => $stats['unavailable'],
                'average_absolute_error' => $stats['error_count'] ? round($stats['error_sum'] / $stats['error_count'], 2) : null,
                'directional_accuracy_percent' => $stats['direction_count'] ? round(($stats['direction_correct'] / $stats['direction_count']) * 100, 2) : null,
                'average_actual_net_roi' => $stats['net_roi_count'] ? round($stats['net_roi_sum'] / $stats['net_roi_count'], 2) : null,
                'positive_net_return_percent' => $stats['net_roi_count'] ? round(($stats['positive_return_count'] / $stats['net_roi_count']) * 100, 2) : null,
                'target_hit_percent' => $stats['target_count'] ? round(($stats['target_hit_count'] / $stats['target_count']) * 100, 2) : null,
                'target_evaluated' => $stats['target_count'],
                'model_beats_baseline_percent' => $stats['baseline_count'] ? round(($stats['model_beats_baseline_count'] / $stats['baseline_count']) * 100, 2) : null,
                'baseline_evaluated' => $stats['baseline_count'],
            ];
        })->all();

        $allEvaluated = collect($accuracy)->sum('evaluated');
        $errorValues = collect($accuracy)->filter(fn ($row) => $row['average_absolute_error'] !== null);
        $roiValues = collect($accuracy)->filter(fn ($row) => $row['average_actual_net_roi'] !== null);
        $directionValues = collect($accuracy)->filter(fn ($row) => $row['directional_accuracy_percent'] !== null);
        $summary = [
            'reports_available' => $reportsTotal,
            'opportunities' => $opportunities->count(),
            'evaluated_horizons' => $allEvaluated,
            'average_forecast_error' => $errorValues->isNotEmpty()
                ? round($errorValues->avg('average_absolute_error'), 2)
                : null,
            'directional_accuracy_percent' => $directionValues->isNotEmpty()
                ? round($directionValues->avg('directional_accuracy_percent'), 2)
                : null,
            'average_actual_net_roi' => $roiValues->isNotEmpty()
                ? round($roiValues->avg('average_actual_net_roi'), 2)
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
            'accuracy' => $accuracy,
        ]);
    }
}
