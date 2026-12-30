<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SteamInventoryItem extends Model
{
    protected $fillable = [
        'user_id',
        'app_id',
        'context_id',
        'asset_id',
        'class_id',
        'instance_id',
        'name',
        'market_hash_name',
        'type',
        'icon_url',
        'quantity',
        'is_tradable',
        'is_marketable',
        'is_commodity',
        'descriptions',
        'tags',
        'market_price_usd',
        'market_price_dkk',
        'market_price_updated_at',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'is_tradable' => 'boolean',
            'is_marketable' => 'boolean',
            'is_commodity' => 'boolean',
            'descriptions' => 'array',
            'tags' => 'array',
            'market_price_usd' => 'decimal:4',
            'market_price_dkk' => 'decimal:2',
            'market_price_updated_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }
}