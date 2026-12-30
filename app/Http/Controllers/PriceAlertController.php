<?php

namespace App\Http\Controllers;

use App\Models\PriceAlert;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class PriceAlertController extends Controller
{
    public function index(Request $request)
    {
        $requestedGame = $request->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true)
            ? $requestedGame
            : 'cs2';

        $alerts = PriceAlert::query()
            ->with('marketItem')
            ->where('user_id', $request->user()->id)
            ->whereHas('marketItem', fn ($query) => $query->where('game', $game))
            ->where('is_triggered', true)
            ->latest('triggered_at')
            ->paginate(20);

        return Inertia::render('PriceAlerts/Index', [
            'alerts' => $alerts,
            'game' => $game,
            'unreadCount' => PriceAlert::query()
                ->where('user_id', $request->user()->id)
                ->whereHas('marketItem', fn ($query) => $query->where('game', $game))
                ->where('is_triggered', true)
                ->whereNull('read_at')
                ->count(),
        ]);
    }

    public function markAsRead(Request $request, PriceAlert $priceAlert): RedirectResponse
    {
        $requestedGame = $request->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true)
            ? $requestedGame
            : 'cs2';

        abort_unless($priceAlert->user_id === $request->user()->id, 404);
        abort_unless($priceAlert->marketItem()->where('game', $game)->exists(), 404);

        $priceAlert->update([
            'read_at' => now(),
        ]);

        return back()->with('success', 'Alert marked as read.');
    }

    public function markAllAsRead(Request $request): RedirectResponse
    {
        $requestedGame = $request->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true)
            ? $requestedGame
            : 'cs2';

        PriceAlert::query()
            ->where('user_id', $request->user()->id)
            ->whereHas('marketItem', fn ($query) => $query->where('game', $game))
            ->where('is_triggered', true)
            ->whereNull('read_at')
            ->update([
                'read_at' => now(),
            ]);

        return back()->with('success', 'All alerts marked as read.');
    }
}
