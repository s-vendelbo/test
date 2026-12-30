<?php

namespace App\Services;

class MarketOpportunityScoringService
{
    public function score(object $item): object
    {
        $recent = (float) ($item->recent_average ?? 0);
        $previous = (float) ($item->previous_average ?? 0);

        $snapshots = (int) ($item->snapshots_7d ?? 0);
        $recentSnapshots = (int) ($item->recent_snapshots ?? 0);
        $previousSnapshots = (int) ($item->previous_snapshots ?? 0);

        // PRICE TREND: maximum 30 points.
        if ($recent <= 0 || $previous <= 0) {
            $trend = 'insufficient_data';
            $trendScore = 10;
            $trendChange = null;
            $trendNote = 'There is not enough historical data to compare the two periods.';
        } else {
            $trendChange = (($recent - $previous) / $previous) * 100;

            if ($trendChange >= 2) {
                $trend = 'recovering';
                $trendScore = 30;
                $trendNote = 'The recent average is rising compared with the previous period.';
            } elseif ($trendChange <= -2) {
                $trend = 'falling';
                $trendScore = 5;
                $trendNote = 'The recent average is falling compared with the previous period.';
            } else {
                $trend = 'stable';
                $trendScore = 20;
                $trendNote = 'The recent and previous averages are relatively close.';
            }
        }

        // DISCOUNT: maximum 50 points.
        $discount = max(0, (float) ($item->discount_percent ?? 0));

if ($discount <= 5) {
    $discountScore = $discount;
} elseif ($discount <= 20) {
    $discountScore = ($discount * 2) - 5;
} elseif ($discount <= 25) {
    $discountScore = 35 + (($discount - 20) * 1.4);
} else {
  $discountScore = min(50, 42 + (($discount - 25) * (8 / 15)));
}

        // LISTING AVAILABILITY: maximum 20 points.
        $averageQuantity = $item->average_quantity_7d !== null
            ? (float) $item->average_quantity_7d
            : (float) ($item->quantity ?? 0);

        if ($averageQuantity >= 200) {
    $liquidityScore = 20;
    $liquidity = 'Very High';
    $liquidityNote = 'Very high average listing quantity.';
} elseif ($averageQuantity >= 100) {
    $liquidityScore = 18;
    $liquidity = 'High';
    $liquidityNote = 'High average listing quantity.';
} elseif ($averageQuantity >= 50) {
    $liquidityScore = 16;
    $liquidity = 'Good';
    $liquidityNote = 'Good listing availability.';
} elseif ($averageQuantity >= 25) {
    $liquidityScore = 12;
    $liquidity = 'Moderate';
    $liquidityNote = 'Moderate listing availability.';
} elseif ($averageQuantity >= 10) {
    $liquidityScore = 8;
    $liquidity = 'Limited';
    $liquidityNote = 'Limited listing availability.';
} elseif ($averageQuantity > 0) {
    $liquidityScore = 5;
    $liquidity = 'Low';
    $liquidityNote = 'Relatively few listings are available.';
} else {
    $liquidityScore = 0;
    $liquidity = 'Unknown';
    $liquidityNote = 'Listing quantity data is unavailable.';
}

        // DATA CONFIDENCE.
        if (
            $snapshots >= 6 &&
            $recentSnapshots >= 2 &&
            $previousSnapshots >= 2
        ) {
            $confidence = 'high';
            $confidenceLabel = 'High confidence';
            $confidenceMultiplier = 1.00;
            $confidenceNote = 'Good coverage across both comparison periods.';
        } elseif (
            $snapshots >= 4 &&
            $recentSnapshots >= 1 &&
            $previousSnapshots >= 1
        ) {
            $confidence = 'medium';
            $confidenceLabel = 'Medium confidence';
            $confidenceMultiplier = 0.85;
            $confidenceNote = 'Some history is available in both periods. More snapshots would improve reliability.';
        } else {
            $confidence = 'low';
            $confidenceLabel = 'Low confidence';
            $confidenceMultiplier = 0.70;
            $confidenceNote = 'Limited historical coverage. Treat this score as an early indication.';
        }

        // FINAL SCORES.
        $rawScore = (int) round(
            $discountScore + $trendScore + $liquidityScore
        );

        $rawScore = max(0, min(100, $rawScore));

        $adjustedScore = (int) round(
            $rawScore * $confidenceMultiplier
        );

        $item->discount_score = (int) round($discountScore);
        $item->trend_score = $trendScore;
        $item->liquidity_score = $liquidityScore;

        $item->opportunity_score = $rawScore;
        $item->adjusted_opportunity_score = $adjustedScore;
        $item->confidence_multiplier = $confidenceMultiplier;

        $item->price_trend = $trend;
        $item->trend_note = $trendNote;
        $item->trend_change_percent = $trendChange !== null
            ? round($trendChange, 2)
            : null;

        $item->liquidity = $liquidity;
        $item->liquidity_note = $liquidityNote;

        $item->confidence = $confidence;
        $item->confidence_label = $confidenceLabel;
        $item->confidence_note = $confidenceNote;

        $item->snapshots_7d = $snapshots;
        $item->recent_snapshots = $recentSnapshots;
        $item->previous_snapshots = $previousSnapshots;
        $item->average_quantity_7d = round($averageQuantity, 2);

        return $item;
    }
}
