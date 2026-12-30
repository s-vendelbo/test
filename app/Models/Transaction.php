<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    protected $fillable = [
        'user_id',
        'skin_id',
        'steam_inventory_item_id',
        'game',
        'skin_name',
        'type',
        'amount',
        'quantity',
        'fee',
        'currency',
        'occurred_at',
        'notes',
        'exchange_rate_to_dkk',
        'amount_dkk',
        'fee_dkk',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'quantity' => 'integer',
            'fee' => 'decimal:2',
            'exchange_rate_to_dkk' => 'decimal:8',
            'amount_dkk' => 'decimal:2',
            'fee_dkk' => 'decimal:2',
            'occurred_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function skin(): BelongsTo
    {
        return $this->belongsTo(Skin::class);
    }
    public function steamInventoryItem(): BelongsTo
    {
        return $this->belongsTo(SteamInventoryItem::class);
    }
}