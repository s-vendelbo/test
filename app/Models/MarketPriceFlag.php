<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MarketPriceFlag extends Model
{
    protected $fillable = [
        'market_item_id',
        'market_hash_name',
        'provider',
        'observed_price',
        'currency',
        'reference_price',
        'difference_percent',
        'status',
        'reason',
        'detected_at',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'observed_price' => 'decimal:2',
            'reference_price' => 'decimal:2',
            'difference_percent' => 'decimal:2',
            'detected_at' => 'datetime',
            'reviewed_at' => 'datetime',
        ];
    }

    public function marketItem(): BelongsTo
    {
        return $this->belongsTo(MarketItem::class);
    }
}
