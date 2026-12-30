<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SteamCommunityMarketItem extends Model
{
    protected $fillable = [
        'app_id',
        'market_hash_name',
        'name',
        'type',
        'icon_url',
        'sell_listings',
        'volume',
        'lowest_price_usd',
        'lowest_price_dkk',
        'median_price_usd',
        'median_price_dkk',
        'last_synced_at',
    ];

    protected function casts(): array
    {
        return [
            'sell_listings' => 'integer',
            'volume' => 'integer',
            'lowest_price_usd' => 'decimal:4',
            'lowest_price_dkk' => 'decimal:2',
            'median_price_usd' => 'decimal:4',
            'median_price_dkk' => 'decimal:2',
            'last_synced_at' => 'datetime',
        ];
    }
}