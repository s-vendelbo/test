import React, { useEffect, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import { Head, Link, router } from '@inertiajs/react';
import {
    Bookmark,
    Bell,
    ArrowLeft,
    ExternalLink,
    Trash2,
    TrendingUp,
    Target,
    Package,
    Save,
    X,
} from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import { confirmAction } from '@/lib/appSettings';

const formatPrice = (price, currency = 'DKK') => {
    if (price === null || price === undefined || price === '') {
        return '—';
    }

    return new Intl.NumberFormat('da-DK', {
        style: 'currency',
        currency,
        maximumFractionDigits: 2,
    }).format(Number(price));
};


export default function WatchlistIndex({
    game = 'cs2',
    watchlist,
    totalWatchlistValue = 0,
    unconvertedWatchlistItems = 0,
    watchlistValueComplete = true,
}) {
    const items = watchlist?.data ?? [];
    const { currency, exchangeRate, formatConverted } = useCurrency();

    const [sortBy, setSortBy] = useState('closest');

    const [targetPrices, setTargetPrices] = useState(() => {
        const initial = {};

        items.forEach((entry) => {
            initial[entry.market_item_id] = entry.target_price ?? '';
        });

        return initial;
    });

    const [savingId, setSavingId] = useState(null);

    const getCurrentPriceDkk = (entry) => {
        const price = entry.market_item?.current_price_dkk;

        return price === null || price === undefined
            ? null
            : Number(price);
    };

    const sortedItems = [...items].sort((a, b) => {
        const priceA = getCurrentPriceDkk(a);
        const priceB = getCurrentPriceDkk(b);

        const targetA = Number(a.target_price || 0);
        const targetB = Number(b.target_price || 0);

        if (sortBy === 'closest') {
            if (!targetA) return 1;
            if (!targetB) return -1;

            if (priceA === null) return 1;
            if (priceB === null) return -1;

            return Math.abs(priceA - targetA) -
                Math.abs(priceB - targetB);
        }

        if (sortBy === 'lowest') {
            if (priceA === null) return 1;
            if (priceB === null) return -1;

            return priceA - priceB;
        }

        if (sortBy === 'highest') {
            if (priceA === null) return 1;
            if (priceB === null) return -1;

            return priceB - priceA;
        }

        return 0;
    });

    const targetedItems = items.filter(
        (entry) =>
            entry.target_price !== null &&
            entry.target_price !== undefined &&
            Number(entry.target_price) > 0
    );

    const reachedTargets = targetedItems.filter((entry) => {
        const currentPrice = getCurrentPriceDkk(entry);

        return currentPrice !== null &&
            currentPrice > 0 &&
            currentPrice <= Number(entry.target_price);
    }).length;

    const removeItem = (marketItemId) => {
        if (!confirmAction('Remove this skin from your watchlist?')) {
            return;
        }

        router.delete(`/${game}/watchlist/${marketItemId}`, {
            preserveScroll: true,
        });
    };

    const saveTarget = (marketItemId) => {
        setSavingId(marketItemId);

        router.put(
            `/${game}/watchlist/${marketItemId}`,
            {
                target_price: targetPrices[marketItemId] === ''
                    ? null
                    : targetPrices[marketItemId],
            },
            {
                preserveScroll: true,
                onFinish: () => setSavingId(null),
            }
        );
    };

    const clearTarget = (marketItemId) => {
        setTargetPrices((previous) => ({
            ...previous,
            [marketItemId]: '',
        }));

        setSavingId(marketItemId);

        router.put(
            `/${game}/watchlist/${marketItemId}`,
            { target_price: null },
            {
                preserveScroll: true,
                onFinish: () => setSavingId(null),
            }
        );
    };

    return (
        <AppLayout>
            <Head title="Watchlist" />

            <div className="min-h-screen bg-transparent text-white">
                <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">

                    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <Link
                                href={`/${game}/market`}
                                className="mb-5 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-emerald-400"
                            >
                                <ArrowLeft size={16} />
                                Back to Market Explorer
                            </Link>

                            <div className="flex items-center gap-3">
                                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
                                    <Bookmark className="text-emerald-400" size={25} />
                                </div>

                                <div>
                                    <h1 className="text-3xl font-bold tracking-tight">
                                        My Watchlist
                                    </h1>
                                    <p className="mt-1 text-sm text-gray-400">
                                        Keep track of the CS2 skins you're watching.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-3">
                            <Link
                                href={`/${game}/market`}
                                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-400 transition hover:bg-emerald-500/20"
                            >
                                Explore Market
                                <ExternalLink size={16} />
                            </Link>

                            <Link
                                href={`/${game}/price-alerts`}
                                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-400 transition hover:bg-emerald-500/20"
                            >
                                <Bell size={16} />
                                Price Alerts
                            </Link>
                        </div>
                    </div>

                    <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                        <div className="rounded-2xl border border-white/10 bg-[#101816] p-5">
                            <div className="flex items-center gap-3">
                                <Bookmark size={19} className="text-emerald-400" />
                                <div>
                                    <p className="text-sm text-gray-400">Saved skins</p>
                                    <p className="mt-1 text-2xl font-bold">
                                        {watchlist?.total ?? items.length}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-[#101816] p-5">
                            <div className="flex items-center gap-3">
                                <TrendingUp size={19} className="text-emerald-400" />
                                <div>
                                    <p className="text-sm text-gray-400">Market tracking</p>
                                    <p className="mt-1 text-sm font-semibold text-white">
                                        Skinport market prices
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-[#101816] p-5">
                            <div className="flex items-center gap-3">
                                <Target size={19} className="text-emerald-400" />
                                <div>
                                    <p className="text-sm text-gray-400">Active targets</p>
                                    <p className="mt-1 text-2xl font-bold">
                                        {targetedItems.length}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-[#101816] p-5">
                            <div className="flex items-center gap-3">
                                <TrendingUp size={19} className="text-emerald-400" />
                                <div>
                                    <p className="text-sm text-gray-400">Targets reached</p>
                                    <p className="mt-1 text-2xl font-bold text-emerald-400">
                                        {reachedTargets}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-[#101816] p-5">
                            <div className="flex items-center gap-3">
                                <Package size={19} className="text-emerald-400" />
                                <div>
                                    <p className="text-sm text-gray-400">
                                        Total watchlist value
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-white">
                                        {formatConverted(totalWatchlistValue)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {!watchlistValueComplete && (
                        <div className="mb-6 rounded-xl border border-amber-500/20 bg-amber-500/5 px-5 py-4">
                            <p className="text-sm font-semibold text-amber-400">
                                Some prices couldn't be converted
                            </p>
                            <p className="mt-1 text-xs text-gray-400">
                                {unconvertedWatchlistItems} watchlist item(s) are excluded
                                from the total because their price or currency conversion
                                is unavailable.
                            </p>
                        </div>
                    )}

                    {items.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-[#101816] px-6 py-20 text-center">
                            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10">
                                <Package size={30} className="text-emerald-400" />
                            </div>

                            <h2 className="text-xl font-bold">
                                Your watchlist is empty
                            </h2>

                            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-400">
                                Save interesting CS2 skins from the Market Explorer
                                and keep an eye on their prices here.
                            </p>

                            <Link
                                href={`/${game}/market`}
                                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-emerald-400"
                            >
                                Explore skins
                                <ExternalLink size={16} />
                            </Link>
                        </div>
                    ) : (
                        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101816]">
                            <div className="border-b border-white/10 px-5 py-4">
                                <h2 className="font-semibold">Tracked skins</h2>
                                <p className="mt-1 text-xs text-gray-500">
                                    Monitor market prices and set your own target prices in {currency}.
                                </p>
                            </div>

                            <div className="divide-y divide-white/5">
                                <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
                                    <p className="text-xs text-gray-500">
                                        Sort buying opportunities
                                    </p>

                                    <select
                                        value={sortBy}
                                        onChange={(event) => setSortBy(event.target.value)}
                                        className="rounded-lg border border-white/10 bg-[#080d0c] px-3 py-2 text-xs text-white"
                                    >
                                        <option value="closest">Closest to target</option>
                                        <option value="lowest">Lowest price</option>
                                        <option value="highest">Highest price</option>
                                    </select>
                                </div>

                                {sortedItems.map((entry) => {
                                    const skin = entry.market_item;

                                    if (!skin) return null;

                                    const currentTarget = targetPrices[skin.id] ?? '';
                                    const isSaving = savingId === skin.id;
                                    const currentPrice = getCurrentPriceDkk(entry);

                                    const targetValue = Number(entry.target_price || 0);
                                    const hasTarget =
                                        entry.target_price !== null &&
                                        entry.target_price !== undefined &&
                                        targetValue > 0;

                                    const hasCurrentPrice =
                                        currentPrice !== null &&
                                        Number.isFinite(currentPrice) &&
                                        currentPrice > 0;

                                    const targetReached =
                                        hasTarget &&
                                        hasCurrentPrice &&
                                        currentPrice <= targetValue;

                                    const percentageDifference =
                                        hasTarget && hasCurrentPrice
                                            ? ((currentPrice - targetValue) / targetValue) * 100
                                            : null;

                                    const potentialSavings =
                                        hasTarget && hasCurrentPrice && currentPrice > targetValue
                                            ? currentPrice - targetValue
                                            : 0;

                                    const progress =
                                        hasTarget && hasCurrentPrice
                                            ? Math.min(
                                                100,
                                                Math.max(0, (targetValue / currentPrice) * 100)
                                            )
                                            : 0;

                                    return (
                                        <div
                                            key={entry.id}
                                            className="flex flex-wrap items-center justify-between gap-5 px-5 py-5 transition hover:bg-white/[0.02]"
                                        >
                                            <div className="flex min-w-0 items-center gap-4">
                                                <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl border border-white/5 bg-[#080d0c] p-2">
                                                    {skin.image_url ? (
                                                        <img
                                                            src={skin.image_url}
                                                            alt={skin.market_hash_name}
                                                            className="max-h-full max-w-full object-contain"
                                                        />
                                                    ) : (
                                                        <Package className="text-gray-600" size={25} />
                                                    )}
                                                </div>

                                                <div className="min-w-0">
                                                    <h3 className="truncate font-semibold text-white">
                                                        {skin.market_hash_name}
                                                    </h3>

                                                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                                                        {skin.exterior && (
                                                            <span className="rounded-md bg-white/5 px-2 py-1">
                                                                {skin.exterior}
                                                            </span>
                                                        )}

                                                        {skin.rarity && (
                                                            <span>{skin.rarity}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-end gap-5">
                                                <div>
                                                    <p className="text-xs text-gray-500">
                                                        Current price ({currency})
                                                    </p>
                                                    <p className="mt-1 font-semibold text-emerald-400">
                                                        {hasCurrentPrice
                                                            ? formatConverted(currentPrice)
                                                            : 'Unavailable'}
                                                    </p>
                                                    {skin.currency && skin.currency !== 'DKK' && (
                                                        <p className="mt-1 text-[10px] text-gray-500">
                                                            Original: {formatPrice(skin.min_price, skin.currency)}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="min-w-[190px]">
                                                    <p className="mb-2 flex items-center gap-1 text-xs text-gray-500">
                                                        <Target size={13} />
                                                        Target price ({currency})
                                                    </p>

                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="number"
                                                            min="0.01"
                                                            step="0.01"
                                                            value={
                                                                currentTarget === ''
                                                                    ? ''
                                                                    : (Number(currentTarget) * conversionRate).toFixed(2)
                                                            }
                                                            onChange={(event) =>
                                                                setTargetPrices((previous) => ({
                                                                    ...previous,
                                                                    [skin.id]: event.target.value === ''
                                                                        ? ''
                                                                        : String(Number(event.target.value) / conversionRate),
                                                                }))
                                                            }
                                                            placeholder="e.g. 400"
                                                            className="w-32 rounded-lg border border-white/10 bg-[#080d0c] px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500"
                                                        />

                                                        <button
                                                            type="button"
                                                            onClick={() => saveTarget(skin.id)}
                                                            disabled={isSaving}
                                                            title="Save target price"
                                                            className="rounded-lg bg-emerald-500 p-2.5 text-black transition hover:bg-emerald-400 disabled:opacity-50"
                                                        >
                                                            <Save size={16} />
                                                        </button>

                                                        {hasTarget && (
                                                            <button
                                                                type="button"
                                                                onClick={() => clearTarget(skin.id)}
                                                                disabled={isSaving}
                                                                title="Clear target price"
                                                                className="rounded-lg border border-white/10 p-2.5 text-gray-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                                                            >
                                                                <X size={16} />
                                                            </button>
                                                        )}
                                                    </div>

                                                    <p className="mt-2 text-xs text-gray-500">
                                                        {hasTarget
                                                            ? `Saved: ${formatConverted(targetValue)}`
                                                            : 'No target price set'}
                                                    </p>

                                                    {hasTarget && (
                                                        <div className="mt-3 w-full">
                                                            {!hasCurrentPrice ? (
                                                                <p className="text-xs text-amber-400">
                                                                    Current price unavailable. Target comparison paused.
                                                                </p>
                                                            ) : (
                                                                <>
                                                                    {targetReached ? (
                                                                        <p className="text-xs font-semibold text-emerald-400">
                                                                            ✓ Target reached! {Math.abs(percentageDifference).toFixed(1)}% below target
                                                                        </p>
                                                                    ) : (
                                                                        <p className="text-xs text-amber-400">
                                                                            {percentageDifference?.toFixed(1)}% above target
                                                                        </p>
                                                                    )}

                                                                    {potentialSavings > 0 && (
                                                                        <p className="mt-2 text-xs font-semibold text-emerald-400">
                                                                            Potential savings: {formatConverted(potentialSavings)}
                                                                        </p>
                                                                    )}

                                                                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                                                                        <div
                                                                            className={`h-full rounded-full transition-all ${
                                                                                targetReached
                                                                                    ? 'bg-emerald-400'
                                                                                    : 'bg-amber-400'
                                                                            }`}
                                                                            style={{ width: `${progress}%` }}
                                                                        />
                                                                    </div>

                                                                    <p className="mt-1 text-right text-[10px] text-gray-500">
                                                                        {Math.round(progress)}% of target
                                                                    </p>
                                                                </>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(skin.id)}
                                                    title="Remove from watchlist"
                                                    className="rounded-lg border border-red-500/20 bg-red-500/5 p-2.5 text-red-400 transition hover:bg-red-500/15"
                                                >
                                                    <Trash2 size={17} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {watchlist?.links?.length > 3 && (
                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
                                    <p className="text-xs text-gray-500">
                                        Page {watchlist.current_page} of {watchlist.last_page}
                                    </p>

                                    <div className="flex gap-2">
                                        {watchlist.links.map((link, index) => (
                                            <button
                                                key={index}
                                                type="button"
                                                disabled={!link.url}
                                                onClick={() => link.url && router.visit(link.url)}
                                                className={`rounded-lg px-3 py-2 text-xs ${
                                                    link.active
                                                        ? 'bg-emerald-500 text-black'
                                                        : 'bg-white/5 text-gray-300 hover:bg-white/10'
                                                } disabled:cursor-not-allowed disabled:opacity-30`}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
