<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InvestmentReportOpportunity extends Model
{
    protected $fillable = [
        'investment_report_id', 'market_item_id', 'item_name', 'image_url',
        'currency', 'entry_price', 'expected_price_7d', 'expected_price_30d',
        'expected_price_90d', 'expected_net_roi_7d', 'expected_net_roi_30d',
        'expected_net_roi_90d', 'confidence_score', 'risk_score',
        'opportunity_score', 'forecast_snapshot', 'tracking_snapshot',
    ];

    protected function casts(): array
    {
        return [
            'entry_price' => 'decimal:4',
            'expected_price_7d' => 'decimal:4',
            'expected_price_30d' => 'decimal:4',
            'expected_price_90d' => 'decimal:4',
            'expected_net_roi_7d' => 'decimal:3',
            'expected_net_roi_30d' => 'decimal:3',
            'expected_net_roi_90d' => 'decimal:3',
            'forecast_snapshot' => 'array',
            'tracking_snapshot' => 'array',
        ];
    }

    public function report(): BelongsTo
    {
        return $this->belongsTo(InvestmentReport::class, 'investment_report_id');
    }

    public function marketItem(): BelongsTo
    {
        return $this->belongsTo(MarketItem::class);
    }
}
