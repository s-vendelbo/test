import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import {
    Wallet,
    Package,
    Layers,
    Tag,
    ArrowUpRight,
    ShoppingBag,
    Gamepad2,
    Trophy,
    User,
} from 'lucide-react';

function StatCard({ label, value, description, icon: Icon }) {
    return (
        <div className="rounded-2xl border sv-border sv-surface p-5">
            <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                    {label}
                </p>
                <div className="rounded-xl bg-[var(--sv-accent-soft)] p-2 sv-accent">
                    <Icon size={18} />
                </div>
            </div>
            <p className="mt-4 text-2xl font-bold text-white tabular-nums">
                {value}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{description}</p>
        </div>
    );
}

export default function Index({
    stats = {},
    categoryBreakdown = [],
    gameBreakdown = [],
    topItems = [],
    steamAccount = {},
}) {
    const { formatMoney } = useCurrency();

    return (
        <AppLayout title="Steam Community Dashboard">
            <Head title="Steam Community Dashboard" />

            <div className="space-y-7">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                            Steam Community
                        </p>
                        <h1 className="mt-2 text-2xl font-semibold tracking-tight sv-text sm:text-3xl">
                            Account Dashboard
                        </h1>
                        <p className="mt-2 text-sm text-zinc-500">
                            Your Steam Community inventory across all supported games.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Link
                            href="/steam-community/market"
                            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0d1421] px-4 py-2.5 text-sm font-medium text-white transition hover:border-emerald-500/40"
                        >
                            <ShoppingBag size={16} />
                            Explore Market
                        </Link>
                        <Link
                            href="/steam-community/portfolio"
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-emerald-400"
                        >
                            My Portfolio
                            <ArrowUpRight size={16} />
                        </Link>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        label="Collection Value"
                        value={formatMoney(Number(stats.collection_value_dkk || 0), 'DKK')}
                        description="Currently priced inventory"
                        icon={Wallet}
                    />
                    <StatCard
                        label="Unique Items"
                        value={Number(stats.unique_items || 0).toLocaleString()}
                        description="Different inventory entries"
                        icon={Package}
                    />
                    <StatCard
                        label="Total Quantity"
                        value={Number(stats.total_quantity || 0).toLocaleString()}
                        description="Including duplicate items"
                        icon={Layers}
                    />
                    <StatCard
                        label="Priced Items"
                        value={Number(stats.priced_items || 0).toLocaleString()}
                        description={`${Number(stats.unpriced_items || 0).toLocaleString()} items without a price`}
                        icon={Tag}
                    />
                </div>

                <div className="grid gap-5 xl:grid-cols-2">
                    <section className="rounded-2xl border border-white/[0.07] bg-[#0d1421] p-5">
                        <div className="mb-5 flex items-center gap-3">
                            <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-400">
                                <Layers size={18} />
                            </div>
                            <div>
                                <h2 className="font-semibold text-white">Inventory Categories</h2>
                                <p className="text-xs text-zinc-500">Collection breakdown by item type</p>
                            </div>
                        </div>

                        {categoryBreakdown.length ? (
                            <div className="space-y-4">
                                {categoryBreakdown.slice(0, 8).map((category, index) => (
                                    <div key={`${category.category}-${index}`}>
                                        <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                                            <span className="truncate text-zinc-300">
                                                {category.category || 'Other'}
                                            </span>
                                            <span className="shrink-0 text-zinc-500">
                                                {Number(category.unique_items || 0)} items
                                            </span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                                            <div
                                                className="h-full rounded-full bg-emerald-500"
                                                style={{
                                                    width: `${Math.min(100, Number(category.unique_items || 0) / Math.max(1, Number(stats.unique_items || 1)) * 100)}%`,
                                                }}
                                            />
                                        </div>
                                        <p className="mt-1 text-right text-xs text-zinc-500">
                                            {formatMoney(Number(category.value_dkk || 0), 'DKK')}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="py-8 text-center text-sm text-zinc-500">
                                No category data available yet.
                            </p>
                        )}
                    </section>

                    <section className="rounded-2xl border border-white/[0.07] bg-[#0d1421] p-5">
                        <div className="mb-5 flex items-center gap-3">
                            <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-400">
                                <Gamepad2 size={18} />
                            </div>
                            <div>
                                <h2 className="font-semibold text-white">Games in Your Collection</h2>
                                <p className="text-xs text-zinc-500">Inventory grouped by Steam game</p>
                            </div>
                        </div>

                        {gameBreakdown.length ? (
                            <div className="space-y-3">
                                {gameBreakdown.slice(0, 8).map((game, index) => (
                                    <div
                                        key={`${game.game}-${index}`}
                                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] p-3"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-white">
                                                {game.game || 'Steam'}
                                            </p>
                                            <p className="mt-1 text-xs text-zinc-500">
                                                {Number(game.unique_items || 0)} unique items · {Number(game.quantity || 0)} total
                                            </p>
                                        </div>
                                        <p className="shrink-0 text-sm font-semibold text-emerald-400">
                                            {formatMoney(Number(game.value_dkk || 0), 'DKK')}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="py-8 text-center text-sm text-zinc-500">
                                No game breakdown available yet.
                            </p>
                        )}
                    </section>
                </div>

                <section className="rounded-2xl border border-white/[0.07] bg-[#0d1421] p-5">
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-400">
                                <Trophy size={18} />
                            </div>
                            <div>
                                <h2 className="font-semibold text-white">Top Items</h2>
                                <p className="text-xs text-zinc-500">Highest valued items in your collection</p>
                            </div>
                        </div>
                        <Link
                            href="/steam-community/portfolio"
                            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                        >
                            View portfolio →
                        </Link>
                    </div>

                    {topItems.length ? (
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {topItems.map((item, index) => {
                                const imageUrl = item.icon_url
                                    ? item.icon_url.startsWith('http')
                                        ? item.icon_url
                                        : `https://community.cloudflare.steamstatic.com/economy/image/${item.icon_url}`
                                    : null;

                                return (
                                    <div
                                        key={item.id || `${item.market_hash_name}-${index}`}
                                        className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
                                    >
                                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#111923]">
                                            {imageUrl ? (
                                                <img
                                                    src={imageUrl}
                                                    alt={item.name || 'Steam item'}
                                                    loading="lazy"
                                                    className="h-full w-full object-contain p-1"
                                                />
                                            ) : (
                                                <Package size={22} className="text-zinc-600" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="line-clamp-2 text-sm font-medium text-white">
                                                {item.name || item.market_hash_name || 'Unnamed item'}
                                            </p>
                                            <p className="mt-1 text-xs text-zinc-500">
                                                Quantity: {Number(item.quantity || 1)}
                                            </p>
                                            <p className="mt-1 text-sm font-semibold text-emerald-400">
                                                {formatMoney(
                                                    Number(item.market_price_dkk || 0) * Number(item.quantity || 1),
                                                    'DKK'
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="py-8 text-center text-sm text-zinc-500">
                            No priced items available yet.
                        </p>
                    )}
                </section>

                <section className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.07] bg-[#0d1421] p-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-emerald-500/10 text-emerald-400">
                            {steamAccount.avatar ? (
                                <img src={steamAccount.avatar} alt="" className="h-full w-full object-cover" />
                            ) : (
                                <User size={20} />
                            )}
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-white">
                                {steamAccount.name || 'Steam Account'}
                            </p>
                            <p className="text-xs text-zinc-500">
                                {steamAccount.connected ? 'Steam account connected' : 'Steam account not connected'}
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/steam"
                        className="text-sm font-semibold text-emerald-400 hover:text-emerald-300"
                    >
                        Steam connection settings →
                    </Link>
                </section>
            </div>
        </AppLayout>
    );
}