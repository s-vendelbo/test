<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class SteamCommunityLeaderboardController extends Controller
{
    public function index(Request $request)
    {
        $inventoryTotals = DB::table('steam_inventory_items')
            ->select('user_id')
            ->selectRaw('SUM(COALESCE(market_price_dkk, 0) * quantity) as collection_value_dkk')
            ->selectRaw('COUNT(*) as unique_items')
            ->selectRaw('SUM(quantity) as total_quantity')
            ->where('app_id', '753')
            ->where('context_id', '6')
            ->groupBy('user_id');

        $leaderboard = User::query()
            ->where('users.steam_leaderboard_opt_in', true)
            ->whereNotNull('users.steam_id')
            ->leftJoinSub($inventoryTotals, 'inventory_totals', function ($join) {
                $join->on('users.id', '=', 'inventory_totals.user_id');
            })
            ->select([
                'users.id',
                'users.name',
                'users.steam_name',
                'users.steam_avatar',
            ])
            ->selectRaw('COALESCE(inventory_totals.collection_value_dkk, 0) as collection_value_dkk')
            ->selectRaw('COALESCE(inventory_totals.unique_items, 0) as unique_items')
            ->selectRaw('COALESCE(inventory_totals.total_quantity, 0) as total_quantity')
            ->orderByDesc('collection_value_dkk')
            ->paginate(50)
            ->withQueryString();

        return Inertia::render('SteamCommunity/Leaderboard/Index', [
            'leaderboard' => $leaderboard,
            'privacy' => [
                'opted_in' => (bool) $request->user()->steam_leaderboard_opt_in,
                'steam_connected' => (bool) $request->user()->steam_id,
            ],
        ]);
    }

    public function updatePrivacy(Request $request)
    {
        $validated = $request->validate([
            'opt_in' => ['required', 'boolean'],
        ]);

        $request->user()->update([
            'steam_leaderboard_opt_in' => $validated['opt_in'],
        ]);

        return back()->with('success', $validated['opt_in']
            ? 'Your Steam collection is now visible on the leaderboard.'
            : 'Your Steam collection has been removed from the leaderboard.');
    }
}