<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PriceAlert extends Model
{
    protected $fillable = [
        'user_id',
        'market_item_id',
        'target_price',
        'triggered_price',
        'is_triggered',
        'triggered_at',
         'read_at',
    ];

    protected function casts(): array
    {
        return [
            'target_price' => 'decimal:2',
            'triggered_price' => 'decimal:2',
            'is_triggered' => 'boolean',
            'triggered_at' => 'datetime',
            'read_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function marketItem(): BelongsTo
    {
        return $this->belongsTo(MarketItem::class);
    }
}
