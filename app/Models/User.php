<?php

namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\HasMany;

class User extends Authenticatable
{
    public function steamCommunityPortfolioSnapshots()
    {
        return $this->hasMany(\App\Models\SteamCommunityPortfolioSnapshot::class);
    }

    use HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'steam_id',
        'steam_name',
        'steam_avatar',
        'steam_leaderboard_opt_in',
        'steam_profile_url',
        'steam_synced_at',
'hide_untradables',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'steam_synced_at' => 'datetime',
            'steam_leaderboard_opt_in' => 'boolean',
        ];
    }

   public function transactions(): HasMany
{
    return $this->hasMany(Transaction::class);
}

public function skins(): HasMany
{
    return $this->hasMany(Skin::class);
}

public function portfolioSnapshots(): HasMany
{
    return $this->hasMany(PortfolioSnapshot::class);
}

public function portfolioActivities(): HasMany
{
    return $this->hasMany(PortfolioActivity::class);
}
public function steamInventoryItems(): HasMany
{
    return $this->hasMany(SteamInventoryItem::class);
}
}
