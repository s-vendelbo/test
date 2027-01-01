<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PortfolioStrategyPlan extends Model
{
    protected $fillable = [
        'user_id', 'game', 'item_name', 'side', 'entry_price',
        'target_price', 'stop_price', 'quantity', 'horizon_days',
        'status', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'entry_price' => 'decimal:4',
            'target_price' => 'decimal:4',
            'stop_price' => 'decimal:4',
            'quantity' => 'integer',
            'horizon_days' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
