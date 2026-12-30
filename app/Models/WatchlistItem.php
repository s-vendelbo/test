<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WatchlistItem extends Model
{
    protected $fillable = [
        'user_id',
        'market_item_id',
        'target_price',
    ];

    protected function casts(): array
    {
        return [
            'target_price' => 'decimal:2',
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
