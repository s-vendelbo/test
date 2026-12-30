<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Skin extends Model
{
    protected $fillable = [
        'user_id',
        'game',
        'asset_id',
        'class_id',
        'instance_id',
        'market_hash_name',
        'weapon_name',
        'skin_name',
        'category',
        'exterior',
        'rarity',
        'float_value',
        'paint_seed',
        'pattern_index',
        'is_stattrak',
        'is_souvenir',
        'tradable',
        'marketable',
        'trade_protected',
        'trade_protected_until',
        'trade_protection_text',
        'stickers',
        'charms',
        'inspect_link',
        'image_url',
        'acquired_at',
        'purchase_price',
        'purchase_currency',
'current_price',
'last_trusted_price',
'price_flag_reason',
'price_verified_at',
'price_status',
'current_price_currency',
'price_source',
'price_updated_at',
        'status',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'float_value' => 'decimal:10',
            'is_stattrak' => 'boolean',
            'is_souvenir' => 'boolean',
            'tradable' => 'boolean',
            'marketable' => 'boolean',
            'trade_protected' => 'boolean',
            'trade_protected_until' => 'datetime',
            'stickers' => 'array',
            'charms' => 'array',
            'acquired_at' => 'datetime',
            'price_updated_at' => 'datetime',
            'purchase_price' => 'decimal:2',
            'current_price' => 'decimal:2',
'last_trusted_price' => 'decimal:2',
'price_verified_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

