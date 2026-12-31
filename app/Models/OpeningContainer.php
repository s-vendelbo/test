<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;

class OpeningContainer extends Model
{
    protected $fillable = [
        'source_id',
        'name',
        'market_hash_name',
        'type',
        'image_url',
        'description',
        'contains',
        'contains_rare',
        'source_url',
        'synced_at',
    ];

    protected function casts(): array
    {
        return [
            'contains' => 'array',
            'contains_rare' => 'array',
            'synced_at' => 'datetime',
        ];
    }
}
