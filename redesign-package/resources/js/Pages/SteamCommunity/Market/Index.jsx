import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import {
    Search,
    SlidersHorizontal,
    ArrowUpDown,
    ShoppingBag,
    Package,
    Tag,
    TrendingUp,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
} from 'lucide-react';

function StatCard({ label, value, icon: Icon, description }) {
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

function ItemImage({ src, name }) {
    const [failed, setFailed] = useState(false);

    let imageUrl = src;

    if (src && !src.startsWith('http')) {
        imageUrl = `https://community.cloudflare.steamstatic.com/economy/image/${src}`;
    }

    return (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.07] bg-[#111923]">
            {imageUrl && !failed ? (
                <img
                    src={imageUrl}
                    alt={name}
                    loading="lazy"
                    className="h-full w-full object-contain p-2"
                    onError={() => setFailed(true)}
                />
            ) : (
                <Package size={28} className="text-zinc-600" />
            )}
        </div>
    );
}

export default function Index({ items, types = [], filters = {}, catalogueStats = {} }) {
    const { formatMoney } = useCurrency('DKK');

    const [search, setSearch] = useState(filters.search || '');
    const [type, setType] = useState(filters.type || '');
    const [sort, setSort] = useState(filters.sort || 'popular');

    const applyFilters = (event) => {
        event?.preventDefault();

        router.get('/steam-community/market', {
            search,
            type,
            sort,
        }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const clearFilters = () => {
        setSearch('');
        setType('');
        setSort('popular');

        router.get('/steam-community/market', {}, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const formatDate = (date) => {
        if (!date) return 'Not yet synced';

        return new Date(date).toLocaleString('da-DK', {
            dateStyle: 'medium',
            timeStyle: 'short',
        });
    };

    const paginationLinks = items?.links || [];
    const itemList = items?.data || [];

    return (
        <AppLayout title="Steam Community Market">
            <Head title="Steam Community Market | SkinVault Pro" />

            <div className="sb-steam-market space-y-7">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
                            <ShoppingBag size={14} />
                            Steam Community
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                            Market Explorer
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm text-zinc-500">
                            Explore the Steam Community Market catalogue,
                            discover items and compare available market prices.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 self-start rounded-xl border border-white/[0.07] bg-[#0d1421] px-3 py-2 text-xs text-zinc-400">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        Steam Community · App 753
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <StatCard
                        label="Catalogue items"
                        value={Number(catalogueStats.total || 0).toLocaleString('da-DK')}
                        icon={Package}
                        description="Items indexed in the catalogue"
                    />
                    <StatCard
                        label="Items with prices"
                        value={Number(catalogueStats.priced || 0).toLocaleString('da-DK')}
                        icon={Tag}
                        description="Items with a recorded DKK price"
                    />
                    <StatCard
                        label="Last catalogue sync"
                        value={catalogueStats.last_synced_at
                            ? formatDate(catalogueStats.last_synced_at)
                            : 'Not synced'}
                        icon={RefreshCw}
                        description="Most recent catalogue update"
                    />
                </div>

                <section className="rounded-2xl border border-white/[0.07] bg-[#0d1421] p-5">
                    <div className="mb-5 flex items-center gap-2">
                        <SlidersHorizontal size={17} className="text-emerald-400" />
                        <h2 className="font-semibold text-white">
                            Find market items
                        </h2>
                    </div>

                    <form onSubmit={applyFilters} className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_auto]">
                        <label className="block">
                            <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                                Search
                            </span>
                            <div className="relative">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                                />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search Steam items..."
                                    className="w-full rounded-xl border border-white/10 bg-[#111714] py-3 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500"
                                />
                            </div>
                        </label>

                        <label className="block">
                            <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                                Item type
                            </span>
                            <select
                                value={type}
                                onChange={(event) => setType(event.target.value)}
                                className="w-full rounded-xl border border-white/10 bg-[#111714] px-3 py-3 text-sm text-white outline-none focus:border-emerald-500"
                            >
                                <option value="">All types</option>
                                {types.map((itemType) => (
                                    <option key={itemType} value={itemType}>
                                        {itemType}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="block">
                            <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                                Sort by
                            </span>
                            <select
                                value={sort}
                                onChange={(event) => setSort(event.target.value)}
                                className="w-full rounded-xl border border-white/10 bg-[#111714] px-3 py-3 text-sm text-white outline-none focus:border-emerald-500"
                            >
                                <option value="popular">Most popular</option>
                                <option value="price_low">Lowest price</option>
                                <option value="price_high">Highest price</option>
                                <option value="name">Name</option>
                            </select>
                        </label>

                        <div className="flex items-end gap-2">
                            <button
                                type="submit"
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-black transition hover:bg-emerald-400"
                            >
                                <Search size={16} />
                                Search
                            </button>
                            <button
                                type="button"
                                onClick={clearFilters}
                                title="Clear filters"
                                className="rounded-xl border border-white/10 px-3 py-3 text-zinc-400 transition hover:bg-white/[0.05] hover:text-white"
                            >
                                <RefreshCw size={16} />
                            </button>
                        </div>
                    </form>
                </section>

                <section>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-semibold text-white">
                                Market catalogue
                            </h2>
                            <p className="mt-1 text-xs text-zinc-500">
                                {Number(items?.total || 0).toLocaleString('da-DK')} matching items
                            </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                            <ArrowUpDown size={14} />
                            Sorted by {sort.replace('_', ' ')}
                        </div>
                    </div>

                    {itemList.length > 0 ? (
                        <>
                            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                {itemList.map((item) => (
                                    <article
                                        key={item.id}
                                        className="flex gap-4 rounded-2xl border border-white/[0.07] bg-[#0d1421] p-4 transition hover:border-emerald-500/30"
                                    >
                                        <ItemImage
                                            src={item.icon_url}
                                            name={item.name}
                                        />

                                        <div className="min-w-0 flex-1">
                                            <h3 className="line-clamp-2 text-sm font-semibold text-white">
                                                {item.name || item.market_hash_name}
                                            </h3>

                                            <p className="mt-1 truncate text-xs text-zinc-500">
                                                {item.type || 'Steam Community item'}
                                            </p>

                                            <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                                                <div>
                                                    <p className="text-[10px] uppercase tracking-wider text-zinc-600">
                                                        Lowest price
                                                    </p>
                                                    <p className="mt-1 text-sm font-bold tabular-nums text-emerald-400">
                                                        {item.lowest_price_dkk !== null
                                                            ? formatMoney(item.lowest_price_dkk, 'DKK')
                                                            : 'Unavailable'}
                                                    </p>
                                                </div>

                                                <div className="text-right">
                                                    <p className="text-[10px] uppercase tracking-wider text-zinc-600">
                                                        Listings
                                                    </p>
                                                    <p className="mt-1 text-sm font-medium tabular-nums text-zinc-300">
                                                        {Number(item.sell_listings || 0).toLocaleString('da-DK')}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>

                            {paginationLinks.length > 3 && (
                                <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
                                    {paginationLinks.map((link, index) => {
                                        const label = link.label
                                            .replace('&laquo;', '‹')
                                            .replace('&raquo;', '›')
                                            .replace(/<[^>]*>/g, '');

                                        return link.url ? (
                                            <Link
                                                key={index}
                                                href={link.url}
                                                preserveScroll
                                                className={`rounded-lg border px-3 py-2 text-xs transition ${
                                                    link.active
                                                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                                                        : 'border-white/10 text-zinc-400 hover:bg-white/[0.05] hover:text-white'
                                                }`}
                                            >
                                                {label}
                                            </Link>
                                        ) : (
                                            <span
                                                key={index}
                                                className="rounded-lg border border-white/[0.05] px-3 py-2 text-xs text-zinc-700"
                                            >
                                                {label}
                                            </span>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-[#0d1421] px-6 py-16 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
                                <ShoppingBag size={25} />
                            </div>
                            <h3 className="mt-5 text-lg font-semibold text-white">
                                {Number(catalogueStats.total || 0) === 0
                                    ? 'Catalogue not populated yet'
                                    : 'No matching items'}
                            </h3>
                            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
                                {Number(catalogueStats.total || 0) === 0
                                    ? 'The Steam Community catalogue database is ready, but no market items have been imported yet. Once a supported catalogue data source is connected, items will appear here.'
                                    : 'Try changing your search terms or filters to find other Steam Community items.'}
                            </p>
                            {Number(catalogueStats.total || 0) > 0 && (
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="mt-5 rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 transition hover:bg-white/[0.05]"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    )}
                </section>

                <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-[#0d1421] p-4">
                    <TrendingUp size={17} className="mt-0.5 shrink-0 text-emerald-400" />
                    <p className="text-xs leading-5 text-zinc-500">
                        Prices are displayed in your selected currency.
                        Catalogue prices and listing counts depend on the
                        latest successfully imported Steam Community Market data.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}