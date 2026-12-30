import React, { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import {
    Search,
    Package,
    Layers,
    Wallet,
    Tag,
    ChevronLeft,
    ChevronRight,
    ArrowUpRight,
    Boxes,
} from 'lucide-react';

function StatCard({ label, value, description, icon: Icon }) {
    return (
        <div className="rounded-2xl border border-white/[0.07] bg-[#0d1421] p-5">
            <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                    {label}
                </p>
                <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-400">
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

function ItemCard({ item, formatMoney }) {
    const [imageFailed, setImageFailed] = useState(false);

    const imageUrl = item.icon_url
        ? item.icon_url.startsWith('http')
            ? item.icon_url
            : `https://community.cloudflare.steamstatic.com/economy/image/${item.icon_url}`
        : null;

    const value = item.market_price_dkk !== null
        ? Number(item.market_price_dkk) * Number(item.quantity || 1)
        : null;

    const gameTag = (item.tags || []).find(
        tag => tag.category === 'Game'
    );

    return (
        <article className="rounded-2xl border border-white/[0.07] bg-[#0d1421] p-4 transition hover:border-emerald-500/30">
            <div className="flex items-start gap-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.07] bg-[#111923]">
                    {imageUrl && !imageFailed ? (
                        <img
                            src={imageUrl}
                            alt={item.name}
                            loading="lazy"
                            onError={() => setImageFailed(true)}
                            className="h-full w-full object-contain p-2"
                        />
                    ) : (
                        <Package size={25} className="text-zinc-600" />
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 text-sm font-semibold text-white">
                        {item.name || 'Unnamed item'}
                    </h3>
                    <p className="mt-1 truncate text-xs text-zinc-500">
                        {item.type || 'Steam Community item'}
                    </p>
                    {gameTag && (
                        <p className="mt-1 truncate text-[11px] text-zinc-600">
                            {gameTag.localized_tag_name}
                        </p>
                    )}
                </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-3">
                <div>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-600">
                        Unit price
                    </p>
                    <p className="mt-1 text-sm font-semibold text-emerald-400">
                        {item.market_price_dkk !== null
                            ? formatMoney(item.market_price_dkk, 'DKK')
                            : 'Unpriced'}
                    </p>
                </div>

                <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-600">
                        Quantity
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">
                        ×{item.quantity || 1}
                    </p>
                </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2">
                <span className="text-xs text-zinc-500">Total value</span>
                <span className="text-sm font-bold tabular-nums text-white">
                    {value !== null ? formatMoney(value, 'DKK') : '—'}
                </span>
            </div>
        </article>
    );
}

function getCategory(type = '') {
    const value = type.toLowerCase();

    if (value.includes('trading card')) return 'Trading Cards';
    if (value.includes('sticker')) return 'Stickers';
    if (value.includes('emoticon')) return 'Emoticons';

    if (
        value.includes('profile') ||
        value.includes('avatar') ||
        value.includes('frame')
    ) return 'Profile Items';

    return 'Other';
}

export default function Index({ items = [], stats = {}, steamAccount = {} }) {
    const { formatMoney } = useCurrency('DKK');

    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('All');
    const [game, setGame] = useState('All');
    const [page, setPage] = useState(1);

    const categories = [
        'All',
        'Trading Cards',
        'Stickers',
        'Emoticons',
        'Profile Items',
        'Other',
    ];

    const getGame = (item) => {
        const gameTag = (item.tags || []).find(
            tag => tag.category === 'Game'
        );

        return gameTag?.localized_tag_name || 'Steam';
    };

    const games = useMemo(() => [
        'All',
        ...new Set(items.map(getGame)),
    ].sort((a, b) =>
        a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b)
    ), [items]);

    const filteredItems = useMemo(() => items.filter(item => {
        const matchesSearch = (item.name || '')
            .toLowerCase()
            .includes(search.toLowerCase());

        const matchesCategory =
            category === 'All' ||
            getCategory(item.type) === category;

        const matchesGame =
            game === 'All' ||
            getGame(item) === game;

        return matchesSearch && matchesCategory && matchesGame;
    }), [items, search, category, game]);

    const pageSize = 30;
    const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize));
    const safePage = Math.min(page, pageCount);

    const visibleItems = filteredItems.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize
    );

    const updateFilter = (setter, value) => {
        setter(value);
        setPage(1);
    };

    return (
        <AppLayout title="Steam Community Portfolio">
            <Head title="Steam Community Portfolio | SkinVault Pro" />

            <div className="space-y-7">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
                            <Boxes size={14} />
                            Steam Community
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                            My Portfolio
                        </h1>
                        <p className="mt-2 text-sm text-zinc-500">
                            Your personal Steam Community inventory and collection value.
                        </p>
                    </div>

                    {steamAccount.connected && (
                        <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#0d1421] px-4 py-3">
                            {steamAccount.avatar && (
                                <img
                                    src={steamAccount.avatar}
                                    alt=""
                                    className="h-9 w-9 rounded-lg"
                                />
                            )}
                            <div>
                                <p className="text-xs text-zinc-500">Connected account</p>
                                <p className="text-sm font-semibold text-white">
                                    {steamAccount.name || 'Steam user'}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        label="Collection value"
                        value={formatMoney(stats.collection_value_dkk || 0, 'DKK')}
                        description="Estimated value of priced items"
                        icon={Wallet}
                    />
                    <StatCard
                        label="Total quantity"
                        value={Number(stats.total_items || 0).toLocaleString('da-DK')}
                        description="Including duplicate items"
                        icon={Layers}
                    />
                    <StatCard
                        label="Unique items"
                        value={Number(stats.unique_items || 0).toLocaleString('da-DK')}
                        description="Distinct inventory entries"
                        icon={Package}
                    />
                    <StatCard
                        label="Priced items"
                        value={`${Number(stats.priced_items || 0).toLocaleString('da-DK')} / ${Number(stats.unique_items || 0).toLocaleString('da-DK')}`}
                        description={`${Number(stats.unpriced_items || 0)} items without a price`}
                        icon={Tag}
                    />
                </div>

                <section className="rounded-2xl border border-white/[0.07] bg-[#0d1421] p-5">
                    <div className="mb-5 flex items-center gap-2">
                        <Search size={17} className="text-emerald-400" />
                        <h2 className="font-semibold text-white">Filter collection</h2>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-[2fr_1fr_1fr]">
                        <label>
                            <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                                Search items
                            </span>
                            <div className="relative">
                                <Search
                                    size={16}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={event => updateFilter(setSearch, event.target.value)}
                                    placeholder="Search your inventory..."
                                    className="w-full rounded-xl border border-white/10 bg-[#111714] py-3 pl-10 pr-3 text-sm text-white outline-none focus:border-emerald-500"
                                />
                            </div>
                        </label>

                        <label>
                            <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                                Category
                            </span>
                            <select
                                value={category}
                                onChange={event => updateFilter(setCategory, event.target.value)}
                                className="w-full rounded-xl border border-white/10 bg-[#111714] px-3 py-3 text-sm text-white outline-none focus:border-emerald-500"
                            >
                                {categories.map(value => (
                                    <option key={value} value={value}>{value}</option>
                                ))}
                            </select>
                        </label>

                        <label>
                            <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                                Game
                            </span>
                            <select
                                value={game}
                                onChange={event => updateFilter(setGame, event.target.value)}
                                className="w-full rounded-xl border border-white/10 bg-[#111714] px-3 py-3 text-sm text-white outline-none focus:border-emerald-500"
                            >
                                {games.map(value => (
                                    <option key={value} value={value}>{value}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                </section>

                <section>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-semibold text-white">
                                Your items
                            </h2>
                            <p className="mt-1 text-xs text-zinc-500">
                                {filteredItems.length.toLocaleString('da-DK')} matching inventory entries
                            </p>
                        </div>
                        <span className="text-xs text-zinc-500">
                            Page {safePage} of {pageCount}
                        </span>
                    </div>

                    {visibleItems.length > 0 ? (
                        <>
                            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                {visibleItems.map(item => (
                                    <ItemCard
                                        key={item.id}
                                        item={item}
                                        formatMoney={formatMoney}
                                    />
                                ))}
                            </div>

                            {pageCount > 1 && (
                                <div className="mt-7 flex items-center justify-center gap-3">
                                    <button
                                        type="button"
                                        disabled={safePage <= 1}
                                        onClick={() => setPage(current => Math.max(1, current - 1))}
                                        className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                        <ChevronLeft size={16} />
                                        Previous
                                    </button>

                                    <span className="text-xs tabular-nums text-zinc-500">
                                        {safePage} / {pageCount}
                                    </span>

                                    <button
                                        type="button"
                                        disabled={safePage >= pageCount}
                                        onClick={() => setPage(current => Math.min(pageCount, current + 1))}
                                        className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                        Next
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-[#0d1421] px-6 py-16 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
                                <Package size={25} />
                            </div>
                            <h3 className="mt-5 text-lg font-semibold text-white">
                                {items.length === 0
                                    ? 'No Steam Community inventory found'
                                    : 'No matching items'}
                            </h3>
                            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
                                {items.length === 0
                                    ? 'Connect your Steam account and sync your Community inventory to see your collection here.'
                                    : 'Try a different search term or change your filters.'}
                            </p>
                        </div>
                    )}
                </section>

                <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-[#0d1421] p-4">
                    <ArrowUpRight size={17} className="mt-0.5 shrink-0 text-emerald-400" />
                    <p className="text-xs leading-5 text-zinc-500">
                        Portfolio value is calculated from available item prices
                        multiplied by their quantities. Unpriced items are excluded
                        from the collection total.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}