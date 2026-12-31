<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InvestmentReport extends Model
{
    protected $fillable = [
        'game', 'provider', 'week_key', 'model_version', 'status',
        'published_at', 'items_scanned', 'eligible_items',
        'opportunities_count', 'summary',
    ];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'summary' => 'array',
        ];
    }

    public function opportunities(): HasMany
    {
        return $this->hasMany(InvestmentReportOpportunity::class);
    }
}
