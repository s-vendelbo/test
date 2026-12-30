<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SteamCommunityPortfolioSnapshotItem extends Model
{
    protected $fillable = [
        'snapshot_id',
        'market_hash_name',
        'name',
        'app_id',
        'price_dkk',
        'quantity',
    ];

    protected $casts = [
        'price_dkk' => 'decimal:4',
        'quantity' => 'integer',
    ];

    public function snapshot(): BelongsTo
    {
        return $this->belongsTo(SteamCommunityPortfolioSnapshot::class, 'snapshot_id');
    }
}