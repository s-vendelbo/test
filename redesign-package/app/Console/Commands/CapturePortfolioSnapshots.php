<?php

namespace App\Console\Commands;

use App\Models\PortfolioSnapshot;
use App\Models\User;
use App\Services\PortfolioAccountingService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Throwable;

class CapturePortfolioSnapshots extends Command
{
    protected $signature = 'portfolio:capture-snapshots';

    protected $description = 'Capture daily portfolio performance snapshots per game';

    public function handle(PortfolioAccountingService $accounting): int
    {
        $date = now()->toDateString();

        $this->info("Capturing portfolio snapshots per game for {$date}...");

        $captured = 0;
        $failed = 0;

        User::query()
            ->where(function ($query) {
                $query->whereHas('skins', function ($skins) {
                    $skins->where('status', 'owned');
                })->orWhereHas('transactions', function ($transactions) {
                    $transactions->where('type', 'sale');
                });
            })
            ->chunkById(100, function ($users) use (
                $accounting,
                $date,
                &$captured,
                &$failed
            ) {
                foreach ($users as $user) {
                    try {
                        $games = $user->skins()
                            ->where('status', 'owned')
                            ->pluck('game')
                            ->merge(
                                $user->transactions()
                                    ->whereIn('type', ['purchase', 'sale'])
                                    ->pluck('game')
                            )
                            ->filter()
                            ->unique()
                            ->values();

                        foreach ($games as $game) {
                            $result = $accounting->calculate($user, $game);
                            $metrics = $result['metrics'];

                            PortfolioSnapshot::updateOrCreate(
                                [
                                    'user_id' => $user->id,
                                    'game' => $game,
                                    'snapshot_date' => $date,
                                ],
                                [
                                    'portfolio_value_dkk' => $metrics['current_value'],
                                    'invested_capital_dkk' => $metrics['total_invested'],
                                    'unrealized_profit_dkk' => $metrics['unrealized_profit'],
                                    'realized_profit_dkk' => $metrics['realized_profit'],
                                    'owned_items' => $metrics['total_items'],
                                    'priced_items' => $metrics['priced_items'],
                                    'pricing_version' => 2,
                                ]
                            );

                            $captured++;

                            $this->line(
                                "Captured user {$user->id} ({$game}): "
                                . "{$metrics['total_items']} owned items, "
                                . "{$metrics['priced_items']} priced."
                            );
                        }
                    } catch (Throwable $exception) {
                        $failed++;

                        Log::error('Portfolio snapshot failed.', [
                            'user_id' => $user->id,
                            'date' => $date,
                            'error' => $exception->getMessage(),
                        ]);

                        $this->error("Failed to capture snapshots for user {$user->id}.");
                    }
                }
            });

        $this->newLine();
        $this->info("Portfolio snapshots completed. Captured: {$captured}. Failed: {$failed}.");

        return $failed > 0 ? self::FAILURE : self::SUCCESS;
    }
}