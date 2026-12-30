import { useMemo, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Bookmark,
    BookmarkCheck,
    TrendingUp,
    Package,
    Clock,
    Target,
    BarChart3,
    Save,
} from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';


function getRarityStyle(rarity) {
    const styles = {
        'Contraband': 'bg-amber-500/10 text-amber-400 border-amber-500/30',
        'Covert': 'bg-red-500/10 text-red-400 border-red-500/30',
        'Classified': 'bg-pink-500/10 text-pink-400 border-pink-500/30',
        'Restricted': 'bg-violet-500/10 text-violet-400 border-violet-500/30',
        'Mil-Spec Grade': 'bg-blue-500/10 text-blue-400 border-blue-500/30',
        'Industrial Grade': 'bg-sky-500/10 text-sky-400 border-sky-500/30',
        'Consumer Grade': 'bg-zinc-500/10 text-zinc-400 border-zinc-500/30',
    };

    return styles[rarity] || 'bg-zinc-500/10 text-zinc-400 border-zinc-500/30';
}
function StatCard({ label, value, icon: Icon }) {
    return (
        <div className="sb-market-detail-stat rounded-2xl border sv-border sv-surface p-5">
            <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider sv-muted">
                    {label}
                </p>
                <div className="sb-market-detail-stat-icon rounded-xl p-2">
                    <Icon size={17} />
                </div>
            </div>
            <p className="mt-3 text-lg font-bold sv-text">
                {value}
            </p>
        </div>
    );
}


export default function Show({ game = 'cs2', item, history = [], watchlist }) {
    const [targetPrice, setTargetPrice] = useState(
        watchlist.target_price ?? ''
    );
const [historyPeriod, setHistoryPeriod] = useState('all');
    const { currency, formatMoney } = useCurrency(item.currency || 'DKK');

    const saveTargetPrice = (event) => {
        event.preventDefault();

        router.put(
            `/${game}/watchlist/${item.id}`,
            {
                target_price: targetPrice === '' ? null : targetPrice,
            },
            { preserveScroll: true }
        );
    };

    const clearTargetPrice = () => {
        setTargetPrice('');

        router.put(
            `/${game}/watchlist/${item.id}`,
            { target_price: null },
            { preserveScroll: true }
        );
    };
const chartData = useMemo(() => history.map((record) => ({
    date: new Date(record.date).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
    }),
    timestamp: new Date(record.date).getTime(),
    price: Number(record.price),
})), [history]);

const filteredChartData = useMemo(() => chartData.filter((record) => {
    if (historyPeriod === 'all') return true;

    const days = historyPeriod === '7d' ? 7 : 30;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

    return record.timestamp >= cutoff;
}), [chartData, historyPeriod]);

const priceStats = useMemo(() => {
    const prices = filteredChartData.map((record) => record.price);
    if (prices.length === 0) return null;

    return {
        highest: Math.max(...prices),
        lowest: Math.min(...prices),
        average: prices.reduce((sum, price) => sum + price, 0) / prices.length,
    };
}, [filteredChartData]);

const prediction = useMemo(() => {
    if (filteredChartData.length < 2) return null;

    const firstPrice = filteredChartData[0].price;
    const latestPrice = filteredChartData[filteredChartData.length - 1].price;
    if (firstPrice <= 0) return null;

    const change = ((latestPrice - firstPrice) / firstPrice) * 100;

    return {
        change,
        direction: change > 2 ? 'Rising' : change < -2 ? 'Falling' : 'Stable',
    };
}, [filteredChartData]);

const priceMovement = useMemo(() => {
    if (chartData.length < 2) return null;

    const firstPrice = chartData[0].price;
    const latestPrice = chartData[chartData.length - 1].price;
    if (firstPrice <= 0) return null;

    const change = ((latestPrice - firstPrice) / firstPrice) * 100;

    return {
        change,
        increased: change > 0,
        decreased: change < 0,
    };
}, [chartData]);

    const saveToWatchlist = () => {
        if (watchlist.saved) {
            router.delete(`/${game}/watchlist/${item.id}`);
        } else {
            router.post(`/${game}/market/${item.id}/watchlist`);
        }
    };

    return (
        <AppLayout title="Skin Details">
            <Head title={`${item.name} - SkinBuddy`} />

            <div className="sb-market-detail sb-market-show mx-auto max-w-7xl space-y-7">
                <Link
                    href={`/${game}/market`}
                    className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
                >
                    <ArrowLeft size={16} />
                    Back to Market Explorer
                </Link>

                <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
                    <div className="sb-market-item-panel relative overflow-hidden rounded-3xl border sv-border sv-surface p-6 sm:p-7 shadow-xl">
                        <div className="sb-market-item-art flex min-h-[300px] items-center justify-center rounded-2xl p-6">
                            {item.image_url ? (
                                <img
                                    src={item.image_url}
                                    alt={item.name}
                                    className="max-h-64 max-w-full object-contain" loading="eager" decoding="async"
                                />
                            ) : (
                                <Package size={80} className="text-zinc-700" />
                            )}
                        </div>

                        <div className="mt-6">
                            <p className="sb-market-item-category text-xs uppercase tracking-widest">
                                {item.weapon_name || 'CS2 Market Item'}
                            </p>
                            <h1 className="sb-market-item-title mt-2 text-2xl font-bold">
                                {item.name}
                            </h1>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-400">
        {item.exterior || 'Exterior unavailable'}
    </span>

    {item.rarity && (
        <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${getRarityStyle(item.rarity)}`}
        >
            {item.rarity}
        </span>
    )}
</div>
                        </div>

                        <button
                            onClick={saveToWatchlist}
                            className="sb-market-watch-button mt-6 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition"
                        >
                            {watchlist.saved ? (
                                <>
                                    <BookmarkCheck size={17} />
                                    Remove from Watchlist
                                </>
                            ) : (
                                <>
                                    <Bookmark size={17} />
                                    Add to Watchlist
                                </>
                            )}
                        </button>

                        <Link
                            href={`/${game}/watchlist`}
                            className="mt-3 block text-center text-xs text-zinc-500 hover:text-white"
                        >
                            View my watchlist
                        </Link>
                    </div>

                    <div className="space-y-6">
                        <div className="sb-market-price-panel relative overflow-hidden rounded-3xl border sv-border sv-surface p-6 sm:p-7 shadow-xl">
                            <p className="sb-market-kicker">
                                Lowest listed price
                            </p>
                            <p className="sb-market-current-price mt-3 text-4xl font-bold">
                                {formatMoney(item.price)}
                            </p>
                            {priceMovement && (
    <div
        className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
            priceMovement.increased
                ? 'bg-emerald-500/10 text-emerald-400'
                : priceMovement.decreased
                    ? 'bg-rose-500/10 text-rose-400'
                    : 'bg-zinc-500/10 text-zinc-400'
        }`}
    >
        <TrendingUp
            size={14}
            className={priceMovement.decreased ? 'rotate-180' : ''}
        />
        {priceMovement.change > 0 ? '+' : ''}
        {priceMovement.change.toFixed(2)}% since first recorded price
    </div>
)}
                            <p className="mt-2 text-xs text-zinc-500">
                                Displayed in {currency} · indicative listing price, not guaranteed sale proceeds
                            </p>
                            <div className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
                                <Clock size={14} />
                                Last updated:{' '}
                                {item.last_updated
                                    ? new Date(item.last_updated).toLocaleString()
                                    : 'Unavailable'}
                            </div>
                        </div>

                        <div className="sb-market-target-panel rounded-3xl border sv-border sv-surface p-6">
                            <div className="flex items-center gap-3">
                                <Target size={20} className="text-emerald-400" />
                                <div>
                                    <h2 className="font-semibold text-white">
                                        Target Price Alert
                                    </h2>
                                    <p className="text-xs text-zinc-500">
                                        Get notified when the price reaches your target.
                                    </p>
                                </div>
                            </div>

                            {watchlist.saved ? (
                                <form onSubmit={saveTargetPrice} className="mt-5">
                                    <label className="mb-2 block text-xs text-zinc-400">
                                        Target price ({item.currency})
                                    </label>

                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={targetPrice}
                                        onChange={(event) =>
                                            setTargetPrice(event.target.value)
                                        }
                                        placeholder="Enter target price"
                                        className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-emerald-500"
                                    />

                                    <div className="mt-4 flex gap-3">
                                        <button
                                            type="submit"
                                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-black hover:bg-emerald-400"
                                        >
                                            <Save size={16} />
                                            Save Target
                                        </button>

                                        {watchlist.target_price && (
                                            <button
                                                type="button"
                                                onClick={clearTargetPrice}
                                                className="rounded-xl border border-white/10 px-4 py-3 text-sm text-zinc-400 hover:bg-white/5"
                                            >
                                                Clear
                                            </button>
                                        )}
                                    </div>

                                    {watchlist.target_price && (
                                        <p className="mt-3 text-xs text-emerald-400">
                                            Current target:{' '}
                                            {formatMoney(watchlist.target_price)}
                                        </p>
                                    )}
                                </form>
                            ) : (
                                <p className="mt-4 text-sm text-zinc-500">
                                    Add this skin to your watchlist first to configure a target-price alert.
                                </p>
                            )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <StatCard
                                label="Available listings"
                                value={
                                    item.quantity !== null
                                        ? Number(item.quantity).toLocaleString()
                                        : 'Unavailable'
                                }
                                icon={Package}
                            />
                            <StatCard
                                label="Market source"
                                value={item.source || 'Unavailable'}
                                icon={BarChart3}
                            />
                            <StatCard
                                label="Exterior"
                                value={item.exterior || 'Unknown'}
                                icon={Target}
                            />
                            <StatCard
                                label="Rarity"
                                value={item.rarity || 'Unknown'}
                                icon={TrendingUp}
                            />
                        </div>
                    </div>
                </div>

                <section className="sb-market-history-panel rounded-3xl border sv-border sv-surface p-6 shadow-xl">
                    <div className="mb-6">
                        <h2 className="text-lg font-bold sv-text">
                            Price history
                        </h2>


                        <p className="mt-1 text-sm text-zinc-500">
                            Recorded lowest listed price · {currency}
                        </p>
                        <div className="mt-4 flex gap-2">
    {[
        { label: '7D', value: '7d' },
        { label: '30D', value: '30d' },
        { label: 'All', value: 'all' },
    ].map((period) => (
        <button
            key={period.value}
            onClick={() => setHistoryPeriod(period.value)}
            className={`sb-market-period-button rounded-lg px-4 py-2 text-xs font-semibold transition ${
                historyPeriod === period.value ? 'is-active' : ''
            }`}
        >
            {period.label}
        </button>
    ))}
</div>
                    </div>

                    {priceStats && (
    <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
            label="Highest price"
            value={formatMoney(priceStats.highest)}
            icon={TrendingUp}
        />
        <StatCard
            label="Lowest price"
            value={formatMoney(priceStats.lowest)}
            icon={TrendingUp}
        />
        <StatCard
            label="Average price"
            value={formatMoney(priceStats.average)}
            icon={BarChart3}
        />
    </div>
)}
{prediction && (
    <div className={`mb-6 rounded-2xl border p-5 ${
        prediction.direction === 'Rising'
            ? 'border-emerald-500/30 bg-emerald-500/5'
            : prediction.direction === 'Falling'
                ? 'border-rose-500/30 bg-rose-500/5'
                : 'border-zinc-500/30 bg-zinc-500/5'
    }`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Historical direction
                </p>
                <h3 className="mt-2 text-xl font-bold text-white">
                    {prediction.direction}
                </h3>
                <p className="mt-1 text-sm text-zinc-400">
                    Calculated from the first and latest recorded prices in this period.
                </p>
            </div>

            <div className="text-right">
                <p className="text-2xl font-bold text-white">
                    {prediction.change > 0 ? '+' : ''}
                    {prediction.change.toFixed(2)}%
                </p>
                <p className="text-xs text-zinc-500">
                    Historical price change
                </p>
            </div>
        </div>

        <p className="mt-4 border-t border-white/10 pt-3 text-xs text-zinc-500">
            This describes the selected historical period. It is not a forecast of future prices.
        </p>
    </div>
)}
                    

                   {filteredChartData.length > 1 ? (
                        <div className="h-80">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={filteredChartData}>
                                    <defs>
                                        <linearGradient
                                            id="marketPriceGradient"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >
                                            <stop
                                                offset="0%"
                                                stopColor="var(--sv-accent)"
                                                stopOpacity={0.3}
                                            />
                                            <stop
                                                offset="100%"
                                                stopColor="var(--sv-accent)"
                                                stopOpacity={0}
                                            />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid
                                        stroke="var(--sv-chart-grid)"
                                        vertical={false}
                                    />
                                    <XAxis
                                        dataKey="date"
                                        stroke="var(--sv-muted)"
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        stroke="var(--sv-muted)"
                                        tickLine={false}
                                        axisLine={false}
                                        width={90}
                                        tickFormatter={(value) =>
                                            formatMoney(value)
                                        }
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            background: 'var(--sv-surface)',
                                            border: '1px solid var(--sv-border-strong)',
                                            color: 'var(--sv-text)',
                                            borderRadius: 12,
                                        }}
                                        formatter={(value) => [
                                            formatMoney(value),
                                            'Price',
                                        ]}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="price"
                                        stroke="var(--sv-accent)"
                                        strokeWidth={2}
                                        fill="url(#marketPriceGradient)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="flex min-h-64 flex-col items-center justify-center text-center">
                            <BarChart3 size={35} className="text-zinc-700" />
                            <p className="mt-4 font-medium text-zinc-300">
                                Not enough price history yet
                            </p>
                            <p className="mt-2 max-w-sm text-sm text-zinc-500">
                                Price history will become available as daily
                                market snapshots accumulate.
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
