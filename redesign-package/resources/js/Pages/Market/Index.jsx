import React, { useMemo, useState, useRef } from 'react';
import useCurrency from '@/hooks/useCurrency';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { confirmAction } from '@/lib/appSettings';
import {
    Search,
    SlidersHorizontal,
    ArrowUpDown,
    TrendingUp,
    TrendingDown,
    ChevronLeft,
    ChevronRight,
    Store,
    Bookmark,
    BookmarkCheck,
    Target,
    Activity,
    BarChart3,
    Scale,
    X,
} from 'lucide-react';


function FilterSelect({ label, value, options, onChange }) {
    return (
        <label className="block">
            <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                {label}
            </span>
            <select
                value={value || ''}
                onChange={(event) => onChange(event.target.value)}
                className="w-full rounded-xl border border-white/[0.09] bg-[#0c1020] px-3 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/10"
            >
                <option value="">All {label.toLowerCase()}</option>
                {options.map((option) => (
                    <option key={option} value={option}>
                        {option}
                    </option>
                ))}
            </select>
        </label>
    );
}

function PriceChange({ current, previous }) {
    const currentValue = Number(current);
    const previousValue = Number(previous);

    if (
        current === null ||
        current === undefined ||
        previous === null ||
        previous === undefined ||
        !Number.isFinite(currentValue) ||
        !Number.isFinite(previousValue) ||
        currentValue <= 0 ||
        previousValue <= 0
    ) {
        return <span className="text-sm sv-muted">—</span>;
    }

    const change = ((currentValue - previousValue) / previousValue) * 100;

    if (!Number.isFinite(change)) {
        return <span className="text-sm sv-muted">—</span>;
    }

    const positive = change > 0;
    const negative = change < 0;

    const color = positive
        ? 'sv-positive'
        : negative
            ? 'sv-negative'
            : 'sv-muted';

    const Icon = positive
        ? TrendingUp
        : negative
            ? TrendingDown
            : null;

    return (
        <span className={`inline-flex items-center gap-1 text-sm font-medium tabular-nums ${color}`}>
            {Icon && <Icon size={14} />}
            {change > 0 ? '+' : ''}{change.toFixed(2)}%
        </span>
    );
}


function MarketMovementSection({ title, items = [], type, formatMoney, game }) {
    const scrollRef = useRef(null);
    const isGainer = type === 'gainer';
    const Icon = isGainer ? TrendingUp : TrendingDown;

    const accent = isGainer ? 'text-emerald-400' : 'text-red-400';
    const badge = isGainer
        ? 'bg-emerald-500/10 text-emerald-400'
        : 'bg-red-500/10 text-red-400';



    return (
        <section className={`relative overflow-hidden rounded-2xl border p-5 shadow-xl shadow-black/10 sm:p-6 ${isGainer ? 'border-emerald-400/[0.12] bg-gradient-to-br from-emerald-500/[0.06] via-[#111321] to-[#0e111d]' : 'border-rose-400/[0.12] bg-gradient-to-br from-rose-500/[0.06] via-[#111321] to-[#0e111d]'}`}>
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                <div className="flex items-center gap-3">
                    <div className={`rounded-xl p-2 ${badge}`}>
                        <Icon size={19} />
                    </div>
                    <div>
                        <h2 className={`font-semibold ${accent}`}>
                            {title}
                        </h2>
                        <p className="mt-1 text-xs text-zinc-500">
                            24-hour price movement
                        </p>
                    </div>
                </div>

                <span className="text-xs text-zinc-500">
                    Top {Math.min(items.length, 5)}
                </span>
            </div>

            {items.length > 0 ? (
                <div className="relative px-5 py-5">
                    

                    <div
                        ref={scrollRef}
                        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                        {items.slice(0, 5).map((item) => (
                            <Link
                                key={item.id}
                                href={`/${game}/market/${item.id}`}
                                className="group w-[245px] min-w-[245px] snap-start rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1a1d30] to-[#111321] p-4 shadow-lg shadow-black/10 transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/30 hover:shadow-xl hover:shadow-violet-950/15"
                            >
                                <div className="relative mb-3 flex h-28 items-center justify-center overflow-hidden rounded-xl border border-white/[0.05] bg-gradient-to-br from-[#0b1020] to-[#15172a] p-3">
                                    {item.image_url ? (
                                        <img
                                            src={item.image_url}
                                            alt={item.market_hash_name}
                                            loading="lazy"
                                            decoding="async"
                                            className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.35)] transition duration-500 group-hover:scale-110"
                                        />
                                    ) : (
                                        <Store size={26} className="text-zinc-700" />
                                    )}
                                </div>

                                <p className="min-h-10 text-sm font-semibold leading-5 text-zinc-200 line-clamp-2">
                                    {item.market_hash_name}
                                </p>

                                <div className="mt-3 flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                                            Current price
                                        </p>
                                        <p className="mt-1 truncate text-sm font-bold text-white">
                                            {formatMoney(
    item.current_price_dkk ?? item.current_price,
    'DKK'
)}
                                        </p>
                                    </div>

                                    <span className={`shrink-0 rounded-lg px-2.5 py-2 text-xs font-bold tabular-nums ${badge}`}>
                                        {Number(item.change_percent) > 0 ? '+' : ''}
                                        {Number(item.change_percent).toFixed(2)}%
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>

                    
                </div>
            ) : (
                <div className="px-5 py-10 text-center">
                    <Icon size={24} className={`mx-auto mb-3 ${accent}`} />
                    <p className="text-sm text-zinc-400">
                        No price movements available yet.
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                        Historical data will appear after at least 24 hours of price tracking.
                    </p>
                </div>
            )}
        </section>
    );
}


function ForecastCarousel({ title, predictions = [], formatMoney }) {
    const scrollRef = useRef(null);

    const scroll = (direction) => {
        if (scrollRef.current) {
            scrollRef.current.scrollBy({
                left: direction * 320,
                behavior: 'smooth',
            });
        }
    };

    return (
        <div className="border-b border-white/5 last:border-0">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                <div>
                    <h3 className="font-semibold text-violet-300">
                        {title}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-500">
                        Statistical price outlook based on historical data
                    </p>
                </div>

                <span className="text-xs text-zinc-500">
                    {predictions.length} forecasts
                </span>
            </div>

            {predictions.length > 0 ? (
                <div className="relative px-5 py-5">
                    <button
                        type="button"
                        onClick={() => scroll(-1)}
                        className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-[#20223a]/95 text-white shadow-lg backdrop-blur transition hover:border-violet-400/40 hover:bg-violet-600"
                        aria-label="Scroll forecasts left"
                    >
                        <ChevronLeft size={20} />
                    </button>

                    <div
    ref={scrollRef}
    className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
>
                        {predictions.slice(0, 100).map((prediction) => {
                            const buyPrice = Number(prediction.buy_price || 0);
                            const expectedPrice = Number(prediction.expected_sell_price || 0);

                            const change = buyPrice > 0
                                ? ((expectedPrice - buyPrice) / buyPrice) * 100
                                : null;

                            return (
                                <div
                                    key={prediction.id}
                                 className="group w-[245px] min-w-[245px] snap-start rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1a1d30] to-[#111321] p-4 shadow-lg shadow-black/10 transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/30 hover:shadow-xl hover:shadow-violet-950/15"
                                >
                                    <div className="relative mb-3 flex h-28 items-center justify-center overflow-hidden rounded-xl border border-white/[0.05] bg-gradient-to-br from-[#0b1020] to-[#15172a] p-3">
                                        {prediction.market_item?.image_url ? (
                                            <img
                                                src={prediction.market_item.image_url}
                                                alt={prediction.market_item.market_hash_name || 'CS2 skin'}
                                                loading="lazy"
                                                decoding="async"
                                                className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.35)] transition duration-500 group-hover:scale-110"
                                            />
                                        ) : (
                                            <Store size={26} className="text-zinc-700" />
                                        )}
                                    </div>

                                    <p className="min-h-10 text-sm font-semibold leading-5 text-zinc-200 line-clamp-2">
                                        {prediction.market_item?.market_hash_name || 'Unknown skin'}
                                    </p>

                                    <p className="mt-1 text-xs text-zinc-500">
                                        {prediction.market_item?.weapon_name || 'CS2 item'}
                                        {prediction.market_item?.exterior
                                            ? ` · ${prediction.market_item.exterior}`
                                            : ''}
                                    </p>

                                    <div className="mb-3 mt-3">
                                        <span className="rounded-lg bg-violet-500/10 px-2 py-1 text-[10px] font-medium text-violet-300">
                                            {Number(prediction.confidence_score || 0)}/100 data score
                                        </span>
                                    </div>

                                    <div className="rounded-xl border border-white/[0.07] bg-[#0b0e1b] p-3">
                                        <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                                            Current reference
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-zinc-300">
                                            {formatMoney(buyPrice, 'DKK')}
                                        </p>

                                        <div className="mt-3 border-t border-white/5 pt-3">
                                            <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                                                Expected price
                                            </p>
                                            <p className="mt-1 text-xl font-bold text-white">
                                                {formatMoney(expectedPrice, 'DKK')}
                                            </p>

                                            {change !== null && (
                                                <p className={`mt-1 text-sm font-semibold ${
                                                    change > 0
                                                        ? 'text-emerald-400'
                                                        : change < 0
                                                            ? 'text-red-400'
                                                            : 'text-zinc-400'
                                                }`}>
                                                    {change >= 0 ? '+' : ''}{change.toFixed(2)}%
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-3 grid grid-cols-2 gap-2">
                                        <div className="rounded-lg bg-red-500/5 p-2">
                                            <p className="text-[10px] text-zinc-500">
                                                Conservative
                                            </p>
                                            <p className="mt-1 text-xs font-semibold text-red-300">
                                                {formatMoney(prediction.conservative_sell_price, 'DKK')}
                                            </p>
                                        </div>

                                        <div className="rounded-lg bg-emerald-500/5 p-2">
                                            <p className="text-[10px] text-zinc-500">
                                                Optimistic
                                            </p>
                                            <p className="mt-1 text-xs font-semibold text-emerald-300">
                                                {formatMoney(prediction.optimistic_sell_price, 'DKK')}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={() => scroll(1)}
                        className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-[#20223a]/95 text-white shadow-lg backdrop-blur transition hover:border-violet-400/40 hover:bg-violet-600"
                        aria-label="Scroll forecasts right"
                    >
                        <ChevronRight size={20} />
                    </button>
                </div>
            ) : (
                <div className="px-5 py-10 text-center">
                    <Activity size={24} className="mx-auto mb-3 text-violet-400" />
                    <p className="text-sm text-zinc-400">
                        No eligible forecasts yet.
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                        More verified price history or generated predictions are needed.
                    </p>
                </div>
            )}
        </div>
    );
}

function TrendBadge({ trend }) {
    const styles = {
        recovering: 'bg-emerald-500/10 text-emerald-400',
        stable: 'bg-blue-500/10 text-blue-400',
        falling: 'bg-red-500/10 text-red-400',
        insufficient_data: 'bg-zinc-500/10 text-zinc-400',
    };

    const labels = {
        recovering: 'Recovering',
        stable: 'Stable',
        falling: 'Falling',
        insufficient_data: 'Limited data',
    };

    const icons = {
        recovering: TrendingUp,
        stable: Activity,
        falling: TrendingDown,
        insufficient_data: BarChart3,
    };

    const Icon = icons[trend] || Activity;

    return (
        <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium ${styles[trend] || styles.insufficient_data}`}>
            <Icon size={12} />
            {labels[trend] || 'Unknown'}
        </span>
    );
}

function ConfidenceBadge({ confidence }) {
    const styles = {
        high: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400',
        medium: 'border-amber-500/20 bg-amber-500/10 text-amber-400',
        low: 'border-zinc-500/20 bg-zinc-500/10 text-zinc-400',
    };

    const labels = {
        high: 'High confidence',
        medium: 'Medium confidence',
        low: 'Low confidence',
    };

    return (
        <span className={`rounded-lg border px-2 py-1 text-[10px] font-medium ${styles[confidence] || styles.low}`}>
            {labels[confidence] || 'Low confidence'}
        </span>
    );
}

function ScoreRow({ label, score, maximum, description }) {
    const percentage = Math.min(100, Math.max(0, (Number(score || 0) / maximum) * 100));

    return (
        <div>
            <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-400">{label}</span>
                <span className="text-[11px] font-semibold tabular-nums text-zinc-300">
                    {score}/{maximum}
                </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${percentage}%` }}
                />
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-zinc-600">
                {description}
            </p>
        </div>
    );
}

function OpportunityCard({ item, formatMoney, game }) {
    const rawScore = Number(item.opportunity_score || 0);
    const adjustedScore = Number(item.adjusted_opportunity_score ?? rawScore);

    const scoreColor = adjustedScore >= 75
        ? 'text-emerald-400'
        : adjustedScore >= 50
            ? 'text-amber-400'
            : 'text-zinc-400';

    return (
        <Link
            href={`/${game}/market/${item.id}`}
            className="group rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1a1d30] to-[#111321] p-4 shadow-lg shadow-black/10 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-400/25 hover:shadow-xl hover:shadow-emerald-950/15"
        >
            <div className="relative mb-3 flex h-28 items-center justify-center overflow-hidden rounded-xl border border-white/[0.05] bg-gradient-to-br from-[#0b1020] to-[#121b20] p-3">
                {item.image_url ? (
                    <img
                        src={item.image_url}
                        alt={item.market_hash_name}
                        loading="lazy"
                        decoding="async"
                        className="max-h-full max-w-full object-contain transition group-hover:scale-105"
                    />
                ) : (
                    <Store size={24} className="text-zinc-700" />
                )}
            </div>

            <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 truncate text-sm font-medium text-zinc-200 group-hover:text-emerald-400">
                    {item.market_hash_name}
                </p>

                <span className={`shrink-0 text-lg font-bold tabular-nums ${scoreColor}`}>
                    {adjustedScore}
                </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] uppercase tracking-wider text-zinc-600">
                    Adjusted score / 100
                </p>
                <ConfidenceBadge confidence={item.confidence} />
            </div>

            <div className="mt-2 flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.025] px-3 py-2">
                <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Original score
                </span>
                <span className="text-xs font-semibold tabular-nums text-zinc-300">
                    {rawScore}/100
                </span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-2">
                <div>
    <p className="text-[10px] uppercase text-zinc-500">Current price</p>
    <p className="mt-1 font-semibold text-emerald-400">
        {formatMoney(
            item.current_price_dkk ?? item.current_price,
            item.current_price_dkk !== null && item.current_price_dkk !== undefined
                ? 'DKK'
                : (item.currency || 'DKK')
        )}
    </p>
</div>

                  

                <span className="rounded-lg bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-400">
                    -{Number(item.discount_percent).toFixed(1)}%
                </span>
            </div>

<p className="mt-2 text-xs text-zinc-500">
    7-day average:{' '}
    {formatMoney(
        item.average_price_7d_dkk ?? item.average_price_7d,
        item.average_price_7d_dkk !== null && item.average_price_7d_dkk !== undefined
            ? 'DKK'
            : (item.currency || 'DKK')
    )}
</p>

            <div className="mt-3 border-t border-white/5 pt-3">
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Raw score breakdown
                </p>

                <div className="space-y-3">
                    <ScoreRow
                        label="Discount"
                        score={item.discount_score}
                        maximum={50}
                        description={`${Number(item.discount_percent).toFixed(1)}% below the seven-day average`}
                    />
                    <ScoreRow
                        label="Price trend"
                        score={item.trend_score}
                        maximum={30}
                        description={item.trend_note}
                    />
                    <ScoreRow
                        label="Listing liquidity"
                        score={item.liquidity_score}
                        maximum={20}
                        description={item.liquidity_note}
                    />
                </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3">
                <TrendBadge trend={item.price_trend} />
                <span className="text-[11px] text-zinc-500">
                    Liquidity: {item.liquidity}
                </span>
            </div>

            <div className="mt-2 rounded-lg bg-white/[0.025] p-2">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-zinc-500">
                        Confidence adjustment
                    </span>
                    <span className="text-[10px] font-semibold text-zinc-300">
                        {Math.round(Number(item.confidence_multiplier ?? 1) * 100)}%
                    </span>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-zinc-500">
                    {item.confidence_note}
                </p>
                <p className="mt-1 text-[10px] text-zinc-600">
                    Based on {item.snapshots_7d} historical snapshots
                </p>
            </div>

            {item.trend_change_percent !== null && item.trend_change_percent !== undefined && (
                <p className="mt-2 text-[10px] text-zinc-600">
                    Recent trend: {item.trend_change_percent > 0 ? '+' : ''}
                    {Number(item.trend_change_percent).toFixed(2)}%
                </p>
            )}
        </Link>
    );
}

export default function Index({
    game = 'cs2',
    skins,
    filters = {},
    weapons = [],
    exteriors = [],
    rarities = [],
    steamTypes = [],
    catalogueStats = {},
    gainers = [],
    losers = [],
       opportunities = [],
 shortTermPredictions = [],
    longTermPredictions = [],
    predictionAccuracy = {},
predictionHistory = [],
    watchlistIds = [],
    watchlistTargets = {},
}) {
    const { currency, formatMoney } = useCurrency();

    // Inertia props can be null when a controller has no data to return.
    // Normalize collection props once so filters and sorting always receive arrays.
    const safeFilters = filters && typeof filters === 'object' ? filters : {};
    const safeSkins = skins && typeof skins === 'object'
        ? { ...skins, data: Array.isArray(skins.data) ? skins.data : [] }
        : { data: [], total: 0, current_page: 1, last_page: 1, from: 0, to: 0, prev_page_url: null, next_page_url: null };
    const safeWeapons = Array.isArray(weapons) ? weapons : [];
    const safeExteriors = Array.isArray(exteriors) ? exteriors : [];
    const safeRarities = Array.isArray(rarities) ? rarities : [];
    const safeSteamTypes = Array.isArray(steamTypes) ? steamTypes : [];
    const safeGainers = Array.isArray(gainers) ? gainers : [];
    const safeLosers = Array.isArray(losers) ? losers : [];
    const safeOpportunities = Array.isArray(opportunities)
        ? opportunities.filter((item) => item && typeof item === 'object')
        : [];
    const safePredictionAccuracy = predictionAccuracy && typeof predictionAccuracy === 'object'
        ? predictionAccuracy
        : {};
    const safeShortTermPredictions = Array.isArray(shortTermPredictions) ? shortTermPredictions : [];
    const safeLongTermPredictions = Array.isArray(longTermPredictions) ? longTermPredictions : [];
    const safePredictionHistory = Array.isArray(predictionHistory) ? predictionHistory : [];
    const safeWatchlistIds = Array.isArray(watchlistIds) ? watchlistIds : [];
    const safeWatchlistTargets = watchlistTargets && typeof watchlistTargets === 'object' ? watchlistTargets : {};
    const safeCatalogueStats = catalogueStats && typeof catalogueStats === 'object' ? catalogueStats : {};
    const initialSort = typeof safeFilters.sort === 'string' && safeFilters.sort
        ? safeFilters.sort
        : 'name';
    const [search, setSearch] = useState(typeof safeFilters.search === 'string' ? safeFilters.search : '');
    const [weapon, setWeapon] = useState(typeof safeFilters.weapon === 'string' ? safeFilters.weapon : '');
    const [exterior, setExterior] = useState(typeof safeFilters.exterior === 'string' ? safeFilters.exterior : '');
    const [rarity, setRarity] = useState(typeof safeFilters.rarity === 'string' ? safeFilters.rarity : '');
    const [sort, setSort] = useState(initialSort);
    const [steamType, setSteamType] = useState(safeFilters.type || '');
    const [steamSort, setSteamSort] = useState(() => typeof safeFilters.sort === 'string' ? safeFilters.sort : 'popular');
    const [minimumDiscount, setMinimumDiscount] = useState('10');
    const [opportunityWeapon, setOpportunityWeapon] = useState('');
    const [opportunityRarity, setOpportunityRarity] = useState('');
    const [opportunitySort, setOpportunitySort] = useState('adjusted');
    const [comparisonItems, setComparisonItems] = useState([]);
    const [comparisonNotice, setComparisonNotice] = useState('');

    const marketUrl = game === 'steam'
        ? '/steam-community/market'
        : `/${game}/market`;

    const savedIds = safeWatchlistIds.map(Number);

    const toggleComparison = (skin) => {
        const selected = comparisonItems.some((item) => Number(item.id) === Number(skin.id));

        if (selected) {
            setComparisonItems((current) => current.filter((item) => Number(item.id) !== Number(skin.id)));
            setComparisonNotice('');
            return;
        }

        if (comparisonItems.length >= 3) {
            setComparisonNotice('Compare up to three items at a time.');
            return;
        }

        setComparisonItems((current) => [...current, skin]);
        setComparisonNotice('');
    };

    const toggleWatchlist = (skin) => {
        const isSaved = savedIds.includes(Number(skin.id));

        if (isSaved) {
            router.delete(`/${game}/watchlist/${skin.id}`, {
                preserveScroll: true,
            });
        } else {
            router.post(`/${game}/market/${skin.id}/watchlist`, {}, {
                preserveScroll: true,
            });
        }
    };

    const applyFilters = (updates = {}) => {
        router.get(
            marketUrl,
            {
                ...safeFilters,
                search,
                ...updates,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const resetFilters = () => {
        setSearch('');
        router.get(marketUrl, {}, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const opportunityWeapons = useMemo(
        () => [...new Set(safeOpportunities.map((item) => item.weapon_name).filter(Boolean))].sort(),
        [safeOpportunities]
    );

    const opportunityRarities = useMemo(
        () => [...new Set(safeOpportunities.map((item) => item.rarity).filter(Boolean))].sort(),
        [safeOpportunities]
    );

    const filteredOpportunities = useMemo(() => {
        let result = safeOpportunities.filter((item) => {
            return (
                Number(item.discount_percent) >= Number(minimumDiscount) &&
                (!opportunityWeapon || item.weapon_name === opportunityWeapon) &&
                (!opportunityRarity || item.rarity === opportunityRarity)
            );
        });

        if (opportunitySort === 'discount') {
            result.sort((a, b) => Number(b.discount_percent) - Number(a.discount_percent));
        } else if (opportunitySort === 'liquidity') {
            result.sort((a, b) =>
                Number(b.average_quantity_7d ?? b.quantity ?? 0) -
                Number(a.average_quantity_7d ?? a.quantity ?? 0)
            );
        } else if (opportunitySort === 'raw') {
            result.sort((a, b) => Number(b.opportunity_score) - Number(a.opportunity_score));
        } else {
            result.sort((a, b) =>
                Number(b.adjusted_opportunity_score ?? b.opportunity_score) -
                Number(a.adjusted_opportunity_score ?? a.opportunity_score)
            );
        }

        return result;
    }, [
        safeOpportunities,
        minimumDiscount,
        opportunityWeapon,
        opportunityRarity,
        opportunitySort,
    ]);

    return (
        <AppLayout>
            <Head title="Market Explorer" />

            <div className="sb-market-explorer min-h-screen sv-page sv-text">
    <div className="mx-auto max-w-[1680px] px-4 py-7 sm:px-6 lg:px-8 lg:py-10">

                    <header className="relative mb-7 overflow-hidden rounded-2xl border sv-border sv-surface">
                        <div className="flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
                            <div className="min-w-0">
                                <div className="mb-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] sv-accent">
                                    <Store size={14} />
                                    {game.toUpperCase()} / Market data
                                </div>
                                <h1 className="text-3xl font-semibold tracking-[-0.035em] sv-text sm:text-4xl">Market Explorer</h1>
                                <p className="mt-3 max-w-2xl text-sm leading-6 sv-muted">
                                    Explore {game === 'steam' ? 'Steam Community items' : game === 'cs2' ? 'CS2 skins' : game === 'rust' ? 'Rust items' : 'TF2 items'}, market prices and historical performance. Forecasts are shown separately from observed market data.
                                </p>
                            </div>
                            {game !== 'steam' && (
                                <Link
                                    href={`/${game}/watchlist`}
                                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-4 py-3 text-sm font-medium sv-text transition hover:border-[var(--sv-accent)] hover:bg-[var(--sv-accent-soft)]"
                                >
                                    <Bookmark size={16} />
                                    My Watchlist
                                    <span className="rounded-md bg-[var(--sv-accent-soft)] px-1.5 py-0.5 text-xs sv-accent">{savedIds.length}</span>
                                </Link>
                            )}
                        </div>
                        <div className="h-px bg-gradient-to-r from-[var(--sv-accent)]/50 via-[var(--sv-border)] to-transparent" />
                    </header>

                    <section className="sb-market-summary mb-8" aria-label="Market catalogue summary">
                        <div className="sb-market-summary-lead"><div><p className="sb-market-kicker">Market snapshot</p><h2>Know the market before you buy.</h2><p>Browse the priced catalogue, check recorded movement and save items worth following.</p></div><div className="sb-market-summary-note"><span className="sb-market-live-dot" /><span>Market data workspace</span></div></div>
                        <div className={`sb-market-stat-grid ${game === 'steam' ? 'sb-market-stat-grid-three' : ''}`}>
                            <div className="sb-market-stat"><span>Catalogue</span><strong>{Number(safeCatalogueStats.total || 0).toLocaleString('en-US')}</strong><small>Items in this game catalogue</small></div>
                            <div className="sb-market-stat"><span>Currently priced</span><strong>{Number(safeCatalogueStats.priced || 0).toLocaleString('en-US')}</strong><small>Items with a current market price</small></div>
                            <div className="sb-market-stat"><span>Tracked today</span><strong>{Number(safeCatalogueStats.history || 0).toLocaleString('en-US')}</strong><small>Items with a price snapshot today</small></div>
                            {game !== 'steam' && <div className="sb-market-stat sb-market-stat-accent"><span>Below 7-day average</span><strong>{safeOpportunities.length.toLocaleString('en-US')}</strong><small>At least 10% below their recorded average</small></div>}
                        </div>
                    </section>

                    {game !== 'steam' && (
                        <form onSubmit={(event) => { event.preventDefault(); applyFilters({ search, weapon, exterior, rarity, sort }); }} className="sb-market-filters mb-6">
                            <div className="sb-market-filter-heading"><div><p className="sb-market-kicker">Find an item</p><h2>Explore the catalogue</h2></div><span>{Number(safeSkins.total || 0).toLocaleString('en-US')} matching results</span></div>
                            <div className="sb-market-filter-grid">
                                <label className="sb-market-search"><span>Search by skin or item name</span><div className="sb-market-search-field"><Search size={18} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={game === 'cs2' ? 'Try AK-47 | Redline…' : 'Search the market catalogue…'} /></div></label>
                                <FilterSelect label="Weapon" value={weapon} options={safeWeapons} onChange={setWeapon} />
                                <FilterSelect label="Exterior" value={exterior} options={safeExteriors} onChange={setExterior} />
                                <FilterSelect label="Rarity" value={rarity} options={safeRarities} onChange={setRarity} />
                                <label className="sb-market-sort"><span>Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="name">Name</option><option value="price_low">Lowest price</option><option value="price_high">Highest price</option><option value="newest">Recently updated</option></select></label>
                            </div>
                            <div className="sb-market-filter-actions"><p>Price movement appears when historical snapshots are available.</p><div><button type="button" onClick={() => { setSearch(''); setWeapon(''); setExterior(''); setRarity(''); setSort('name'); resetFilters(); }}>Clear filters</button><button type="submit"><Search size={15} /> Apply filters</button></div></div>
                        </form>
                    )}

                    {game !== 'steam' && (
                    <div className="mb-5 space-y-4">
    <MarketMovementSection
    title="Biggest Gainers"
    items={safeGainers}
    type="gainer"
    formatMoney={formatMoney}
    game={game}
/>

<MarketMovementSection
    title="Biggest Losers"
    items={safeLosers}
    type="loser"
    formatMoney={formatMoney}
    game={game}
/>
</div>
                    )}

                    {game !== 'steam' && safeOpportunities.length > 0 && (
                        <section className="sb-deferred-section mb-7 rounded-2xl border sv-border sv-surface p-5 sm:p-6">
                            <div className="flex flex-col gap-4 border-b sv-border pb-5 lg:flex-row lg:items-end lg:justify-between">
                                <div>
                                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] sv-accent">
                                        <Target size={14} /> Research shortlist
                                    </div>
                                    <h2 className="mt-2 text-xl font-semibold sv-text">Below-average price candidates</h2>
                                    <p className="mt-1 max-w-2xl text-xs leading-5 sv-muted">
                                        Items priced below their recorded seven-day average, ranked using the existing trend and listing signals. A discount alone does not establish value or future performance.
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-2 text-[11px]">
                                    <span className="rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 sv-muted">
                                        {filteredOpportunities.length} matching candidates
                                    </span>
                                    <span className="rounded-lg border sv-border bg-[var(--sv-accent-soft)] px-3 py-2 sv-accent">
                                        {safeOpportunities.length} supplied by market analysis
                                    </span>
                                </div>
                            </div>

                            <div className="grid gap-3 border-b sv-border py-5 sm:grid-cols-2 xl:grid-cols-4">
                                <label className="block">
                                    <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wider sv-muted">Minimum discount</span>
                                    <select value={minimumDiscount} onChange={(event) => setMinimumDiscount(event.target.value)} className="w-full rounded-xl border sv-border bg-[var(--sv-page)] px-3 py-3 text-sm sv-text">
                                        <option value="0">Any discount</option>
                                        <option value="5">At least 5%</option>
                                        <option value="10">At least 10%</option>
                                        <option value="15">At least 15%</option>
                                        <option value="20">At least 20%</option>
                                        <option value="30">At least 30%</option>
                                    </select>
                                </label>
                                <FilterSelect label="Weapon" value={opportunityWeapon} options={opportunityWeapons} onChange={setOpportunityWeapon} />
                                <FilterSelect label="Rarity" value={opportunityRarity} options={opportunityRarities} onChange={setOpportunityRarity} />
                                <label className="block">
                                    <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wider sv-muted">Rank candidates by</span>
                                    <select value={opportunitySort} onChange={(event) => setOpportunitySort(event.target.value)} className="w-full rounded-xl border sv-border bg-[var(--sv-page)] px-3 py-3 text-sm sv-text">
                                        <option value="adjusted">Adjusted research score</option>
                                        <option value="discount">Largest discount</option>
                                        <option value="liquidity">Reported listing supply</option>
                                        <option value="raw">Raw research score</option>
                                    </select>
                                </label>
                            </div>

                            {filteredOpportunities.length > 0 ? (
                                <div className="grid gap-4 pt-5 md:grid-cols-2 xl:grid-cols-3">
                                    {filteredOpportunities.slice(0, 12).map((item) => (
                                        <OpportunityCard key={item.id} item={item} formatMoney={formatMoney} game={game} />
                                    ))}
                                </div>
                            ) : (
                                <div className="py-12 text-center">
                                    <Target size={26} className="mx-auto mb-3 sv-muted" />
                                    <h3 className="text-sm font-semibold sv-text">No candidates match these filters</h3>
                                    <p className="mt-2 text-xs sv-muted">Lower the minimum discount or clear the weapon and rarity filters to broaden the shortlist.</p>
                                    <button type="button" onClick={() => { setMinimumDiscount('10'); setOpportunityWeapon(''); setOpportunityRarity(''); setOpportunitySort('adjusted'); }} className="mt-4 rounded-lg border sv-border px-3 py-2 text-xs font-semibold sv-text transition hover:bg-[var(--sv-surface-hover)]">
                                        Reset shortlist filters
                                    </button>
                                </div>
                            )}
                            {filteredOpportunities.length > 12 && (
                                <p className="mt-4 border-t sv-border pt-4 text-center text-[11px] sv-muted">
                                    Showing the 12 highest-ranked matches. Refine the filters to narrow the research list.
                                </p>
                            )}
                        </section>
                    )}

                    {game !== 'steam' && (
                        <>
                    {/* Quantitative market forecasts */}
                    <section className="sb-deferred-section mb-6 overflow-hidden rounded-xl border border-violet-500/20 bg-[#0d1421]">
                        <div className="border-b border-white/10 px-5 py-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="font-semibold text-white">Quantitative Market Forecasts</h2>
                                    <p className="mt-1 text-xs text-zinc-500">
                                        Statistical price outlooks based on historical market data · Model quant-v2
                                    </p>
                                </div>
                                <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs text-violet-300">
                                    Experimental
                                </span>
                            </div>
                        </div>

<div className="divide-y divide-white/5">
<ForecastCarousel
    title="Short-term · 30 days"
    predictions={safeShortTermPredictions}
    formatMoney={formatMoney}
/>

<ForecastCarousel
    title="Long-term · 180 days"
    predictions={safeLongTermPredictions}
    formatMoney={formatMoney}
/>
</div>

                        <div className="border-t border-white/5 px-5 py-3 text-xs text-zinc-600">
                            Forecasts are experimental estimates, not guaranteed returns. Confidence scores measure data quality, not probability of success. Fees are not included.
                       </div>
                    </section>


                                        {/* Prediction tracking and accuracy */}
                    <section className="sb-deferred-section mb-6 overflow-hidden rounded-xl border border-violet-500/20 bg-[#0d1421]">
                        <div className="border-b border-white/10 px-5 py-4">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-violet-500/10 p-2 text-violet-300">
                                    <Activity size={19} />
                                </div>
                                <div>
                                    <h2 className="font-semibold text-white">
                                        Prediction Accuracy
                                    </h2>
                                    <p className="mt-1 text-xs text-zinc-500">
                                        Measured against actual recorded Skinport prices
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-4 p-5 md:grid-cols-3">
                            {[
                                { title: 'Overall', stats: safePredictionAccuracy.overall || {} },
                                { title: 'Short-term', stats: safePredictionAccuracy.shortTerm || {} },
                                { title: 'Long-term', stats: safePredictionAccuracy.longTerm || {} },
                            ].map(({ title, stats = {} }) => {
                                const hasData = Number(stats.evaluated || 0) > 0;

                                return (
                                    <div
                                        key={title}
                                        className="rounded-xl border border-white/[0.08] bg-[#0d1020] p-4"
                                    >
                                        <h3 className="text-sm font-semibold text-zinc-200">
                                            {title}
                                        </h3>

                                        <p className="mt-3 text-2xl font-bold tabular-nums text-violet-300">
                                            {hasData && Number.isFinite(Number(stats.directionalAccuracy))
                                                ? `${Number(stats.directionalAccuracy).toFixed(2)}%`
                                                : '—'}
                                        </p>
                                        <p className="mt-1 text-xs text-zinc-500">
                                            Directional accuracy
                                        </p>

                                        <div className="mt-4 flex justify-between border-t border-white/5 pt-3 text-xs">
                                            <span className="text-zinc-500">
                                                Average prediction error
                                            </span>
                                            <span className="font-semibold text-zinc-300">
                                                {hasData && Number.isFinite(Number(stats.averageError))
                                                    ? `${Number(stats.averageError).toFixed(2)}%`
                                                    : '—'}
                                            </span>
                                        </div>

                                        <div className="mt-2 flex justify-between text-xs">
                                            <span className="text-zinc-500">
                                                Evaluated forecasts
                                            </span>
                                            <span className="font-semibold text-zinc-300">
                                                {Number(stats.evaluated || 0)}
                                            </span>
                                        </div>

                                        {!hasData && (
                                            <p className="mt-3 text-xs text-amber-400">
                                                Not enough evaluated predictions yet.
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="border-t border-white/5 px-5 py-3 text-xs text-zinc-600">
                            Accuracy is calculated only from matured forecasts with valid actual prices. Historical performance does not guarantee future results.
                        </div>
                    
                    </section>

                    {/* Historical prediction performance */}
                    <section className="sb-deferred-section mb-6 overflow-hidden rounded-xl border border-violet-500/20 bg-[#0d1421]">
                        <div className="border-b border-white/10 px-5 py-4">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-violet-500/10 p-2 text-violet-300">
                                    <Activity size={19} />
                                </div>
                                <div>
                                    <h2 className="font-semibold text-white">
                                        Prediction Performance History
                                    </h2>
                                    <p className="mt-1 text-xs text-zinc-500">
                                        Actual outcomes compared with quant-v2 forecasts
                                    </p>
                                </div>
                            </div>
                        </div>

                        {safePredictionHistory.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[850px] text-left text-sm">
                                    <thead className="bg-white/[0.02] text-[10px] uppercase tracking-wider text-zinc-500">
                                        <tr>
                                            <th className="px-5 py-3">Skin</th>
                                            <th className="px-4 py-3">Horizon</th>
                                            <th className="px-4 py-3 text-right">Predicted</th>
                                            <th className="px-4 py-3 text-right">Actual</th>
                                            <th className="px-4 py-3 text-right">Expected move</th>
                                            <th className="px-4 py-3 text-right">Actual move</th>
                                            <th className="px-5 py-3 text-right">Result</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {safePredictionHistory.map((prediction) => {
                                            const sourceCurrency = prediction.currency || 'DKK';

                                            return (
                                                <tr
                                                    key={prediction.id}
                                                    className="transition hover:bg-white/[0.02]"
                                                >
                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center gap-3">
                                                            {prediction.image && (
                                                                <img
                                                                    src={prediction.image}
                                                                    alt=""
                                                                    loading="lazy"
                                                                    decoding="async"
                                                                    className="h-9 w-12 rounded-lg object-contain"
                                                                />
                                                            )}
                                                            <span className="max-w-[220px] truncate font-medium text-zinc-200">
                                                                {prediction.name}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 text-zinc-400">
                                                        {prediction.strategy === 'short_term'
                                                            ? 'Short-term'
                                                            : 'Long-term'}
                                                    </td>
                                                    <td className="px-4 py-4 text-right tabular-nums text-zinc-300">
                                                        {formatMoney(prediction.expectedPrice, currency)}
                                                    </td>
                                                    <td className="px-4 py-4 text-right tabular-nums font-semibold text-white">
                                                        {formatMoney(prediction.actualPrice, currency)}
                                                    </td>
                                                    <td className={`px-4 py-4 text-right tabular-nums ${
                                                        prediction.expectedChange >= 0
                                                            ? 'text-emerald-400'
                                                            : 'text-red-400'
                                                    }`}>
                                                        {prediction.expectedChange >= 0 ? '+' : ''}
                                                        {Number(prediction.expectedChange).toFixed(2)}%
                                                    </td>
                                                    <td className={`px-4 py-4 text-right tabular-nums ${
                                                        prediction.actualChange >= 0
                                                            ? 'text-emerald-400'
                                                            : 'text-red-400'
                                                    }`}>
                                                        {prediction.actualChange >= 0 ? '+' : ''}
                                                        {Number(prediction.actualChange).toFixed(2)}%
                                                    </td>
                                                    <td className="px-5 py-4 text-right">
                                                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                                            prediction.directionCorrect
                                                                ? 'bg-emerald-500/10 text-emerald-400'
                                                                : 'bg-red-500/10 text-red-400'
                                                        }`}>
                                                            {prediction.directionCorrect
                                                                ? 'Correct'
                                                                : 'Incorrect'}
                                                        </span>
                                                        <p className="mt-1 text-[10px] text-zinc-600">
                                                            {prediction.evaluatedAt || '—'}
                                                        </p>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="px-6 py-12 text-center">
                                <Activity size={28} className="mx-auto mb-3 text-zinc-700" />
                                <h3 className="font-medium text-zinc-300">
                                    No evaluated forecasts yet
                                </h3>
                                <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
                                    Completed predictions will appear here once their target dates arrive and actual prices are verified.
                                </p>
                            </div>
                        )}

                        <div className="border-t border-white/5 px-5 py-3 text-xs text-zinc-600">
                            Showing the latest 50 evaluated forecasts. Results measure direction, not guaranteed profitability.
                        </div>
                    </section>

                        </>
                    )}

                    {game === 'steam' && (
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                applyFilters({ type: steamType, sort: steamSort });
                            }}
                            className="mb-5 grid gap-3 rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#171a2b] to-[#111321] p-4 shadow-lg shadow-black/10 md:grid-cols-[2fr_1fr_1fr_auto]"
                        >
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search Steam Community items..."
                                className="w-full rounded-xl border border-white/[0.09] bg-[#0c1020] px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/10"
                            />

                            <select
                                value={steamType}
                                onChange={(event) => {
                                    setSteamType(event.target.value);
                                    applyFilters({ type: event.target.value, sort: steamSort });
                                }}
                                className="rounded-xl border border-white/[0.09] bg-[#0c1020] px-3 py-3 text-sm text-zinc-100 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/10"
                            >
                                <option value="">All item types</option>
                                {safeSteamTypes.map((type) => (
                                    <option key={type} value={type}>{type}</option>
                                ))}
                            </select>

                            <select
                                value={steamSort}
                                onChange={(event) => {
                                    setSteamSort(event.target.value);
                                    applyFilters({ type: steamType, sort: event.target.value });
                                }}
                                className="rounded-xl border border-white/[0.09] bg-[#0c1020] px-3 py-3 text-sm text-zinc-100 outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/10"
                            >
                                <option value="popular">Most popular</option>
                                <option value="price_low">Lowest price</option>
                                <option value="price_high">Highest price</option>
                                <option value="name">Name</option>
                            </select>

                            <div className="flex gap-2">
                                <button
                                    type="submit"
                                    className="rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-950/25 transition hover:brightness-110"
                                >
                                    Search
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSteamType('');
                                        setSteamSort('popular');
                                        resetFilters();
                                    }}
                                    className="rounded-xl border border-white/[0.09] px-4 py-3 text-sm font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.05]"
                                >
                                    Reset
                                </button>
                            </div>
                        </form>
                    )}
                    <div className="sb-market-results-heading mb-4 flex flex-wrap items-center justify-between gap-3">
    <div>
        <h2 className="text-base font-semibold text-white">{game === 'steam' ? 'Steam Community Market' : 'Available skins'}</h2>
        <p className="mt-1 text-xs text-zinc-500">
            {game === 'steam' ? 'Browse Steam Community items and lowest market prices.' : 'Browse prices, track movements and save skins to your watchlist.'}
        </p>
    </div>

    <span className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-xs tabular-nums text-zinc-400">
        Page {safeSkins.current_page} of {safeSkins.last_page}
    </span>
</div>

                    {game !== 'steam' && comparisonItems.length > 0 && (
                        <section className="sb-deferred-section sb-market-compare mb-6 rounded-2xl border p-5 sm:p-6" aria-label="Selected skin comparison">
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] sv-accent"><Scale size={14} /> Side-by-side research</div>
                                    <h2 className="mt-2 text-lg font-semibold sv-text">Compare selected skins</h2>
                                    <p className="mt-1 text-xs sv-muted">Compare current listing context and recorded price movement. This is not a buy or sell recommendation.</p>
                                </div>
                                <button type="button" onClick={() => { setComparisonItems([]); setComparisonNotice(''); }} className="sb-market-compare-clear">Clear comparison</button>
                            </div>
                            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                {comparisonItems.map((item) => {
                                    const currentPrice = item.current_price_dkk ?? item.current_price;
                                    const currentCurrency = item.current_price_dkk !== null && item.current_price_dkk !== undefined ? 'DKK' : (item.current_price_currency || 'DKK');
                                    return (
                                        <article key={item.id} className="sb-market-compare-card">
                                            <div className="flex items-start gap-3">
                                                <div className="sb-market-compare-art">
                                                    {item.image_url ? <img src={item.image_url} alt="" loading="lazy" decoding="async" /> : <Store size={20} />}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="line-clamp-2 text-sm font-semibold sv-text">{item.market_hash_name}</p>
                                                    <p className="mt-1 text-[11px] sv-muted">{item.weapon_name || 'Market item'} · {item.exterior || 'Unknown exterior'}</p>
                                                </div>
                                                <button type="button" onClick={() => { setComparisonItems((current) => current.filter((entry) => Number(entry.id) !== Number(item.id))); setComparisonNotice(''); }} className="sb-market-compare-remove" aria-label={`Remove ${item.market_hash_name} from comparison`}><X size={15} /></button>
                                            </div>
                                            <div className="mt-4 border-t sv-border pt-3">
                                                <p className="text-[10px] font-semibold uppercase tracking-wider sv-muted">Current listing price</p>
                                                <p className="mt-1 text-xl font-semibold tabular-nums sv-text">{currentPrice !== null && currentPrice !== undefined ? formatMoney(currentPrice, currentCurrency) : 'No price available'}</p>
                                            </div>
                                            <div className="mt-4 grid grid-cols-2 gap-3">
                                                <div><p className="text-[10px] sv-muted">24-hour move</p><div className="mt-1">{currentPrice !== null && currentPrice !== undefined ? <PriceChange current={item.current_price} previous={item.price_24h_ago} /> : <span className="text-xs sv-muted">—</span>}</div></div>
                                                <div><p className="text-[10px] sv-muted">7-day move</p><div className="mt-1">{currentPrice !== null && currentPrice !== undefined ? <PriceChange current={item.current_price} previous={item.price_7d_ago} /> : <span className="text-xs sv-muted">—</span>}</div></div>
                                                <div><p className="text-[10px] sv-muted">Rarity</p><p className="mt-1 text-xs sv-text">{item.rarity || '—'}</p></div>
                                                <div><p className="text-[10px] sv-muted">Listings</p><p className="mt-1 text-xs sv-text tabular-nums">{item.quantity !== null && item.quantity !== undefined ? Number(item.quantity).toLocaleString() : '—'}</p></div>
                                            </div>
                                            <Link href={`/${game}/market/${item.id}`} className="sb-market-compare-link mt-4 inline-flex items-center gap-1 text-xs font-semibold">Open item details <span aria-hidden="true">→</span></Link>
                                        </article>
                                    );
                                })}
                            </div>
                            {comparisonNotice && <p className="mt-3 text-xs sv-muted" role="status">{comparisonNotice}</p>}
                        </section>
                    )}

                   <div className="sb-market-results overflow-hidden rounded-2xl border sv-border sv-surface">
                        <div className={`hidden gap-4 border-b border-white/10 px-6 py-4 text-xs font-medium uppercase tracking-wider text-zinc-500 xl:grid ${game === 'steam' ? 'grid-cols-[minmax(0,2fr)_1fr_0.8fr_0.8fr_1fr]' : 'grid-cols-[minmax(0,2fr)_0.8fr_0.8fr_0.8fr_1fr_auto]'}`}>
                            <span>{game === 'steam' ? 'Item' : 'Skin'}</span>
                            <span>{game === 'steam' ? 'Type' : 'Exterior'}</span>
                            <span>{game === 'steam' ? 'Listings' : 'Rarity'}</span>
                            <span>{game === 'steam' ? 'Volume' : '24h / 7d change'}</span>
                            <span className="text-right">Market price</span>
                            {game !== 'steam' && <span>Actions</span>}
                        </div>

                        {safeSkins.data.length > 0 ? (
                            safeSkins.data.map((skin) => {
                                const isSaved = savedIds.includes(Number(skin.id));
                                const isCompared = comparisonItems.some((item) => Number(item.id) === Number(skin.id));
                                const hasTarget =
                                    safeWatchlistTargets[skin.id] !== null &&
                                    safeWatchlistTargets[skin.id] !== undefined;

                                return (
                                    <div
                                        key={skin.id}
                                       className={`grid gap-3 border-b border-white/[0.06] px-5 py-4 transition last:border-0 hover:bg-[#111b2b] xl:items-center xl:gap-4 xl:px-6 ${game === 'steam' ? 'xl:grid-cols-[minmax(0,2fr)_1fr_0.8fr_0.8fr_1fr]' : 'xl:grid-cols-[minmax(0,2fr)_0.8fr_0.8fr_0.8fr_1fr_auto]'}`}
                                    >
                                        <div className="flex min-w-0 items-center gap-4">
                                            <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] bg-gradient-to-br from-[#0b1020] to-[#17192b] p-2">
                                                {skin.image_url ? (
                                                    <img
                                                        src={skin.image_url}
                                                        alt={skin.market_hash_name}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="max-h-full max-w-full object-contain"
                                                    />
                                                ) : (
                                                    <Store size={20} className="text-zinc-700" />
                                                )}
                                            </div>

                                            {game === 'steam' ? (
                                                <a
                                                    href={`https://steamcommunity.com/market/listings/753/${encodeURIComponent(skin.market_hash_name)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="group min-w-0"
                                                >
                                                    <p className="truncate font-medium text-zinc-200 transition group-hover:text-emerald-400">{skin.market_hash_name}</p>
                                                    <p className="mt-1 text-xs text-zinc-500">{skin.weapon_name || 'Steam Community'}</p>
                                                </a>
                                            ) : (
                                            <Link
                                                href={`/${game}/market/${skin.id}`}
                                                className="group min-w-0"
                                            >
                                                <p className="truncate font-medium text-zinc-200 transition group-hover:text-emerald-400">
                                                    {skin.market_hash_name}
                                                </p>
                                                <p className="mt-1 text-xs text-zinc-500">
                                                    {skin.weapon_name || 'CS2 Item'}
                                                </p>

                                                {hasTarget && (
                                                    <span className="mt-2 inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-400">
                                                        Target Set: {formatMoney(safeWatchlistTargets[skin.id], 'DKK')}
                                                    </span>
                                                )}

                                                <p className="mt-1 text-[10px] text-emerald-500/70">
                                                    View skin details →
                                                </p>
                                            </Link>
                                            )}
                                        </div>

                                        <div>
    <span className="text-xs text-zinc-500 xl:hidden">{game === 'steam' ? 'Type: ' : 'Exterior: '}</span>
    <span className="text-sm text-zinc-300">
        {game === 'steam' ? (skin.rarity || 'Unknown') : (skin.exterior || 'Unknown')}
    </span>
</div>

<div>
    <span className="text-xs text-zinc-500 xl:hidden">{game === 'steam' ? 'Listings: ' : 'Rarity: '}</span>
    <span className="text-sm text-zinc-400">
        {game === 'steam' ? Number(skin.sell_listings || 0).toLocaleString() : (skin.rarity || 'Unknown')}
    </span>
</div>

<div className="flex items-center justify-between xl:block">
    <span className="text-xs text-zinc-500 xl:hidden">{game === 'steam' ? 'Volume' : 'Price movement'}</span>
    {game === 'steam' ? (
        <span className="text-sm text-zinc-300">{Number(skin.volume || 0).toLocaleString()}</span>
    ) : (
        <div className="flex gap-3 xl:flex-col xl:gap-1">
            <div>
                <span className="mr-1 text-[10px] text-zinc-600">24h</span>
                <PriceChange current={skin.current_price} previous={skin.price_24h_ago} />
            </div>
            <div>
                <span className="mr-1 text-[10px] text-zinc-600">7d</span>
                <PriceChange current={skin.current_price} previous={skin.price_7d_ago} />
            </div>
        </div>
    )}
</div>


                                        <div className="flex items-center justify-between xl:justify-end">
                                            <span className="text-xs text-zinc-500 xl:hidden">Market price</span>
                                            <div className="text-right">
                                                <p className="font-semibold tabular-nums text-emerald-400">
                                                    {formatMoney(
    skin.current_price_dkk ?? skin.current_price,
    skin.current_price_dkk !== null && skin.current_price_dkk !== undefined
        ? 'DKK'
        : (skin.current_price_currency || 'DKK')
)}
                                                </p>

                                               
                                                <p className="mt-1 text-[10px] text-zinc-600">{game === 'steam' ? 'Steam Community Market' : 'Skinport'}</p>
                                            </div>
                                        </div>

                                        {game !== 'steam' && (
                                        <div className="flex flex-wrap justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => toggleComparison(skin)}
                                                title={isCompared ? 'Remove from comparison' : 'Add to comparison'}
                                                aria-pressed={isCompared}
                                                className={`sb-market-compare-trigger ${isCompared ? 'is-selected' : ''}`}
                                            >
                                                <Scale size={15} />
                                                <span>{isCompared ? 'Comparing' : 'Compare'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => toggleWatchlist(skin)}
                                                title={isSaved ? 'Remove from watchlist' : 'Add to watchlist'}
                                                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                                                    isSaved
                                                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400'
                                                        : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-400'
                                                }`}
                                            >
                                                {isSaved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                                                <span className="xl:hidden">
                                                    {isSaved ? 'Saved' : 'Watch'}
                                                </span>
                                                <span className="hidden xl:inline">
                                                    {isSaved ? 'Saved' : 'Save'}
                                                </span>
                                            </button>
                                        </div>
                                        )}
                                    </div>
                                );
                            })
                        ) : (
                            <div className="px-6 py-20 text-center">
                                <Search size={30} className="mx-auto mb-4 text-zinc-700" />
                                <h3 className="font-medium">No skins found</h3>
                                <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
                                    Try changing your search or filters.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="mt-6 flex items-center justify-between">
                        <p className="text-xs text-zinc-500">
                            Showing {safeSkins.from || 0}–{safeSkins.to || 0} of {safeSkins.total}
                        </p>

                        <div className="flex gap-2">
                            <button
                                disabled={!safeSkins.prev_page_url}
                                onClick={() => router.get(safeSkins.prev_page_url)}
                                className="rounded-xl border border-white/[0.10] bg-white/[0.03] p-2.5 text-zinc-300 transition hover:border-violet-400/30 hover:bg-violet-500/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                <ChevronLeft size={18} />
                            </button>

                            <button
                                disabled={!safeSkins.next_page_url}
                                onClick={() => router.get(safeSkins.next_page_url)}
                                className="rounded-xl border border-white/[0.10] bg-white/[0.03] p-2.5 text-zinc-300 transition hover:border-violet-400/30 hover:bg-violet-500/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>

                    <p className="mt-8 text-center text-xs text-zinc-600">
                        Market prices are indicative Skinport listings. Historical comparisons require sufficient price snapshots.
                    </p>

                    <p className="mt-2 text-center text-[11px] text-zinc-600">
                        Rust item artwork and metadata provided by{' '}
                        <a
                            href="https://rust.wiki"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-zinc-400 underline decoration-zinc-600 underline-offset-2 hover:text-white"
                        >
                            Rust Wiki
                        </a>.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
