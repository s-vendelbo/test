
import React, { useMemo, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import { getAppSettings } from '@/lib/appSettings';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
    ArrowLeft,
    Package,
    Search,
    SlidersHorizontal,
    TrendingUp,
    Gem,
    Coins,
    ArrowUpDown,
} from 'lucide-react';

const wearOrder = [
    'Factory New',
    'Minimal Wear',
    'Field-Tested',
    'Well-Worn',
    'Battle-Scarred',
];

function money(value, currency) {
    const precision = getAppSettings().decimals === '0' ? 0 : 2;

    return new Intl.NumberFormat('da-DK', {
        style: 'currency',
        currency,
        minimumFractionDigits: precision,
        maximumFractionDigits: precision,
    }).format(Number(value || 0));
}

function getRarityStyle(rarity) {
    const value = String(rarity || '').toLowerCase().trim();

    const weaponRarities = {
        'consumer grade': '#B0C3D9',
        'industrial grade': '#5E98D9',
        'mil-spec grade': '#4B69FF',
        'restricted': '#8847FF',
        'classified': '#D32CE6',
        'covert': '#EB4B4B',
        'contraband': '#E4AE39',
    };

    const otherRarities = {
        'base grade': '#B0C3D9',
        'high grade': '#4B69FF',
        'remarkable': '#8847FF',
        'exotic': '#D32CE6',
        'extraordinary': '#EB4B4B',
        'rare special': '#E4AE39',
    };

    const color =
        weaponRarities[value] ||
        otherRarities[value] ||
        '#B0C3D9';

    return {
        color,
        border: { borderColor: `${color}99` },
        glow: {
            background: `linear-gradient(135deg, ${color}35, transparent)`,
        },
        label: { color },
        accent: { backgroundColor: color },
        active: {
            borderColor: color,
            backgroundColor: `${color}33`,
            color,
        },
    };
}

function getCondition(name) {
    return name.match(/\(([^)]+)\)$/)?.[1] || null;
}

function getBaseName(name) {
    return name.replace(/\s*\([^)]+\)$/, '');
}

function getBestVariantPrice(variants) {
    return Math.max(
        ...variants.map(item => Number(item.price || 0))
    );
}

function SkinCard({ variants, currency, exchangeRate, game }) {
    const sortedVariants = [...variants].sort((a, b) => {
        const aIndex = wearOrder.indexOf(getCondition(a.name));
        const bIndex = wearOrder.indexOf(getCondition(b.name));

        return (aIndex === -1 ? 99 : aIndex) -
            (bIndex === -1 ? 99 : bIndex);
    });

    const [selectedId, setSelectedId] = useState(sortedVariants[0].id);

    const selected =
        sortedVariants.find(item => item.id === selectedId) ||
        sortedVariants[0];

    const rarityStyle = getRarityStyle(selected.rarity);
    const displayCurrency = exchangeRate === null ? 'DKK' : currency;
    const convertPrice = price =>
        Number(price || 0) * (exchangeRate ?? 1);

    return (
        <div
            className="group relative overflow-hidden rounded-2xl border sv-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            style={rarityStyle.border}
        >
            <div
                className="absolute inset-x-0 top-0 h-1"
                style={rarityStyle.accent}
            />

            <Link
                href={`/${game}/market/${selected.id}`}
                className="relative flex h-[190px] items-center justify-center overflow-hidden p-5"
                style={rarityStyle.glow}
            >
                <div className="absolute inset-0 bg-gradient-to-b from-white/[0.025] to-transparent" />

                <div
                    className="absolute inset-x-8 bottom-3 h-12 rounded-full blur-2xl opacity-20 transition group-hover:opacity-40"
                    style={rarityStyle.accent}
                />

                {selected.image_url ? (
                    <img
                        src={selected.image_url}
                        alt={selected.name}
                        loading="lazy"
                        className="relative z-10 h-full w-full object-contain transition duration-500 group-hover:scale-110"
                    />
                ) : (
                    <Package size={42} className="sv-muted" />
                )}

                {getCondition(selected.name) && (
                    <span className="absolute right-3 top-3 z-20 rounded-lg border border-white/10 bg-black/60 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-zinc-300 backdrop-blur-sm">
                        {getCondition(selected.name)}
                    </span>
                )}

                {selected.rarity && (
                    <span
                        className="absolute bottom-3 left-3 z-20 rounded-md border border-white/10 bg-black/50 px-2 py-1 text-[9px] font-bold uppercase tracking-wider backdrop-blur-sm"
                        style={rarityStyle.label}
                    >
                        {selected.rarity}
                    </span>
                )}
            </Link>

            <div className="p-4">
                <Link href={`/${game}/market/${selected.id}`}>
                    <h3 className="min-h-[40px] text-xs font-semibold leading-5 sv-text line-clamp-2 hover:text-violet-400">
                        {getBaseName(selected.name)}
                    </h3>
                </Link>

                <div className="mt-3">
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider sv-muted">
                        Select wear condition
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                        {sortedVariants.map(variant => {
                            const condition =
                                getCondition(variant.name) || 'Standard';

                            const isActive = selected.id === variant.id;

                            return (
                                <button
                                    key={variant.id}
                                    type="button"
                                    onClick={() => setSelectedId(variant.id)}
                                    title={`${condition} - ${money(convertPrice(variant.price), displayCurrency)}`}
                                    className={`rounded-md border px-2 py-1.5 text-[9px] font-bold transition ${
                                        isActive
                                            ? ''
                                            : 'border-white/10 bg-white/[0.03] text-zinc-500 hover:border-white/30 hover:text-zinc-300'
                                    }`}
                                    style={isActive ? rarityStyle.active : undefined}
                                >
                                    {condition === 'Factory New' ? 'FN' :
                                     condition === 'Minimal Wear' ? 'MW' :
                                     condition === 'Field-Tested' ? 'FT' :
                                     condition === 'Well-Worn' ? 'WW' :
                                     condition === 'Battle-Scarred' ? 'BS' :
                                     condition}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="mt-3 flex items-end justify-between border-t sv-border pt-3">
                    <div>
                        <p className="text-[10px] sv-muted">Current price</p>
                          <p className="mt-1 text-base font-bold sv-text">
                            {selected.price != null
                                ? money(convertPrice(selected.price), displayCurrency)
                                : 'Price unavailable'}
                        </p>
                    </div>

                    <Link
                        href={`/${game}/market/${selected.id}`}
                        className="rounded-lg px-2 py-1.5 text-[9px] font-semibold transition bg-white/[0.04] hover:bg-white/[0.10]"
                        style={rarityStyle.label}
                    >
                        VIEW
                    </Link>
                </div>
            </div>
        </div>
    );
}

function StatCard({ icon: Icon, label, value, accent = false }) {
    return (
        <div className="rounded-2xl border sv-border sv-surface p-4">
            <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wider sv-muted">
                    {label}
                </p>
                <Icon
                    size={17}
                    className={accent ? 'text-violet-400' : 'sv-muted'}
                />
            </div>
            <p className="mt-3 text-lg font-bold sv-text">
                {value}
            </p>
        </div>
    );
}

export default function Show({ game = 'cs2', collection, skins = [], specialDrops = [] }) {
    const { currency, exchangeRate } = useCurrency();

    const [search, setSearch] = useState('');
    const [rarityFilter, setRarityFilter] = useState('all');
    const [sortBy, setSortBy] = useState('price');

    const displayCurrency = exchangeRate === null ? 'DKK' : currency;

    const convertPrice = price =>
        Number(price || 0) * (exchangeRate ?? 1);

    const groupedSkins = useMemo(() => {
        const groups = new Map();

        skins.forEach(item => {
            const baseName = getBaseName(item.name);

            if (!groups.has(baseName)) {
                groups.set(baseName, []);
            }

            groups.get(baseName).push(item);
        });

        return Array.from(groups.values()).map(variants => ({
            variants,
            name: getBaseName(variants[0].name),
            rarity: variants[0].rarity || '',
            bestPrice: getBestVariantPrice(variants),
        }));
    }, [skins]);

    const groupedSpecialDrops = useMemo(() => {
        const groups = new Map();

        specialDrops.forEach(item => {
            const baseName = getBaseName(item.name);

            if (!groups.has(baseName)) {
                groups.set(baseName, []);
            }

            groups.get(baseName).push(item);
        });

        return Array.from(groups.values()).map(variants => ({
            variants,
            name: getBaseName(variants[0].name),
            rarity: variants[0].rarity || '',
            bestPrice: getBestVariantPrice(variants),
        })).sort((a, b) => b.bestPrice - a.bestPrice);
    }, [specialDrops]);

    const statistics = useMemo(() => {
        const prices = groupedSkins.map(item =>
            convertPrice(item.bestPrice)
        );

        const total = prices.reduce((sum, price) => sum + price, 0);
        const highest = prices.length ? Math.max(...prices) : 0;
        const lowest = prices.length ? Math.min(...prices) : 0;
        const average = prices.length ? total / prices.length : 0;

        return { total, highest, lowest, average };
    }, [groupedSkins, exchangeRate]);

    const rarities = useMemo(() => {
        return [...new Set(
            groupedSkins.map(item => item.rarity).filter(Boolean)
        )].sort();
    }, [groupedSkins]);

    const visibleSkins = useMemo(() => {
        let result = groupedSkins.filter(item => {
            const matchesSearch = item.name
                .toLowerCase()
                .includes(search.toLowerCase());

            const matchesRarity =
                rarityFilter === 'all' ||
                item.rarity === rarityFilter;

            return matchesSearch && matchesRarity;
        });

        result = [...result].sort((a, b) => {
            if (sortBy === 'name') {
                return a.name.localeCompare(b.name);
            }

            if (sortBy === 'rarity') {
                return a.rarity.localeCompare(b.rarity);
            }

            if (sortBy === 'price-low') {
                return a.bestPrice - b.bestPrice;
            }

            return b.bestPrice - a.bestPrice;
        });

        return result;
    }, [groupedSkins, search, rarityFilter, sortBy]);

    const topSkin = [...groupedSkins].sort(
        (a, b) => b.bestPrice - a.bestPrice
    )[0];

    return (
        <AppLayout title={collection.name}>
            <Head title={`${collection.name} | SkinBuddy`} />

            <div className="space-y-7">
                <Link
                    href={`/${game}/dashboard`}
                    className="inline-flex items-center gap-2 text-xs font-semibold sv-muted transition hover:sv-text"
                >
                    <ArrowLeft size={15} />
                    Back to Market Overview
                </Link>

                <header className="relative overflow-hidden rounded-2xl border sv-border sv-surface p-6 sm:p-8">
                    <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />

                    <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
                        <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-2xl border sv-border bg-black/[0.06] p-4">
                            {collection.image_url ? (
                                <img
                                    src={collection.image_url}
                                    alt={collection.name}
                                    className="h-full w-full object-contain"
                                />
                            ) : (
                                <Package size={42} className="sv-muted" />
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="mb-2 flex items-center gap-2">
                                <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-400">
                                    CS2 Collection
                                </p>
                            </div>

                            <h1 className="text-2xl font-bold tracking-tight sv-text sm:text-3xl">
                                {collection.name}
                            </h1>

                            <p className="mt-2 text-xs sv-muted">
                                Explore skins, wear conditions and current market values.
                            </p>

                            <div className="mt-4 flex flex-wrap gap-2">
                                <span className="rounded-lg border sv-border bg-white/[0.03] px-3 py-2 text-[10px] font-semibold sv-muted">
                                    {groupedSkins.length} unique skins
                                </span>
                                <span className="rounded-lg border sv-border bg-white/[0.03] px-3 py-2 text-[10px] font-semibold sv-muted">
                                    {skins.length} wear variants
                                </span>
                            </div>
                        </div>

                        <div className="relative rounded-xl border sv-border bg-white/[0.03] p-4 sm:min-w-[190px]">
                            <p className="text-[10px] font-semibold uppercase tracking-wider sv-muted">
                                Collection value
                            </p>
                            <p className="mt-2 text-xl font-bold sv-text">
                                {money(statistics.total, displayCurrency)}
                            </p>
                            <p className="mt-1 text-[10px] sv-muted">
                                Best available wear per skin
                            </p>
                        </div>
                    </div>
                </header>



                <section className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h2 className="text-lg font-bold sv-text">
                                Collection skins
                            </h2>
                            <p className="mt-1 text-xs sv-muted">
                                Browse and compare every available wear condition.
                            </p>
                        </div>

                        <p className="text-[10px] font-semibold sv-muted">
                            Showing {visibleSkins.length} of {groupedSkins.length} skins
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 rounded-2xl border sv-border sv-surface p-3 sm:grid-cols-[1fr_180px_180px]">
                        <div className="relative">
                            <Search
                                size={16}
                                className="absolute left-3 top-1/2 -translate-y-1/2 sv-muted"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={event => setSearch(event.target.value)}
                                placeholder="Search collection skins..."
                                className="w-full rounded-xl border sv-border bg-black/[0.04] py-3 pl-10 pr-3 text-xs sv-text outline-none transition focus:border-violet-500/50"
                            />
                        </div>

                        <div className="relative">
                            <SlidersHorizontal
                                size={14}
                                className="absolute left-3 top-1/2 -translate-y-1/2 sv-muted"
                            />
                            <select
                                value={rarityFilter}
                                onChange={event => setRarityFilter(event.target.value)}
                                className="w-full appearance-none rounded-xl border sv-border bg-black/[0.04] py-3 pl-9 pr-3 text-xs sv-text outline-none focus:border-violet-500/50"
                            >
                                <option value="all">All rarities</option>
                                {rarities.map(rarity => (
                                    <option key={rarity} value={rarity}>
                                        {rarity}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="relative">
                            <ArrowUpDown
                                size={14}
                                className="absolute left-3 top-1/2 -translate-y-1/2 sv-muted"
                            />
                            <select
                                value={sortBy}
                                onChange={event => setSortBy(event.target.value)}
                                className="w-full appearance-none rounded-xl border sv-border bg-black/[0.04] py-3 pl-9 pr-3 text-xs sv-text outline-none focus:border-violet-500/50"
                            >
                                <option value="price">Highest price first</option>
                                <option value="price-low">Lowest price first</option>
                                <option value="name">Name A–Z</option>
                                <option value="rarity">Rarity</option>
                            </select>
                        </div>
                    </div>

                    {visibleSkins.length > 0 ? (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                            {visibleSkins.map(item => (
                                <SkinCard
                                    key={item.name}
                                    variants={item.variants}
                                    currency={currency}
                                    exchangeRate={exchangeRate}
                                    game={game}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed sv-border px-5 text-center">
                            <Search size={25} className="mb-3 sv-muted" />
                            <p className="text-sm font-semibold sv-text">
                                No skins found
                            </p>
                            <p className="mt-1 text-xs sv-muted">
                                Try changing your search or rarity filter.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setRarityFilter('all');
                                }}
                                className="mt-4 rounded-lg border sv-border px-3 py-2 text-xs font-semibold sv-text transition hover:bg-white/[0.05]"
                            >
                                Clear filters
                            </button>
                        </div>
                    )}
                </section>
                {groupedSpecialDrops.length > 0 && (
                    <section className="space-y-5">
                        <div className="relative overflow-hidden rounded-2xl border border-amber-500/20 bg-gradient-to-r from-amber-500/[0.08] via-transparent to-violet-500/[0.06] p-5 sm:p-6">
                            <div className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full bg-amber-500/10 blur-3xl" />

                            <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <Gem size={18} className="text-amber-400" />
                                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
                                            Rare special items
                                        </p>
                                    </div>

                                    <h2 className="mt-2 text-xl font-bold sv-text">
                                        Rare Special Drops
                                    </h2>

                                    <p className="mt-1 text-xs sv-muted">
                                        Rare knives and gloves available from cases containing this collection.
                                    </p>
                                </div>

                                <div className="rounded-xl border border-amber-500/20 bg-black/[0.08] px-4 py-3">
                                    <p className="text-xl font-bold sv-text">
                                        {groupedSpecialDrops.length}
                                    </p>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider sv-muted">
                                        Unique special items
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                            {groupedSpecialDrops.map(item => (
                                <SkinCard
                                    key={item.name}
                                    variants={item.variants}
                                    currency={currency}
                                    exchangeRate={exchangeRate}
                                    game={game}
                                />
                            ))}
                        </div>
                    </section>
                )}
                {currency !== 'DKK' && exchangeRate === null && (
                    <p className="text-xs text-amber-400">
                        Exchange rate unavailable. Showing DKK prices.
                    </p>
                )}
            </div>
        </AppLayout>
    );
}
