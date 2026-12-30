<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PortfolioActivity extends Model
{
    protected $fillable = [
        'user_id',
        'skin_id',
        'game',
        'market_hash_name',
        'skin_name',
        'image_url',
        'type',
        'quantity',
        'source',
        'batch_id',
        'unit_value_dkk',
        'occurred_at',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'unit_value_dkk' => 'decimal:2',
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
}
