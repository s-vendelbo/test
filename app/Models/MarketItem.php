<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class MarketItem extends Model
{
    protected $fillable = [
        'market_hash_name',
        'game',
        'market_name',
        'weapon_name',
        'skin_name',
        'exterior',
        'rarity',
        'category',
        'image_url',
        'min_price',
        'currency',
        'quantity',
        'source',
        'last_updated',
    ];

    protected function casts(): array
    {
        return [
            'min_price' => 'decimal:2',
            'quantity' => 'integer',
            'last_updated' => 'datetime',
        ];
    }

    public function priceHistory(): HasMany
    {
        return $this->hasMany(MarketPriceHistory::class);
    }
    public function predictions(): HasMany
{
    return $this->hasMany(MarketPrediction::class);
}
public function collections(): BelongsToMany
{
    return $this->belongsToMany(
        Collection::class,
        'collection_market_item'
    );
}
public function specialDropCollections(): BelongsToMany
{
    return $this->belongsToMany(
        Collection::class,
        'collection_special_drops'
    );
}
}
