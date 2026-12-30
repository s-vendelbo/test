import { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
    ArrowLeft,
    Search,
    ArrowUpDown,
    Package,
    ChevronRight,
    Library,
} from 'lucide-react';

export default function Category({ game = 'cs2', category, items = [] }) {
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('name');

    const filteredItems = useMemo(() => {
        let result = items.filter((item) =>
            (item.name || '').toLowerCase().includes(search.toLowerCase())
        );

        if (sortBy === 'name') {
            result.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        }

        return result;
    }, [items, search, sortBy]);

    return (
        <AppLayout title={category.name}>
            <Head title={`${category.name} - SkinVault Pro`} />

            <div className="mx-auto max-w-7xl space-y-8">
                <Link
                    href={`/${game}/library`}
                    className="inline-flex items-center gap-2 text-sm sv-muted transition hover:text-[var(--sv-accent)]"
                >
                    <ArrowLeft size={17} />
                    Back to Item Library
                </Link>

                <div className="relative overflow-hidden rounded-3xl border sv-border sv-surface p-7 sm:p-9">
                    <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />

                    <div className="relative">
                        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] sv-accent">
                            <Library size={17} />
                            SKINVAULT PRO
                        </div>

                        <h1 className="mt-4 text-3xl font-semibold tracking-tight sv-text sm:text-4xl">
                            {category.name}
                        </h1>

                        <p className="mt-3 text-sm text-zinc-400">
                            Explore the {category.name.toLowerCase()} database.
                        </p>

                        <div className="mt-6 inline-flex rounded-full border sv-border bg-white/5 px-4 py-2 text-xs text-zinc-400">
                            {items.length.toLocaleString()} Items
                        </div>
                    </div>
                </div>

                <section className="rounded-3xl border sv-border sv-surface p-6">
                    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                        <div>
                            <h2 className="text-2xl font-bold text-white">
                                Browse {category.name}
                            </h2>
                            <p className="mt-1 text-sm text-zinc-500">
                                Search and explore all available items.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                                />
                                <input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search items..."
                                    className="w-full rounded-xl border sv-border sv-surface py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-violet-500 sm:w-64"
                                />
                            </div>

                            <div className="relative">
                                <ArrowUpDown
                                    size={15}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                                />
                                <select
                                    value={sortBy}
                                    onChange={(event) => setSortBy(event.target.value)}
                                    className="w-full appearance-none rounded-xl border sv-border sv-surface py-3 pl-9 pr-8 text-sm text-white outline-none sm:w-40"
                                >
                                    <option value="name">Name A–Z</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <p className="mb-5 mt-7 text-sm text-zinc-400">
                        {filteredItems.length.toLocaleString()} items found
                    </p>

                    {filteredItems.length > 0 ? (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredItems.map((item, index) => {
                                const image = item.image_url || item.image;
                                const rarity = typeof item.rarity === 'object'
                                    ? item.rarity?.name
                                    : item.rarity;

                                const card = (
                                    <>
                                        <div className="flex h-44 items-center justify-center overflow-hidden bg-black/20 p-5">
                                            {image ? (
                                                <img
                                                    src={image}
                                                    alt={item.name}
                                                    loading="lazy"
                                                    className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                                                />
                                            ) : (
                                                <Package size={48} className="text-zinc-700" />
                                            )}
                                        </div>

                                        <div className="p-4">
                                            <h3 className="line-clamp-2 min-h-10 text-sm font-semibold text-white">
                                                {item.name}
                                            </h3>

                                            {rarity && (
                                                <p className="mt-2 text-xs text-zinc-500">
                                                    {rarity}
                                                </p>
                                            )}

                                            {item.market_price !== null && item.market_price !== undefined && (
                                                <p className="mt-3 text-sm font-bold text-emerald-400">
                                                    {item.currency || 'USD'} {item.market_price}
                                                </p>
                                            )}
                                        </div>

                                        {(category.id === 'collections' || item.market_item_id) && (
                                            <div className="flex items-center justify-between border-t sv-border px-4 py-3 text-xs font-semibold text-violet-400">
                                                {category.id === 'collections' ? 'View Collection' : 'View Market Item'}
                                                <ChevronRight size={15} />
                                            </div>
                                        )}
                                    </>
                                );

                                const cardClass = "group overflow-hidden rounded-2xl border sv-border sv-surface transition hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-xl";

                                if (category.id === 'collections' && item.slug) {
                                    return (
                                        <Link
                                            key={item.id || item.slug}
                                            href={`/${game}/collections/${item.slug}`}
                                            className={cardClass}
                                        >
                                            {card}
                                        </Link>
                                    );
                                }

                                if (item.market_item_id) {
                                    return (
                                        <Link
                                            key={item.id || `${item.name}-${index}`}
                                            href={`/${game}/market/${item.market_item_id}`}
                                            className={cardClass}
                                        >
                                            {card}
                                        </Link>
                                    );
                                }

                                return (
                                    <div
                                        key={item.id || `${item.name}-${index}`}
                                        className={cardClass}
                                    >
                                        {card}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-dashed sv-border py-16 text-center">
                            <Search size={30} className="mx-auto text-zinc-600" />
                            <p className="mt-3 text-sm text-zinc-400">
                                {search ? 'No items match your search.' : 'No items found in this category.'}
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}