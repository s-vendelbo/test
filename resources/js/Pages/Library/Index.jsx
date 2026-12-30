import { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
    Package,
    Sparkles,
    Layers,
    Sticker,
    UserRound,
    Trophy,
    Search,
    ArrowUpDown,
    ChevronRight,
    Library,
} from 'lucide-react';

const categories = [
    { id: 'cases', name: 'Cases', description: 'Weapon cases and containers', icon: Package, color: 'violet' },
    { id: 'charms', name: 'Charms', description: 'Weapon charms and accessories', icon: Sparkles, color: 'amber' },
    { id: 'collections', name: 'Drop Collections', description: 'Weapon skin collections only', icon: Layers, color: 'emerald' },
    { id: 'stickers', name: 'Stickers', description: 'Stickers and sticker collections', icon: Sticker, color: 'pink' },
    { id: 'agents', name: 'Agents', description: 'Characters and operators', icon: UserRound, color: 'blue' },
    { id: 'souvenir', name: 'Souvenir Packages', description: 'Souvenir packages', icon: Trophy, color: 'orange' },
    { id: 'autograph_capsules', name: 'Autograph Capsules', description: 'Player autograph capsules', icon: Package, color: 'blue' },
    { id: 'graffiti', name: 'Graffiti', description: 'Sprays and graffiti collections', icon: Sparkles, color: 'pink' },
    { id: 'pins', name: 'Pins', description: 'Collectible CS2 pins', icon: Trophy, color: 'amber' },
    { id: 'music_kit_boxes', name: 'Music Kits', description: 'Music kit containers', icon: Library, color: 'emerald' },
    { id: 'patch_capsules', name: 'Patches', description: 'Patch capsules', icon: Sticker, color: 'orange' },
    { id: 'souvenir_highlights', name: 'Souvenir Highlights', description: 'Souvenir highlight packages', icon: Trophy, color: 'violet' },
];

const colorStyles = {
    violet: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    pink: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    orange: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
};

export default function Index({ game = 'cs2',
    collections = [],
    specialCollections = {},
    crateCategories = {},
    stickers = [],
}) {
    const [activeCategory, setActiveCategory] = useState('collections');
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('name');

    const itemsByCategory = {
        cases: crateCategories.cases || [],
        charms: specialCollections.charms || [],
        collections,
        stickers: [
            ...stickers,
            ...(specialCollections.stickers || []),
        ],
        agents: specialCollections.agents || [],
        souvenir: crateCategories.souvenir || [],
        autograph_capsules: crateCategories.autograph_capsules || [],
        graffiti: [
            ...(crateCategories.graffiti || []),
            ...(specialCollections.graffiti || []),
        ],
        pins: crateCategories.pins || [],
        music_kit_boxes: crateCategories.music_kit_boxes || [],
        patch_capsules: crateCategories.patch_capsules || [],
        souvenir_highlights: crateCategories.souvenir_highlights || [],
    };

    const active = categories.find((category) => category.id === activeCategory);
    const activeItems = itemsByCategory[activeCategory] || [];

    const filteredItems = useMemo(() => {
        let result = [...activeItems].filter((item) => {
            const name = item.name || item.market_name || item.market_hash_name || '';
            return name.toLowerCase().includes(search.toLowerCase());
        });

        if (sortBy === 'name') {
            result.sort((a, b) => {
                const nameA = a.name || a.market_name || a.market_hash_name || '';
                const nameB = b.name || b.market_name || b.market_hash_name || '';
                return nameA.localeCompare(nameB);
            });
        }

        return result;
    }, [activeItems, search, sortBy]);

    const totalItems = Object.values(itemsByCategory).reduce(
        (total, items) => total + items.length,
        0
    );

    return (
        <AppLayout title="CS2 Item Library">
            <Head title="CS2 Item Library - SkinVault Pro" />

            <div className="mx-auto max-w-7xl space-y-8">
                <div className="relative overflow-hidden rounded-3xl border sv-border sv-surface p-7 sm:p-9">
                    <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />

                    <div className="relative">
                        <div className="flex items-center gap-2 text-sm font-semibold text-violet-400">
                            <Library size={17} />
                            SKINVAULT PRO
                        </div>

                        <h1 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
                            CS2 Item Library
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
                            Explore CS2 cases, weapon collections, stickers, charms, agents and collectibles in one place.
                        </p>

                        <div className="mt-6 flex flex-wrap gap-3 text-xs text-zinc-400">
                            <span className="rounded-full border sv-border bg-white/5 px-3 py-2">
                                {collections.length} Drop Collections
                            </span>
                            <span className="rounded-full border sv-border bg-white/5 px-3 py-2">
                                {totalItems.toLocaleString()} Loaded Items
                            </span>
                            <span className="rounded-full border sv-border bg-white/5 px-3 py-2">
                                {categories.length} Categories
                            </span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                   
{categories.map((category) => {
    const Icon = category.icon;
    const count = itemsByCategory[category.id]?.length || 0;

    return (
        <Link
            key={category.id}
            href={`/${game}/library/${category.id}`}
            className="group rounded-xl border p-3 sm:p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sv-border sv-surface hover:border-violet-500/30"
        >
            <div className="flex items-start justify-between">
                <div className={`rounded-xl border p-3 ${colorStyles[category.color]}`}>
                    <Icon size={18} />
                </div>

                <ChevronRight
                    size={18}
                    className="text-zinc-600 transition group-hover:text-white"
                />
            </div>

            <h2 className="mt-3 text-base font-bold text-white">
                {category.name}
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
                {category.description}
            </p>

            <div className="mt-4">
                <span className="text-xs text-zinc-500">
                    {count.toLocaleString()} items
                </span>
            </div>
        </Link>
    );
})}
                </div>

                <section className="rounded-3xl border sv-border sv-surface p-6">
                    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
                                Browse library
                            </p>
                            <h2 className="mt-2 text-2xl font-bold text-white">
                                {active?.name}
                            </h2>
                            <p className="mt-1 text-sm text-zinc-500">
                                {active?.description}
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
                                    placeholder={`Search ${active?.name.toLowerCase()}...`}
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

                    <div className="mb-5 mt-7">
                        <p className="text-sm text-zinc-400">
                            {filteredItems.length.toLocaleString()} {active?.name.toLowerCase()} found
                        </p>
                    </div>

                    {filteredItems.length > 0 ? (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredItems.map((item) => {
                                const name = item.name || item.market_name || item.market_hash_name || 'Unknown item';
                                const image = item.image_url || item.image;
                                const rarityName = typeof item.rarity === 'object'
                                    ? item.rarity?.name
                                    : item.rarity;

                                return (
                                    <div
                                        key={item.id || item.market_hash_name || item.slug || name}
                                        className="group overflow-hidden rounded-2xl border sv-border sv-surface transition hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-xl"
                                    >
                                        <div className="flex h-44 items-center justify-center overflow-hidden bg-black/20 p-5">
                                            {image ? (
                                                <img
                                                    src={image}
                                                    alt={name}
                                                    loading="lazy"
                                                    className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                                                />
                                            ) : (
                                                <Package size={48} className="text-zinc-700" />
                                            )}
                                        </div>

                                        <div className="p-4">
                                            <h3 className="line-clamp-2 min-h-10 text-sm font-semibold text-white">
                                                {name}
                                            </h3>

                                            {item.description && (
                                                <p className="mt-2 line-clamp-2 text-xs text-zinc-500">
                                                    {item.description}
                                                </p>
                                            )}

                                            {rarityName && (
                                                <p className="mt-2 text-xs text-zinc-500">
                                                    {rarityName}
                                                </p>
                                            )}
                                        </div>

                                        {activeCategory === 'collections' && (
                                            <Link
                                                href={`/${game}/collections/${item.slug}`}
                                                className="flex items-center justify-between border-t sv-border px-4 py-3 text-xs font-semibold text-violet-400 transition hover:bg-white/5"
                                            >
                                                View Collection
                                                <ChevronRight size={15} />
                                            </Link>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-dashed sv-border py-16 text-center">
                            <Search size={30} className="mx-auto text-zinc-600" />
                            <p className="mt-3 text-sm text-zinc-400">
                                {search
                                    ? `No ${active?.name.toLowerCase()} match your search.`
                                    : `No ${active?.name.toLowerCase()} found.`}
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}