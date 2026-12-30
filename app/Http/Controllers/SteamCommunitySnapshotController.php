<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Services\SteamCommunityPortfolioSnapshotService;

class SteamCommunitySnapshotController extends Controller
{
    public function store(
        Request $request,
        SteamCommunityPortfolioSnapshotService $service
    ) {
        $user = $request->user();

        $recentSnapshot = $user->steamCommunityPortfolioSnapshots()
            ->where('snapshot_at', '>=', now()->subMinutes(5))
            ->exists();

        if ($recentSnapshot) {
            return back()->with('error', 'A snapshot was already recorded in the last 5 minutes.');
        }

        $snapshot = $service->record($user);

        return back()->with(
            'success',
            'Portfolio snapshot saved. Collection value: '
                . number_format((float) $snapshot->collection_value_dkk, 2)
                . ' DKK.'
        );
    }
}