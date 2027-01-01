<?php

use Illuminate\Support\Facades\Schedule;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
|--------------------------------------------------------------------------
| Memory-aware schedule
|--------------------------------------------------------------------------
|
| Heavy market imports are deliberately staggered across the hour. Avoid
| running several full catalogue imports in the same scheduler minute.
| Admin maintenance advances by one command every ten minutes; the PHP
| scheduler process exits between ticks so memory can be reclaimed.
|
*/

// Admin-requested refresh: one bounded command per tick (12 steps total).
Schedule::command('admin:run-maintenance')
    ->cron('0,10,20,30,40,50 * * * *')
    ->withoutOverlapping(15);

// Warm cached market summaries away from the full catalogue imports.
Schedule::command('market:warm-cache')
    ->cron('3,33 * * * *')
    ->withoutOverlapping(20);

// Stagger the larger catalogue and price synchronisations.
Schedule::command('market:sync')
    ->hourlyAt(5)
    ->withoutOverlapping(55);

Schedule::command('market:sync-rust')
    ->hourlyAt(15)
    ->withoutOverlapping(55);

Schedule::command('market:sync-tf2')
    ->hourlyAt(25)
    ->withoutOverlapping(55);

Schedule::command('prices:sync')
    ->hourlyAt(35)
    ->withoutOverlapping(55);

Schedule::command('prices:sync-steam')
    ->hourlyAt(45)
    ->withoutOverlapping(55);

Schedule::command('prices:check-alerts')
    ->hourlyAt(55)
    ->withoutOverlapping(55);

// Lower-frequency research and snapshot tasks run outside the hourly import slots.
Schedule::command('market:evaluate-predictions')
    ->dailyAt('04:08')
    ->withoutOverlapping();

Schedule::command('market:generate-predictions --limit=100')
    ->dailyAt('04:18')
    ->withoutOverlapping();

Schedule::command('investment:evaluate')
    ->dailyAt('04:28')
    ->withoutOverlapping();

// Keep a daily portfolio history point rather than recalculating it every hour.
Schedule::command('portfolio:capture-snapshots')
    ->dailyAt('04:38')
    ->withoutOverlapping();

Schedule::command('intelligence:sync-steam-news')
    ->cron('7 */6 * * *')
    ->withoutOverlapping();

Schedule::command('investment:publish-weekly --game=all')
    ->weeklyOn(1, '04:48')
    ->withoutOverlapping();
