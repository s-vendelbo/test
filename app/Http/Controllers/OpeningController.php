<?php

namespace App\\Http\\Controllers;

use Inertia\\Inertia;

class OpeningController extends Controller
{
    public function index()
    {
        abort_unless(request()->route('game') === 'cs2', 404);

        // The current repository snapshot has no verified container/drop dataset.
        // Keep the opportunity board empty until a complete source is connected.
        return Inertia::render('Opening/Index', [
            'openingOpportunities' => [],
            'costAssumptions' => [
                'armory_star_usd' => 0.40,
                'case_key_usd' => 2.49,
                'souvenir_opening_usd' => 0,
                'sticker_capsule_opening_usd' => 0,
            ],
            'dataStatus' => [
                'container_catalogue' => 'not_connected',
                'drop_tables' => 'not_connected',
                'market_prices' => 'not_connected',
                'price_history' => 'not_connected',
            ],
        ]);
    }
}
