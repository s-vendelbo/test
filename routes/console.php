<?php

use Illuminate\Support\Facades\Schedule;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Refresh owned skin prices every hour.
Schedule::command('prices:sync')
    ->hourly()
    ->withoutOverlapping();

// Refresh Steam Market prices every 6 hours.
// Schedule::command('prices:sync-steam --limit=20')
    Schedule::command('prices:sync-steam')
    ->hourly()
    ->withoutOverlapping();

// Check watchlist target prices every hour.
Schedule::command('prices:check-alerts')
    ->hourly()
    ->withoutOverlapping();

// Save global CS2 market prices every hour.
Schedule::command('market:sync')
    ->hourly()
    ->withoutOverlapping();
    Schedule::command('market:warm-cache')->everyFourMinutes()->withoutOverlapping();

// Save global TF2 market prices every hour.
Schedule::command('market:sync-tf2')
    ->hourly()
    ->withoutOverlapping();

    // Refresh global Rust market prices every hour.
Schedule::command('market:sync-rust')
    ->hourly()
    ->withoutOverlapping();

// Evaluate matured market predictions once per day.
Schedule::command('market:evaluate-predictions')
    ->daily()
    ->withoutOverlapping();

Schedule::command('market:generate-predictions --limit=100')
    ->dailyAt('01:15')
    ->withoutOverlapping();

// Capture the user's portfolio once per day.
Schedule::command('portfolio:capture-snapshots')
    // ->dailyAt('23:55')
    ->hourly()
    ->withoutOverlapping();

// Run admin-requested maintenance without a separate queue worker.
Schedule::command('admin:run-maintenance')
    ->everyMinute()
    ->withoutOverlapping(180);

// Publish immutable weekly market investment reports.
Schedule::command('investment:publish-weekly --game=all')
    ->weeklyOn(1, '00:25')
    ->withoutOverlapping();

// Evaluate 7/30/90-day forecasts as target-date observations become available.
Schedule::command('investment:evaluate')
    ->dailyAt('02:10')
    ->withoutOverlapping();

// Collect official CS2 announcements for the external intelligence feed.
Schedule::command('intelligence:sync-steam-news')
    ->everySixHours()
    ->withoutOverlapping();
