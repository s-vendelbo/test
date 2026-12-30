<?php

namespace App\Console\Commands;

use App\Http\Controllers\GlobalMarketController;
use App\Services\CurrencyConverter;
use App\Services\MarketOpportunityScoringService;
use Illuminate\Console\Command;
use Illuminate\Http\Request;
use Illuminate\Routing\Route as RoutingRoute;
use Illuminate\Support\Facades\Log;
use Throwable;

class WarmMarketCache extends Command
{
    protected $signature = 'market:warm-cache';

    protected $description = 'Warm the shared market intelligence cache';

    public function handle(): int
    {
        $originalRequest = app('request');
        $games = ['cs2', 'rust', 'tf2'];
        $failed = [];

        try {
            foreach ($games as $game) {
                try {
                    $request = Request::create(
                        "/{$game}/market",
                        'GET'
                    );

                    $route = new RoutingRoute(
                        ['GET'],
                        "/{$game}/market",
                        [
                            'uses' => GlobalMarketController::class . '@index',
                        ]
                    );

                    $route->bind($request);

                    $route->setParameter('game', $game);

                    $request->setRouteResolver(
                        fn () => $route
                    );

                    app()->instance('request', $request);

                    app(GlobalMarketController::class)->index(
                        $request,
                        app(CurrencyConverter::class),
                        app(MarketOpportunityScoringService::class)
                    );

                    $this->info(
                        "Market cache warmed: {$game}"
                    );

                } catch (Throwable $exception) {
                    $failed[] = $game;

                    Log::error(
                        "Market cache warming failed for {$game}.",
                        [
                            'message' => $exception->getMessage(),
                            'file' => $exception->getFile(),
                            'line' => $exception->getLine(),
                            'trace' => $exception->getTraceAsString(),
                        ]
                    );

                    $this->error(
                        "Failed warming {$game}: " .
                        $exception->getMessage()
                    );
                }
            }

        } finally {
            app()->instance('request', $originalRequest);
        }

        if (!empty($failed)) {
            return self::FAILURE;
        }

        $this->info('All market caches warmed successfully.');

        return self::SUCCESS;
    }
}