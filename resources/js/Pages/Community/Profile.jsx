import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Package,
    Wallet,
    TrendingUp,
    TrendingDown,
    ChevronDown,
} from 'lucide-react';

export default function Profile({
    game = 'cs2',
    player,
    skins,
    inventoryValue,
    investment,
    bestRoi,
    worstRoi,
    biggestProfit,
    biggestLoss,
}) {
    const [sortBy, setSortBy] = useState('price');
    const [sortDirection, setSortDirection] = useState('desc');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRarity, setSelectedRarity] = useState('all');
    const rarityColors = {
    'Consumer Grade': 'text-zinc-400 bg-zinc-500/10',
    'Industrial Grade': 'text-sky-400 bg-sky-500/10',
    'Mil-Spec': 'text-blue-400 bg-blue-500/10',
    'Restricted': 'text-purple-400 bg-purple-500/10',
    'Classified': 'text-pink-400 bg-pink-500/10',
    'Covert': 'text-red-400 bg-red-500/10',
    'Contraband': 'text-yellow-400 bg-yellow-500/10',
};

    const formatDKK = (value) =>
        new Intl.NumberFormat('da-DK', {
            style: 'currency',
            currency: 'DKK',
            maximumFractionDigits: 2,
        }).format(Number(value || 0));

    const formatPercent = (value) =>
        value === null || value === undefined
            ? 'N/A'
            : `${Number(value).toFixed(2)}%`;

    const groupedSkins = skins
        .filter((skin) =>
            skin.current_price !== null &&
            skin.current_price !== undefined &&
            skin.current_price_currency === 'DKK' &&
            Number(skin.current_price) > 0
        )
        .reduce((groups, skin) => {
            const name = `${skin.game || 'cs2'} | ${skin.weapon_name || 'Other'} | ${skin.skin_name || 'Unknown'}`;

            if (!groups[name]) groups[name] = [];
            groups[name].push(skin);

            return groups;
        }, {});

    const positive = Number(investment.profit || 0) >= 0;


    const filteredSkins = Object.entries(groupedSkins).filter(([name, copies]) => {
        const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase());

        const rarity = copies[0]?.rarity || 'Unknown';
        const matchesRarity = selectedRarity === 'all' || rarity === selectedRarity;

        return matchesSearch && matchesRarity;
    });

const rarityBorderColors = {
    'Consumer Grade': 'border-zinc-500/40',
    'Industrial Grade': 'border-sky-500/50',
    'Mil-Spec': 'border-blue-500/50',
    'Restricted': 'border-purple-500/50',
    'Classified': 'border-pink-500/50',
    'Covert': 'border-red-500/60',
    'Contraband': 'border-yellow-500/60',
};

    return (
        <>
            <Head title={`${player.name} - Community Profile`} />

            <div className="sb-community-profile mx-auto w-full max-w-[1400px] min-w-0 space-y-8">
                <Link
                    href={`/${game}/community`}
                    className="inline-flex items-center gap-2 text-sm sv-muted transition hover:text-emerald-400"
                >
                    <ArrowLeft size={16} />
                    Community
                </Link>

                {/* Profile header */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--sv-border)] bg-[var(--sv-surface)] p-6 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10">
                            <Package size={25} className="text-emerald-400" />
                        </div>

                        <div>
                            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                                Community profile
                            </p>
                            <h1 className="text-2xl font-bold tracking-tight sv-text">
                                {player.name}
                            </h1>
                            <p className="mt-1 text-xs sv-muted">
                                Player inventory and investment performance
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl bg-[var(--sv-surface-secondary)] px-4 py-3">
                        <p className="text-xl font-bold sv-text">{skins.length}</p>
                        <p className="text-[10px] sv-muted">Inventory items</p>
                    </div>
                </div>

              
{/* Portfolio metrics */}
<div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
    {[
        {
            label: 'Inventory value',
            value: formatDKK(inventoryValue),
            description: 'Current market value',
            icon: <Package size={17} />,
            color: 'text-sky-400',
        },
        {
            label: 'Total invested',
            value: formatDKK(investment.total_invested),
            description: `${investment.comparable_skins} comparable items`,
            icon: <Wallet size={17} />,
            color: 'text-purple-400',
        },
        {
            label: 'Profit / loss',
            value: formatDKK(investment.profit),
            description: 'Unrealized return',
            icon: positive
                ? <TrendingUp size={17} />
                : <TrendingDown size={17} />,
            color: positive ? 'text-emerald-400' : 'text-red-400',
        },
        {
            label: 'Overall ROI',
            value: formatPercent(investment.roi_percentage),
            description: 'Based on comparable items',
            icon: <TrendingUp size={17} />,
            color: Number(investment.roi_percentage || 0) >= 0
                ? 'text-emerald-400'
                : 'text-red-400',
        },
    ].map((metric) => (
        <div
            key={metric.label}
            className="min-w-0 rounded-xl border border-[var(--sv-border)] bg-[var(--sv-surface)] p-5 shadow-sm transition hover:border-emerald-500/30"
        >
            <div className="flex items-center gap-2">
                <span className={metric.color}>{metric.icon}</span>
                <span className="truncate text-xs font-medium sv-muted">
                    {metric.label}
                </span>
            </div>

            <p className="mt-4 truncate text-xl font-bold tracking-tight sv-text sm:text-2xl">
                {metric.value}
            </p>

            <p className="mt-1 truncate text-[11px] sv-muted">
                {metric.description}
            </p>
        </div>
    ))}
</div>

{/* Investment highlights */}
<div>
    <div className="mb-4">
        <h2 className="text-lg font-semibold sv-text">
            Investment highlights
        </h2>
        <p className="mt-1 text-xs sv-muted">
            Your strongest and weakest individual investments.
        </p>
    </div>

    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
            {
                title: 'Best ROI',
                item: bestRoi,
                icon: <TrendingUp size={17} />,
                color: 'text-emerald-400',
            },
            {
                title: 'Worst ROI',
                item: worstRoi,
                icon: <TrendingDown size={17} />,
                color: 'text-red-400',
            },
            {
                title: 'Biggest profit',
                item: biggestProfit,
                icon: <TrendingUp size={17} />,
                color: 'text-emerald-400',
            },
            {
                title: 'Biggest loss',
                item: biggestLoss,
                icon: <TrendingDown size={17} />,
                color: 'text-red-400',
            },
        ].map((entry) => (
            <div
                key={entry.title}
                className="rounded-xl border border-[var(--sv-border)] bg-[var(--sv-surface)] p-5 shadow-sm transition hover:border-emerald-500/30"
            >
                <div className={`flex items-center gap-2 ${entry.color}`}>
                    {entry.icon}
                    <span className="text-xs font-semibold">
                        {entry.title}
                    </span>
                </div>

                {entry.item ? (
                    <>
                        <h3 className="mt-4 min-h-10 text-sm font-semibold leading-5 sv-text">
                            {entry.item.weapon_name || 'Unknown item'}
                            {entry.item.skin_name
                                ? ` | ${entry.item.skin_name}`
                                : ''}
                        </h3>

                        <p className="mt-1 text-xs sv-muted">
                            {entry.item.exterior?.startsWith('WearCategory')
                                ? 'Wear unavailable'
                                : entry.item.exterior || 'Unknown wear'}
                        </p>

                        <div className="mt-4 flex items-end justify-between gap-2 border-t sv-border pt-3">
                            <div>
                                <p className="text-[10px] sv-muted">
                                    Profit / loss
                                </p>
                                <p className={`mt-1 text-base font-bold ${
                                    entry.item.profit >= 0
                                        ? 'text-emerald-400'
                                        : 'text-red-400'
                                }`}>
                                    {entry.item.profit >= 0 ? '+' : ''}
                                    {formatDKK(entry.item.profit)}
                                </p>
                            </div>

                            <div className="text-right">
                                <p className="text-[10px] sv-muted">ROI</p>
                                <p className="mt-1 text-sm font-semibold sv-text">
                                    {formatPercent(entry.item.roi_percentage)}
                                </p>
                            </div>
                        </div>
                    </>
                ) : (
                    <p className="mt-5 text-xs sv-muted">
                        No comparable data available.
                    </p>
                )}
            </div>
        ))}
    </div>
</div>


                {/* Inventory controls */}
                <div className="mb-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-semibold sv-text">Inventory</h2>
                            <p className="mt-1 text-xs sv-muted">
                                {filteredSkins.length} matching skin types
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {[
                                { value: 'name', label: 'Name' },
                                { value: 'price', label: 'Price' },
                                { value: 'quantity', label: 'Quantity' },
                            ].map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => setSortBy(option.value)}
                                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                                        sortBy === option.value
                                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                                            : 'sv-border sv-surface sv-muted hover:opacity-80'
                                    }`}
                                >
                                    {option.label}
                                    {sortBy === option.value && ' ✓'}
                                </button>
                            ))}

                            <button
                                type="button"
                                onClick={() => setSortDirection((current) =>
                                    current === 'desc' ? 'asc' : 'desc'
                                )}
                                className="rounded-lg border sv-border sv-surface px-4 py-2 text-sm sv-muted hover:opacity-80"
                            >
                                {sortDirection === 'desc' ? '↓ Descending' : '↑ Ascending'}
                            </button>
                        </div>
                    </div>


                    {/* Rarity filters */}
                    <div className="flex flex-wrap gap-2">
                        {[
                            'all',
                            'Consumer Grade',
                            'Industrial Grade',
                            'Mil-Spec',
                            'Restricted',
                            'Classified',
                            'Covert',
                            'Contraband',
                        ].map((rarity) => (
                            <button
                                key={rarity}
                                type="button"
                                onClick={() => setSelectedRarity(rarity)}
                                className={`rounded-lg border px-3 py-2 text-xs ${
                                    selectedRarity === rarity
                                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                                        : 'sv-border sv-surface sv-muted'
                                }`}
                            >
                                {rarity === 'all' ? 'All rarities' : rarity}
                            </button>
                        ))}
                    </div>

                    {/* Search */}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search skins, weapons..."
                            className="w-full rounded-xl border sv-border sv-surface px-4 py-3 text-sm sv-text placeholder:text-zinc-500 outline-none focus:border-emerald-500 sm:max-w-md"
                        />

                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                className="rounded-xl border sv-border px-4 py-3 text-sm sv-muted"
                            >
                                Clear search
                            </button>
                        )}

                        <p className="text-xs sv-muted sm:ml-auto">
                            Showing {filteredSkins.length} of {Object.keys(groupedSkins).length} skin types
                        </p>
                    </div>
                </div>

                {/* Inventory cards */}
                <div className="mb-5">
                    {filteredSkins.length === 0 ? (
                        <div className="rounded-xl border sv-border sv-surface p-12 text-center text-zinc-500">
                            No skins in this inventory.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredSkins
                                .sort(([nameA, copiesA], [nameB, copiesB]) => {
                                    let result = 0;

                                    if (sortBy === 'price') {
                                        const priceA = copiesA.reduce(
                                            (sum, skin) => sum + Number(skin.current_price || 0),
                                            0
                                        );
                                        const priceB = copiesB.reduce(
                                            (sum, skin) => sum + Number(skin.current_price || 0),
                                            0
                                        );
                                        result = priceA - priceB;
                                    } else if (sortBy === 'quantity') {
                                        result = copiesA.length - copiesB.length;
                                    } else {
                                        result = nameA.localeCompare(nameB);
                                    }

                                    return sortDirection === 'desc' ? -result : result;
                                })
                                .map(([name, copies]) => {
                                    const image = copies.find((skin) => skin.image_url)?.image_url;

                                    const currentValue = copies
                                        .filter((skin) => skin.current_price_currency === 'DKK')
                                        .reduce(
                                            (sum, skin) => sum + Number(skin.current_price || 0),
                                            0
                                        );

                                    const multiple = copies.length > 1;

                                    const rarityStyle =
                                        rarityColors[copies[0].rarity] ||
                                        'text-zinc-400 border-white/10 bg-white/5';

                                    const averageProfit = copies
                                        .filter((skin) =>
                                            skin.roi_profit !== null &&
                                            skin.roi_profit !== undefined
                                        )
                                        .reduce(
                                            (sum, skin) => sum + Number(skin.roi_profit),
                                            0
                                        );

                                    return (
                                        <div
                                            key={name}
                                            className={`group overflow-hidden rounded-2xl border ${
    rarityBorderColors[copies[0].rarity] || 'border-white/10'
} sv-surface shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg`}
                                        >
                                            <div className="relative flex h-44 items-center justify-center bg-[var(--sv-surface-secondary)] p-5">
                                                {image ? (
                                                    <img
                                                        src={image}
                                                        alt={name}
                                                        className="h-full w-full object-contain"
                                                    />
                                                ) : (
                                                    <Package size={38} className="text-zinc-700" />
                                                )}

                                                {multiple && (
                                                    <span className="absolute right-3 top-3 rounded-md border border-white/10 bg-black/70 px-2 py-1 text-xs font-medium text-white">
                                                        {copies.length} copies
                                                    </span>
                                                )}
                                            </div>

                                            <div className="p-4">
                                                <h3 className="min-h-10 text-sm font-semibold leading-5">
                                                    {name}
                                                </h3>

                                                <div className="mt-2 flex flex-wrap gap-1.5">
                                                    {copies[0].is_stattrak && (
                                                        <span className="rounded bg-orange-500/15 px-2 py-1 text-[10px] font-semibold text-orange-400">
                                                            StatTrak
                                                        </span>
                                                    )}

                                                    {copies[0].is_souvenir && (
                                                        <span className="rounded bg-yellow-500/15 px-2 py-1 text-[10px] font-semibold text-yellow-400">
                                                            Souvenir
                                                        </span>
                                                    )}

                                                    {copies[0].float_value !== null &&
                                                        copies[0].float_value !== undefined && (
                                                            <span className="rounded bg-white/5 px-2 py-1 text-[10px] text-zinc-400">
                                                                Float: {Number(copies[0].float_value).toFixed(6)}
                                                            </span>
                                                        )}

                                                    {copies[0].rarity && (
                                                        <span className={`rounded border px-2 py-1 text-[10px] font-semibold ${rarityStyle}`}>
                                                            {copies[0].rarity}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                                                    <div>
                                                        <p className="text-[11px] text-zinc-500">
                                                            {multiple ? 'Combined value' : 'Current value'}
                                                        </p>
                                                        <p className="mt-1 font-semibold text-emerald-400">
                                                            {currentValue > 0
                                                                ? formatDKK(currentValue)
                                                                : (
                                                                    <span className="text-xs font-normal text-zinc-500">
                                                                        No price data
                                                                    </span>
                                                                )}
                                                        </p>
                                                    </div>

                                                    <div className="text-right">
                                                        <p className="text-[11px] text-zinc-500">
                                                            Profit / loss
                                                        </p>
                                                        <p className={`mt-1 text-sm font-medium ${
                                                            averageProfit >= 0
                                                                ? 'text-emerald-400'
                                                                : 'text-red-400'
                                                        }`}>
                                                            {formatDKK(averageProfit)}
                                                        </p>
                                                    </div>
                                                </div>

                                                <details className="mt-4 border-t border-white/10 pt-3">
                                                    <summary className="flex cursor-pointer list-none items-center justify-between text-xs text-zinc-400 hover:text-white">
                                                        View details
                                                        <ChevronDown
                                                            size={15}
                                                            className="transition-transform [details[open]_&]:rotate-180"
                                                        />
                                                    </summary>

                                                    <div className="mt-3 space-y-3">
                                                        {copies.map((skin, index) => (
                                                            <div
                                                                key={skin.id}
                                                                className={index > 0 ? 'border-t border-white/10 pt-3' : ''}
                                                            >
                                                                {multiple && (
                                                                    <p className="mb-2 text-xs font-semibold text-zinc-400">
                                                                        Copy #{index + 1}
                                                                    </p>
                                                                )}

                                                                <div className="grid grid-cols-2 gap-3 text-xs">
                                                                    <div>
                                                                        <p className="text-zinc-500">Wear</p>
                                                                        <p className="mt-1">
                                                                            {skin.exterior || 'Unknown'}
                                                                        </p>
                                                                    </div>

                                                                    <div>
                                                                        <p className="text-zinc-500">Bought for</p>
                                                                        <p className="mt-1">
                                                                            {skin.purchase_price !== null
                                                                                ? `${Number(skin.purchase_price).toFixed(2)} ${skin.purchase_currency || ''}`
                                                                                : 'Unknown'}
                                                                        </p>
                                                                    </div>

                                                                    <div>
                                                                        <p className="text-zinc-500">Current price</p>
                                                                        <p className="mt-1">
                                                                            {skin.current_price !== null
                                                                                ? `${Number(skin.current_price).toFixed(2)} ${skin.current_price_currency || ''}`
                                                                                : 'Unavailable'}
                                                                        </p>
                                                                    </div>

                                                                    <div>
                                                                        <p className="text-zinc-500">ROI</p>
                                                                        <p className="mt-1">
                                                                            {formatPercent(skin.roi_percentage)}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </details>
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
