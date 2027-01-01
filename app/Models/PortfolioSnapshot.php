<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PortfolioSnapshot extends Model
{
    protected $fillable = [
        'user_id',
        'game',
        'snapshot_date',
        'portfolio_value_dkk',
        'invested_capital_dkk',
        'unrealized_profit_dkk',
        'realized_profit_dkk',
        'owned_items',
        'priced_items',
        'pricing_version',
    ];

    protected function casts(): array
    {
        return [
            'snapshot_date' => 'date',
            'portfolio_value_dkk' => 'decimal:2',
            'invested_capital_dkk' => 'decimal:2',
            'unrealized_profit_dkk' => 'decimal:2',
            'realized_profit_dkk' => 'decimal:2',
            'owned_items' => 'integer',
            'priced_items' => 'integer',
            'pricing_version' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
