import AppLayout from '@/Layouts/AppLayout';
import { Head, Link } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { Package, ArrowUpRight, Search } from 'lucide-react';

const categoryList = [
    'Cases',
    'Weapon Collections',
    'Stickers',
    'Charms',
    'Graffiti',
    'Agents',
    'Souvenir',
    'Misc',
];

export default function Index({
    game,
    collections = [],
    categories = categoryList,
    categoryCounts = {},
}) {
    const [activeCategory, setActiveCategory] = useState('Cases');
    const [search, setSearch] = useState('');

    const gameName = {
        cs2: 'Counter-Strike 2',
        rust: 'Rust',
        tf2: 'Team Fortress 2',
    }[game] || game.toUpperCase();

    const visibleCollections = useMemo(() => {
        return collections.filter((collection) => {
            const matchesCategory = collection.category === activeCategory;
            const matchesSearch = collection.name
                .toLowerCase()
                .includes(search.toLowerCase());

            return matchesCategory && matchesSearch;
        });
    }, [collections, activeCategory, search]);

    return (
        <AppLayout>
            <Head title={`${gameName} Collections`} />

            <div className="space-y-8">
                <div>
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] sv-accent">{gameName} / Item catalogue</p>
                    <h1 className="text-3xl font-semibold tracking-tight sv-text">
                        Collections
                    </h1>

                    <p className="mt-2 text-sm leading-6 sv-muted">
                        Explore collections, cases, weapon finishes and more.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {categories.map((category) => {
                        const active = activeCategory === category;
                        const count = categoryCounts[category] ?? 0;

                        return (
                            <button
                                key={category}
                                type="button"
                                onClick={() => {
                                    setActiveCategory(category);
                                    setSearch('');
                                }}
                                className={`rounded-xl border px-4 py-4 text-left transition ${
                                    active
                                        ? 'border-indigo-400 bg-indigo-500/15 text-indigo-300'
                                        : 'border-white/10 bg-[#17191e] text-white hover:border-white/20 hover:bg-[#1d2027]'
                                }`}
                            >
                                <span className="block text-sm font-bold">
                                    {category}
                                </span>

                                <span className="mt-1 block text-xs text-gray-400">
                                    {count} {count === 1 ? 'collection' : 'collections'}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
                            Browse category
                        </p>

                        <h2 className="mt-1 text-2xl font-bold text-white">
                            {activeCategory}
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                            {visibleCollections.length} collections shown
                        </p>
                    </div>

                    <div className="relative w-full sm:max-w-xs">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder={`Search ${activeCategory.toLowerCase()}...`}
                            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-10 pr-4 text-sm text-white placeholder-gray-500 outline-none transition focus:border-indigo-400/60 focus:bg-white/[0.07]"
                        />
                    </div>
                </div>

                {visibleCollections.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center">
                        <Package className="mx-auto h-12 w-12 text-gray-600" />

                        <h3 className="mt-4 text-lg font-semibold text-white">
                            {search ? 'No matching collections' : 'Nothing here yet'}
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                            {search
                                ? 'Try a different search term.'
                                : 'There are currently no collections in this category.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {visibleCollections.map((collection) => (
                            <Link
                                key={collection.id}
                                href={`/${game}/collections/${collection.slug}`}
                                className="group relative isolate overflow-hidden rounded-2xl border border-white/10 bg-[#111318] transition duration-300 hover:-translate-y-1 hover:border-indigo-400/50 hover:shadow-xl hover:shadow-indigo-950/20"
                            >
                                <div className="relative aspect-[5/4] overflow-hidden">
                                    {collection.image_url ? (
                                        <img
                                            src={collection.image_url}
                                            alt={collection.name}
                                            loading="lazy"
                                            className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gray-800 to-gray-950">
                                            <Package className="h-14 w-14 text-gray-600" />
                                        </div>
                                    )}

                                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />

                                    <div className="absolute left-3 top-3">
                                        <span className="rounded-md border border-white/15 bg-black/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-200 backdrop-blur-md">
                                            {activeCategory}
                                        </span>
                                    </div>

                                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                                        <div className="min-w-0">
                                            <h3 className="text-base font-bold leading-snug text-white drop-shadow-lg">
                                                {collection.name}
                                            </h3>
                                        </div>

                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white opacity-70 backdrop-blur transition group-hover:border-indigo-400 group-hover:bg-indigo-500 group-hover:opacity-100">
                                            <ArrowUpRight className="h-4 w-4" />
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
