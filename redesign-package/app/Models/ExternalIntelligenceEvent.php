<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ExternalIntelligenceEvent extends Model
{
    protected $fillable = [
        'source', 'external_id', 'game', 'category', 'title', 'url',
        'summary', 'matched_terms', 'relevance_score', 'published_at',
        'captured_at', 'content_hash', 'metadata',
    ];

    protected function casts(): array
    {
        return [
            'matched_terms' => 'array',
            'metadata' => 'array',
            'published_at' => 'datetime',
            'captured_at' => 'datetime',
        ];
    }
}
