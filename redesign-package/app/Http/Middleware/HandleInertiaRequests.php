<?php

namespace App\Http\Middleware;

use App\Models\PriceAlert;
use Illuminate\Http\Request;
use Inertia\Middleware;
use App\Models\MarketItem;
use App\Models\SteamCommunityMarketItem;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();

        $segment = $request->segment(1);

        $selectedGame = $segment === 'steam'
            ? 'steam'
            : (in_array($segment, ['cs2', 'rust', 'tf2'], true) ? $segment : 'cs2');

        $gameAlerts = PriceAlert::query()
            ->with('marketItem:id,market_hash_name,market_name,image_url,currency')
            ->where('user_id', $user?->id)
            ->where('is_triggered', true)
            ->whereHas('marketItem', function ($query) use ($selectedGame) {
                $query->where('game', $selectedGame);
            });

            $marketLastUpdated = $selectedGame === 'steam'
    ? SteamCommunityMarketItem::where('app_id', '753')->max('last_synced_at')
    : MarketItem::where('game', $selectedGame)->max('last_updated');

        return [
            ...parent::share($request),

            'marketLastUpdated' => $marketLastUpdated,
'earlyAccess' => [
    'enabled' => true,
    'message' => 'SkinBuddy is growing. We are collecting market data and improving price coverage every day.',
],

            'gameContext' => [
                'selected' => $selectedGame,
                'isSteam' => $selectedGame === 'steam',
            ],

            'auth' => [
                'user' => $user
                    ? [
                        'id' => $user->id,
                        'is_admin' => in_array(strtolower((string) $user->email), config('admin.emails', []), true),
                        'name' => $user->steam_name ?: $user->name,
                        'steam_name' => $user->steam_name,
                        'steam_avatar' => $user->steam_avatar,
                        'steam_profile_url' => $user->steam_profile_url,
                        'steam_id' => $user->steam_id,
                        'hide_untradables' => (bool) $user->hide_untradables,
                    ]
                    : null,
            ],

            'notificationAlerts' => fn () => $user && $selectedGame !== 'steam'
                ? (clone $gameAlerts)->latest('triggered_at')->limit(5)->get()
                : [],

            'notificationUnreadCount' => fn () => $user && $selectedGame !== 'steam'
                ? (clone $gameAlerts)->whereNull('read_at')->count()
                : 0,
        ];
    }
}