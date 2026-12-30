<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Game extends Model
{
    protected $primaryKey = 'id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'name',
        'steam_app_id',
    ];

    protected function casts(): array
    {
        return [
            'steam_app_id' => 'integer',
        ];
    }
}
