<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Collection extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'image_url',
    ];

    public function marketItems(): BelongsToMany
    {
        return $this->belongsToMany(
            MarketItem::class,
            'collection_market_item'
        );
    }

    public function specialDrops(): BelongsToMany
    {
        return $this->belongsToMany(
            MarketItem::class,
            'collection_special_drops'
        );
    }
}