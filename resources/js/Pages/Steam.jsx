import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { confirmAction } from '@/lib/appSettings';
import {
    ArrowLeft,
    CheckCircle2,
    ExternalLink,
    RefreshCw,
    Unplug,
    Gamepad2,
} from 'lucide-react';

export default function Steam({ steamAccount, communityItems = [], communityCollectionValueDkk = 0, communityPricedItemsCount = 0, flash = {} }) {
    const connected = steamAccount?.connected;

    const [communitySearch, setCommunitySearch] = React.useState('');
    const [communityCategory, setCommunityCategory] = React.useState('All');
    const [communityGame, setCommunityGame] = React.useState('All');
    const [communityPage, setCommunityPage] = React.useState(1);

    const getCategory = (type = '') => {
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
    };

    const getGame = (item) => {
        const gameTag = (item.tags || []).find(
            tag => tag.category === 'Game'
        );

        return gameTag?.localized_tag_name || 'Steam';
    };

    const communityGames = [
        'All',
        ...new Set(communityItems.map(getGame))
    ].sort((a, b) => a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b));

    const filteredCommunityItems = communityItems.filter(item => {
        const matchesSearch = (item.name || '')
            .toLowerCase()
            .includes(communitySearch.toLowerCase());

        const matchesCategory =
            communityCategory === 'All' ||
            getCategory(item.type) === communityCategory;

        const matchesGame =
            communityGame === 'All' ||
            getGame(item) === communityGame;

        return matchesSearch && matchesCategory && matchesGame;
    });

    const communityPageSize = 30;
    const communityPageCount = Math.max(
        1,
        Math.ceil(filteredCommunityItems.length / communityPageSize)
    );

    const paginatedCommunityItems = filteredCommunityItems.slice(
        (communityPage - 1) * communityPageSize,
        communityPage * communityPageSize
    );

    return (
        <AppLayout title="Steam Integration">
            <Head title="Steam Integration" />

            <div className="sb-steam-page relative min-h-screen overflow-hidden px-4 py-8 text-zinc-100 sm:px-8 sm:py-10">
    <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-emerald-500/[0.06] blur-[120px]" />
    <div className="pointer-events-none absolute -right-40 top-[500px] h-96 w-96 rounded-full bg-purple-500/[0.06] blur-[120px]" />

    <div className="relative mx-auto max-w-6xl">

                    <Link
                        href="/"
                        className="mb-8 inline-flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-xs font-medium text-zinc-400 transition hover:border-violet-400/25 hover:bg-violet-500/[0.06] hover:text-violet-300"
                    >
                        <ArrowLeft size={15} />
                        Back to dashboard
                    </Link>

                    <div className="relative mb-8 overflow-hidden rounded-3xl border border-violet-400/[0.13] bg-gradient-to-br from-[#1b1b30] via-[#131625] to-[#10121e] p-6 shadow-xl shadow-violet-950/10 sm:p-8">
                        <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full bg-violet-500/[0.10] blur-[80px]" />
                        <div className="relative">
                        <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">
                            External integrations
                        </div>

                        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                            Steam integration<span className="text-violet-400">.</span>
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
                            Connect your Steam account, sync game inventories and manage your Steam Community items in one place.
                        </p>
                        </div>
                    </div>

                    {flash.success && (
                        <div className="mb-5 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.07] px-5 py-4 text-sm text-emerald-200 shadow-lg shadow-emerald-950/10">
                            {flash.success}
                        </div>
                    )}

                    {flash.error && (
                        <div className="mb-5 rounded-2xl border border-rose-400/20 bg-rose-400/[0.07] px-5 py-4 text-sm text-rose-200 shadow-lg shadow-rose-950/10">
                            {flash.error}
                        </div>
                    )}

                    <section className="relative overflow-hidden rounded-3xl border border-emerald-400/[0.13] bg-gradient-to-br from-[#172321] via-[#111a1b] to-[#111321] p-6 shadow-xl shadow-emerald-950/10 sm:p-8">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-400 shadow-lg shadow-emerald-950/20">
                                    <Gamepad2 size={27} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-semibold text-white">
                                        Steam account
                                    </h2>
                                    <p className="mt-1 text-xs text-zinc-500">
                                        Counter-Strike 2 · App ID 730
                                    </p>
                                </div>
                            </div>

                            <div className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-bold uppercase tracking-wider ${
    connected
        ? 'border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300'
        : 'border-zinc-400/15 bg-zinc-400/[0.06] text-zinc-400'
}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${
        connected ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-zinc-500'
    }`} />
                                {connected ? 'Connected' : 'Not connected'}
                            </div>
                        </div>

                        <div className="my-7 border-t border-white/[0.06]" />

                        {connected ? (
                            <div>
                                <div className="flex flex-wrap items-center gap-4">
                                    {steamAccount.avatar ? (
                                        <img
                                            src={steamAccount.avatar}
                                            alt="Steam avatar"
                                            className="h-16 w-16 rounded-2xl border border-emerald-400/20 object-cover shadow-lg shadow-black/20"
                                        />
                                    ) : (
                                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04] text-xl font-bold text-zinc-500">?</div>
                                    )}

                                    <div>
                                        <div className="text-base font-semibold text-white">
                                            {steamAccount.name || 'Steam user'}
                                        </div>

                                        <div className="mt-1 text-xs text-zinc-500">
                                            SteamID64: {steamAccount.steam_id}
                                        </div>

                                        <a
                                            href={steamAccount.profile_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300"
                                        >
                                            View Steam profile
                                            <ExternalLink size={12} />
                                        </a>
                                    </div>
                                </div>

                                <div className="mt-7 rounded-2xl border border-emerald-400/[0.10] bg-black/20 p-5 shadow-inner shadow-black/20">
                                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                                        <CheckCircle2 size={15} className="text-emerald-400" />
                                        Steam account linked
                                    </div>

                                    <p className="mt-2 text-xs leading-5 text-zinc-500">
                                        Your Steam identity is connected. Inventory importing requires the selected game inventory to be publicly visible.
                                    </p>

                                    <p className="mt-2 text-[10px] text-zinc-600">
                                        Last sync: {steamAccount.synced_at || 'Not synced yet'}
                                    </p>
                                </div>

                                <div className="mt-6 flex flex-wrap gap-3">
                                    <button
                                        onClick={() => router.post('/steam/sync')}
                                        className="group flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-gradient-to-r from-emerald-400 to-emerald-300 px-5 py-3 text-xs font-bold text-[#07120e] shadow-lg shadow-emerald-950/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-emerald-400/20"
                                    >
                                        <RefreshCw size={15} />
                                        Sync CS2 inventory
                                    </button>
                                    <button
                                        onClick={() => router.post('/steam/sync', { game: 'rust' })}
                                        className="group flex items-center gap-2 rounded-xl border border-orange-400/20 bg-orange-400/[0.08] px-5 py-3 text-xs font-bold text-orange-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-400/40 hover:bg-orange-400/[0.15]"
                                    >
                                        <RefreshCw size={15} />
                                        Sync Rust inventory
                                    </button>

<button
    onClick={() => router.post('/steam/sync', { game: 'tf2' })}
    className="group flex items-center gap-2 rounded-xl border border-blue-400/20 bg-blue-400/[0.08] px-5 py-3 text-xs font-bold text-blue-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400/40 hover:bg-blue-400/[0.15]"
>
    <RefreshCw size={15} />
    Sync TF2 inventory
</button>

                                    <button
    onClick={() => {
        if (confirmAction('Disconnect your Steam account? Existing portfolio items will be preserved.')) {
            router.delete('/steam/disconnect');
        }
    }}
    className="flex items-center gap-2 rounded-xl border border-red-400/15 bg-red-400/[0.04] px-5 py-3 text-xs font-semibold text-zinc-400 transition-all duration-200 hover:-translate-y-0.5 hover:border-red-400/40 hover:bg-red-400/[0.10] hover:text-red-300"
>
    <Unplug size={15} />
    Disconnect
</button>
                                </div>
                            </div>
                        ) : (
                            <div>
                                <p className="max-w-xl text-sm leading-6 text-zinc-400">
                                    Link your Steam account securely through Steam's official sign-in flow. SkinBuddy will receive your public Steam identity and use it to look up your CS2 inventory.
                                </p>

                                <a
                                    href="/steam/redirect"
                                    className="mt-6 inline-flex items-center gap-2 rounded-xl border border-emerald-300/30 bg-gradient-to-r from-emerald-400 to-emerald-300 px-5 py-3 text-xs font-bold text-[#07120e] shadow-lg shadow-emerald-950/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-emerald-400/20"
                                >
                                    <Gamepad2 size={16} />
                                    Connect with Steam
                                </a>
                            </div>
                        )}
                    </section>


<section className="relative mt-6 overflow-hidden rounded-3xl border border-purple-400/[0.13] bg-gradient-to-br from-[#1b1929] via-[#131622] to-[#111321] p-5 shadow-xl shadow-purple-950/10 sm:p-8">
    <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
            <h2 className="text-lg font-semibold tracking-tight text-white">
                Steam Community inventory
            </h2>
            <p className="mt-1 text-xs leading-5 text-zinc-400">
                Account-level Steam items, separate from game inventories.
            </p>
        </div>

        <button
            onClick={() => router.post('/steam/community-sync')}
            disabled={!connected}
            className="flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.08] px-5 py-3 text-xs font-bold text-emerald-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-emerald-400/[0.15] disabled:cursor-not-allowed disabled:opacity-40"
        >
            <RefreshCw size={15} />
            Sync Community inventory
        </button>

        <button
            onClick={() => router.post('/steam/community-prices')}
            disabled={!connected}
          className="flex items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-400/[0.08] px-5 py-3 text-xs font-bold text-violet-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-400/40 hover:bg-violet-400/[0.14] disabled:cursor-not-allowed disabled:opacity-40"
        >
            <RefreshCw size={15} />
            Update market prices
        </button>

    </div>

    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-purple-400/20 bg-gradient-to-br from-purple-500/[0.12] to-purple-500/[0.02] p-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">Estimated collection value</p>
            <p className="mt-2 text-2xl font-bold text-purple-300">
                {new Intl.NumberFormat('da-DK', {
                    style: 'currency',
                    currency: 'DKK',
                }).format(Number(communityCollectionValueDkk || 0))}
            </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.05] to-transparent p-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">Items with market prices</p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-white">
                {communityPricedItemsCount} / {communityItems.length}
            </p>
        </div>
    </div>

    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
<input
    type="text"
    value={communitySearch}
    onChange={e => {
        setCommunitySearch(e.target.value);
        setCommunityPage(1);
    }}
    placeholder="Search items..."
    className="w-full rounded-xl border border-white/[0.09] bg-[#0c101b] px-4 py-3.5 text-xs text-white placeholder:text-zinc-600 outline-none transition focus:border-violet-400/50 focus:bg-violet-500/[0.04] focus:ring-2 focus:ring-violet-500/10"
/>
        <select
            value={communityCategory}
            onChange={e => {
                setCommunityCategory(e.target.value);
                setCommunityPage(1);
            }}
            className="w-full rounded-xl border border-white/[0.09] bg-[#0c101b] px-4 py-3.5 text-xs text-white outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/10"
        >
            {['All', 'Trading Cards', 'Stickers', 'Emoticons', 'Profile Items', 'Other'].map(category => (
                <option key={category} value={category}>
                    {category === 'All' ? 'All categories' : category}
                </option>
            ))}
        </select>

      <select
    value={communityGame}
    onChange={e => {
        setCommunityGame(e.target.value);
        setCommunityPage(1);
    }}
    className="w-full rounded-xl border border-white/[0.09] bg-[#0c101b] px-4 py-3.5 text-xs text-white outline-none transition focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/10"
>
    {communityGames.map(game => (
        <option key={game} value={game}>
            {game === 'All' ? 'All games' : game}
        </option>
    ))}
</select>
    </div>

    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[11px] text-zinc-500">
        <span>
            Showing {filteredCommunityItems.length === 0 ? 0 : (communityPage - 1) * communityPageSize + 1}
            {'–'}
            {Math.min(communityPage * communityPageSize, filteredCommunityItems.length)}
            {' '}of {filteredCommunityItems.length} items
        </span>
        <span>{communityItems.length} imported total</span>
    </div>

    {paginatedCommunityItems.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {paginatedCommunityItems.map(item => (
                <div
                    key={`${item.app_id}-${item.context_id}-${item.asset_id}`}
                    className="group relative flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-white/[0.045] to-transparent p-4 transition-all duration-300 hover:-translate-y-1 hover:border-purple-400/30 hover:bg-purple-500/[0.04] hover:shadow-lg hover:shadow-purple-950/20"
                >
                    {item.icon_url ? (
                        <img
                            src={`https://community.cloudflare.steamstatic.com/economy/image/${item.icon_url}/64fx64f`}
                            alt=""
                            loading="lazy"
                            className="h-14 w-14 shrink-0 object-contain drop-shadow-[0_5px_8px_rgba(0,0,0,0.4)] transition-transform duration-300 group-hover:scale-110"
                        />
                    ) : (
                        <div className="h-14 w-14 shrink-0 rounded-xl border border-white/[0.07] bg-white/[0.04]" />
                    )}

                    <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-white">
                            {item.name || 'Unknown item'}
                        </div>
                        <div className="mt-1 truncate text-[10px] text-zinc-500">
                            {getCategory(item.type)} · {getGame(item)}
                        </div>
                        <div className="mt-1 text-[10px] text-zinc-600">
                            Quantity: {item.quantity}
                        </div>
                        <div className="mt-1 text-xs font-semibold text-emerald-300">
                            {item.market_price_dkk !== null && item.market_price_dkk !== undefined
                                ? new Intl.NumberFormat('da-DK', {
                                    style: 'currency',
                                    currency: 'DKK',
                                }).format(Number(item.market_price_dkk))
                                : 'Price unavailable'}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    ) : (
        <p className="mt-5 rounded-2xl border border-dashed border-violet-400/[0.18] bg-violet-500/[0.025] p-10 text-center text-sm text-zinc-400">
            No matching items found.
        </p>
    )}

    {communityPageCount > 1 && (
        <div className="mt-6 flex items-center justify-between">
            <button
                onClick={() => setCommunityPage(page => Math.max(1, page - 1))}
                disabled={communityPage === 1}
                className="rounded-xl border border-white/[0.09] bg-white/[0.03] px-5 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-purple-400/30 hover:bg-purple-500/[0.08] disabled:cursor-not-allowed disabled:opacity-30"
            >
                Previous
            </button>

            <span className="text-xs text-zinc-500">
                Page {communityPage} of {communityPageCount}
            </span>

            <button
                onClick={() => setCommunityPage(page => Math.min(communityPageCount, page + 1))}
                disabled={communityPage === communityPageCount}
                className="rounded-xl border border-white/[0.09] bg-white/[0.03] px-5 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-violet-400/30 hover:bg-violet-500/[0.08] disabled:cursor-not-allowed disabled:opacity-30"
            >
                Next
            </button>
        </div>
    )}
</section>

                </div>
            </div>
        </AppLayout>
    );
}