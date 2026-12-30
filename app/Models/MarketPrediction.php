<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MarketPrediction extends Model
{
    protected $fillable = [
'buy_fee',
'sell_fee',
'other_costs',
'expected_net_profit',
'expected_roi',
'model_version',
        'market_item_id',
        'provider',
        'strategy',
        'currency',
        'buy_price',
        'expected_sell_price',
        'conservative_sell_price',
        'optimistic_sell_price',
        'horizon_days',
        'confidence_score',
        'opportunity_score',
        'predicted_at',
        'target_at',
        'status',
        'actual_price',
        'evaluated_at',
    ];

    protected function casts(): array
    {
        return [
'buy_fee' => 'decimal:2',
'sell_fee' => 'decimal:2',
'other_costs' => 'decimal:2',
'expected_net_profit' => 'decimal:2',
'expected_roi' => 'decimal:2',
            'buy_price' => 'decimal:2',
            'expected_sell_price' => 'decimal:2',
            'conservative_sell_price' => 'decimal:2',
            'optimistic_sell_price' => 'decimal:2',
            'actual_price' => 'decimal:2',
            'predicted_at' => 'datetime',
            'target_at' => 'datetime',
            'evaluated_at' => 'datetime',
        ];
    }

    public function marketItem(): BelongsTo
    {
        return $this->belongsTo(MarketItem::class);
    }
}
