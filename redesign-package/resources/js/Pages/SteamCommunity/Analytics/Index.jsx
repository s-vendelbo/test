import React from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import {
    ChartNoAxesCombined,
    Package,
    Layers,
    Coins,
    TrendingUp,
    Tag,
    Gamepad2,
    Award,
} from 'lucide-react';

function StatCard({ title, value, description, icon: Icon }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
                <Icon className="h-5 w-5 text-indigo-500" />
            </div>
            <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{description}</p>
        </div>
    );
}

function Breakdown({ title, rows, nameKey, emptyText, formatMoney }) {
    const maxValue = Math.max(...rows.map(row => Number(row.value_dkk || 0)), 0);

    return (
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>

            {rows.length === 0 ? (
                <p className="mt-5 text-sm text-gray-500 dark:text-gray-400">{emptyText}</p>
            ) : (
                <div className="mt-5 space-y-4">
                    {rows.map((row, index) => {
                        const value = Number(row.value_dkk || 0);
                        const width = maxValue > 0 ? (value / maxValue) * 100 : 0;

                        return (
                            <div key={`${row[nameKey]}-${index}`}>
                                <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                                    <span className="truncate font-medium text-gray-700 dark:text-gray-200">
                                        {row[nameKey]}
                                    </span>
                                    <span className="shrink-0 text-gray-500 dark:text-gray-400">
                                        {formatMoney(value, 'DKK')}
                                    </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
                                    <div
                                        className="h-full rounded-full bg-indigo-500"
                                        style={{ width: `${width}%` }}
                                    />
                                </div>
                                <p className="mt-1 text-xs text-gray-400">
                                    {row.unique_items} unique entries · {row.quantity} items
                                </p>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

export default function Index({
    stats = {},
    performance = {},
    categoryBreakdown = [],
    gameBreakdown = [],
    topItems = [],
    steamAccount = {},
    history = [],
}) {
    const { formatMoney } = useCurrency('DKK');

    return (
        <AppLayout>
            <Head title="Steam Community Analytics" />

            <div className="sb-steam-analytics space-y-6 p-4 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <ChartNoAxesCombined className="h-6 w-6 text-indigo-500" />
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                                Steam Community Analytics
                            </h1>
                        </div>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            Collection breakdown, item values and portfolio insights.
                        </p>
                    </div>

                    {steamAccount.connected && (
                        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
                            {steamAccount.avatar && (
                                <img
                                    src={steamAccount.avatar}
                                    alt=""
                                    className="h-9 w-9 rounded-full"
                                />
                            )}
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Connected account</p>
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                    {steamAccount.name || 'Steam account'}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {!steamAccount.connected && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
                        Connect your Steam account to see your Community inventory analytics.
                    </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        title="Collection value"
                        value={formatMoney(Number(stats.collection_value_dkk || 0), 'DKK')}
                        description="Estimated value of priced inventory"
                        icon={Coins}
                    />
                    <StatCard
                        title="Unique entries"
                        value={Number(stats.unique_items || 0).toLocaleString()}
                        description="Distinct inventory entries"
                        icon={Package}
                    />
                    <StatCard
                        title="Total quantity"
                        value={Number(stats.total_quantity || 0).toLocaleString()}
                        description="Items across your collection"
                        icon={Layers}
                    />
                    <StatCard
                        title="Pricing coverage"
                        value={`${Number(stats.pricing_coverage || 0).toFixed(1)}%`}
                        description={`${stats.priced_items || 0} priced · ${stats.unpriced_items || 0} unpriced`}
                        icon={TrendingUp}
                    />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {[
                        { label: 'Daily change', amount: performance.daily_change_dkk, percent: performance.daily_change_percent },
                        { label: 'Weekly change', amount: performance.weekly_change_dkk, percent: performance.weekly_change_percent },
                    ].map((entry) => (
                        <div key={entry.label} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                            <p className="text-sm text-gray-500 dark:text-gray-400">{entry.label}</p>
                            {entry.amount === null || entry.amount === undefined ? (
                                <p className="mt-2 text-lg font-semibold text-gray-500 dark:text-gray-400">Not enough history yet</p>
                            ) : (
                                <>
                                    <p className={`mt-2 text-2xl font-bold ${entry.amount >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                        {entry.amount > 0 ? '+' : ''}{formatMoney(Number(entry.amount), 'DKK')}
                                    </p>
                                    <p className={`mt-1 text-sm ${entry.amount >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                        {entry.percent === null || entry.percent === undefined ? '—' : `${entry.percent > 0 ? '+' : ''}${Number(entry.percent).toFixed(2)}%`}
                                    </p>
                                </>
                            )}
                        </div>
                    ))}
                </div>
                <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Portfolio value history
                            </h2>
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                Track your collection value over time using saved snapshots.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => router.post('/steam-community/snapshots', {}, { preserveScroll: true })}
                            disabled={!steamAccount.connected}
                            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Save snapshot
                        </button>
                    </div>

                    {history.length === 0 ? (
                        <div className="mt-6 rounded-lg border border-dashed border-gray-300 p-8 text-center dark:border-gray-600">
                            <ChartNoAxesCombined className="mx-auto h-8 w-8 text-gray-400" />
                            <p className="mt-3 font-medium text-gray-700 dark:text-gray-200">
                                No history recorded yet
                            </p>
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                Save your first snapshot to start tracking your collection value.
                            </p>
                        </div>
                    ) : (
                        <div className="mt-6">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {history.length} saved {history.length === 1 ? 'snapshot' : 'snapshots'}
                                </p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                    Latest: {formatMoney(Number(history[history.length - 1].collection_value_dkk || 0), 'DKK')}
                                </p>
                            </div>

                            {(() => {
                                const values = history.map(point => Number(point.collection_value_dkk || 0));
                                const minValue = Math.min(...values);
                                const maxValue = Math.max(...values);
                                const range = maxValue - minValue || 1;
                                const coordinates = history.map((point, index) => ({
                                    x: history.length === 1 ? 400 : 24 + (index / (history.length - 1)) * 752,
                                    y: 180 - ((Number(point.collection_value_dkk || 0) - minValue) / range) * 150,
                                }));

                                return (
                                    <>
                                        <svg viewBox="0 0 800 210" className="h-56 w-full overflow-visible" role="img" aria-label="Portfolio collection value history chart">
                                            {[30, 80, 130, 180].map(y => (
                                                <line key={y} x1="20" y1={y} x2="780" y2={y} stroke="currentColor" opacity="0.12" strokeDasharray="4 5" />
                                            ))}
                                            {coordinates.length > 1 && (
                                                <polyline
                                                    points={coordinates.map(point => `${point.x},${point.y}`).join(' ')}
                                                    fill="none"
                                                    stroke="#6366f1"
                                                    strokeWidth="3"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                />
                                            )}
                                            {coordinates.map((point, index) => (
                                                <circle
                                                    key={history[index].date}
                                                    cx={point.x}
                                                    cy={point.y}
                                                    r="5"
                                                    fill="#6366f1"
                                                >
                                                    <title>{history[index].date}: {formatMoney(Number(history[index].collection_value_dkk || 0), 'DKK')}</title>
                                                </circle>
                                            ))}
                                        </svg>
                                        <div className="flex justify-between gap-3 text-xs text-gray-400">
                                            <span>{history[0].date}</span>
                                            <span>{history[history.length - 1].date}</span>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    )}
                </section>
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    <Breakdown
                        title="Collection by category"
                        rows={categoryBreakdown}
                        nameKey="category"
                        emptyText="No category data available yet."
                        formatMoney={formatMoney}
                    />
                    <Breakdown
                        title="Collection by game"
                        rows={gameBreakdown}
                        nameKey="game"
                        emptyText="No game-tag data available yet."
                        formatMoney={formatMoney}
                    />
                </div>

                <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div className="border-b border-gray-200 p-5 dark:border-gray-700">
                        <div className="flex items-center gap-2">
                            <Award className="h-5 w-5 text-amber-500" />
                            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Most valuable items
                            </h2>
                        </div>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            Top 10 inventory entries by estimated total value.
                        </p>
                    </div>

                    {topItems.length === 0 ? (
                        <p className="p-5 text-sm text-gray-500 dark:text-gray-400">
                            No priced items available yet.
                        </p>
                    ) : (
                        <div className="divide-y divide-gray-100 dark:divide-gray-700">
                            {topItems.map((item, index) => {
                                const quantity = Number(item.quantity || 0);
                                const unitPrice = Number(item.market_price_dkk || 0);

                                return (
                                    <div
                                        key={item.id || `${item.market_hash_name}-${index}`}
                                        className="flex items-center gap-3 p-4"
                                    >
                                        <span className="w-7 shrink-0 text-sm font-semibold text-gray-400">
                                            #{index + 1}
                                        </span>

                                        {item.icon_url && (
                                            <img
                                                src={item.icon_url.startsWith('http')
                                                    ? item.icon_url
                                                    : `https://community.cloudflare.steamstatic.com/economy/image/${item.icon_url}`}
                                                alt=""
                                                className="h-11 w-11 rounded-lg bg-gray-100 object-contain dark:bg-gray-700"
                                                loading="lazy"
                                            />
                                        )}

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                                                {item.name || item.market_hash_name}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Qty: {quantity} · Unit: {formatMoney(unitPrice, 'DKK')}
                                            </p>
                                        </div>

                                        <p className="shrink-0 text-sm font-semibold text-gray-900 dark:text-white">
                                            {formatMoney(unitPrice * quantity, 'DKK')}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                <p className="text-xs text-gray-400">
                    Values are estimates based on available item prices. This page does not show historical price trends.
                </p>
            </div>
        </AppLayout>
    );
}