<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SteamCommunityPortfolioSnapshot extends Model
{
    protected $fillable = [
        'user_id',
        'collection_value_dkk',
        'priced_value_dkk',
        'unique_items',
        'total_quantity',
        'priced_items',
        'unpriced_items',
        'pricing_coverage',
        'snapshot_at',
        'pricing_version',
    ];

    protected $casts = [
        'collection_value_dkk' => 'decimal:2',
        'priced_value_dkk' => 'decimal:2',
        'unique_items' => 'integer',
        'total_quantity' => 'integer',
        'priced_items' => 'integer',
        'unpriced_items' => 'integer',
        'pricing_coverage' => 'decimal:1',
        'snapshot_at' => 'datetime',
        'pricing_version' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items()
    {
        return $this->hasMany(SteamCommunityPortfolioSnapshotItem::class, 'snapshot_id');
    }
}