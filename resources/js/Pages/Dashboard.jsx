import React, { useEffect, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
    Activity,
    ArrowDownRight,
    ArrowRight,
    ArrowUpRight,
    BrainCircuit,
    Layers3,
    Package,
    TrendingDown,
    TrendingUp,
    Sparkles,
} from 'lucide-react';

const getSavedCurrency = () => {
    try {
        const settings = JSON.parse(localStorage.getItem('skinvault:settings') || '{}');
        return settings.currency || 'EUR';
    } catch {
        return 'EUR';
    }
};


const number = (value) =>
    new Intl.NumberFormat('da-DK', {
        maximumFractionDigits: 0,
    }).format(Number(value || 0));

function SectionHeader({ icon: Icon, title, subtitle, href, accent = 'violet' }) {
    const colors = {
        violet: 'text-violet-400',
        emerald: 'text-emerald-400',
        rose: 'text-rose-400',
        sky: 'text-sky-400',
        amber: 'text-amber-400',
    };

    return (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
                <div className={`mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] ${colors[accent]}`}>
                    <Icon size={14} />
                    Market intelligence
                </div>
                <h2 className="text-lg font-semibold text-white">{title}</h2>
                <p className="mt-1 text-xs text-zinc-400">{subtitle}</p>
            </div>

           {href && (
    <Link
        href={href}
        className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/[0.08] px-4 py-2.5 text-xs font-semibold text-violet-300 transition hover:border-violet-400/40 hover:bg-violet-500/[0.14]"
    >
        Explore market <ArrowRight size={14} />
    </Link>
)}
        </div>
    );
}

function SkinCard({ item, type = 'listed', formatMoney, game }) {
    const change = Number(item.change_percent || 0);
    const positive = change > 0;

    const name =
        item.market_name ||
        item.market_hash_name ||
        'Unknown skin';

    const image = item.image_url;

    return (
        <Link
            href={game === 'steam' ? `/steam-community/market?search=${encodeURIComponent(item.market_hash_name || item.market_name || item.name || '')}` : `/${game}/market/${item.id}`}
            className="group relative flex w-[220px] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111321] transition duration-200 hover:-translate-y-1 hover:border-violet-400/30 hover:bg-[#17192b] sm:w-[245px]"
        >
            <div className="relative flex h-[155px] items-center justify-center overflow-hidden bg-gradient-to-br from-[#22243a] via-[#181a2b] to-[#10111d] p-5">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.12),transparent_70%)]" />
                {image ? (
                    <img
                        src={image}
                        alt={name}
                        loading="lazy"
                        className="relative z-10 h-full w-full object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)] transition duration-500 group-hover:scale-110"
                    />
                ) : (
                    <Package size={38} className="text-zinc-700" />
                )}

                {type === 'movement' && (
                    <div className={`absolute right-3 top-3 flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                        positive
                            ? 'bg-emerald-400/15 text-emerald-400'
                            : 'bg-rose-400/15 text-rose-400'
                    }`}>
                        {positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                        {positive ? '+' : ''}{change.toFixed(2)}%
                    </div>
                )}

                {type === 'ai' && (
                    <div className="absolute right-3 top-3 flex items-center gap-1 rounded-lg border border-violet-400/20 bg-violet-500/15 px-2 py-1 text-[10px] font-bold text-violet-300">
                        <Sparkles size={12} />
                        AI PICK
                    </div>
                )}
            </div>

            <div className="relative flex flex-1 flex-col p-4">
                <h3 className="min-h-[36px] text-xs font-semibold leading-5 text-zinc-100 line-clamp-2">
                    {name}
                </h3>

                <div className="mt-auto flex items-end justify-between gap-2 border-t border-white/[0.06] pt-3">
                    <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">{game === 'steam' ? 'Item value' : 'Market price'}</p>
                        <p className="mt-1 text-base font-extrabold tracking-tight text-white">
                            {formatMoney(item.min_price)}
                        </p>
                    </div>

                    {type === 'listed' && (
                        <div className="text-right">
                            <p className="text-[10px] text-zinc-500">{game === 'steam' ? 'Quantity' : 'Listings'}</p>
                            <p className="mt-1 text-sm font-semibold text-sky-300">
                                {number(item.quantity)}
                            </p>
                        </div>
                    )}

                    {type === 'movement' && (
                        <div className={`text-right text-[11px] font-semibold ${
                            positive ? 'text-emerald-400' : 'text-rose-400'
                        }`}>
                            {positive ? 'Gaining' : 'Declining'}
                        </div>
                    )}
                </div>
            </div>
        </Link>
    );
}

function AiCard({ item, formatMoney, game }) {
    const profit = Number(item.net_profit || 0);
    const roi = Number(item.expected_roi || 0);
    const confidence = item.confidence_score;
    const predicted = Number(item.predicted_price || 0);
    const current = Number(item.current_price || item.min_price || 0);

    return (
        <Link
            href={game === 'steam' ? `/steam-community/market?search=${encodeURIComponent(item.market_hash_name || item.market_name || item.name || '')}` : `/${game}/market/${item.id}`}
            className="group relative w-[250px] shrink-0 overflow-hidden rounded-2xl border border-violet-400/[0.18] bg-gradient-to-br from-[#211a38] via-[#171629] to-[#111321] p-4 shadow-lg shadow-violet-950/10 transition-all duration-300 hover:-translate-y-1.5 hover:border-violet-400/45 hover:shadow-xl hover:shadow-violet-900/20 sm:w-[275px]"
        >
            <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black/20">
                    {item.image_url ? (
                        <img
                            src={item.image_url}
                            alt={item.market_name || item.market_hash_name}
                            loading="lazy"
                            className="h-full w-full object-contain"
                        />
                    ) : (
                        <BrainCircuit size={22} className="text-violet-400" />
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-semibold leading-5 text-white">
                        {item.market_name || item.market_hash_name}
                    </p>
                    <p className="mt-1 text-[10px] text-violet-300">
                        {item.horizon_days} day prediction
                    </p>
                </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
                <div>
                    <p className="text-[10px] text-zinc-500">Current price</p>
                    <p className="mt-1 text-xs font-semibold text-white">
                        {formatMoney(current)}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] text-zinc-500">Predicted price</p>
                    <p className="mt-1 text-xs font-semibold text-violet-300">
                        {formatMoney(predicted)}
                    </p>
                </div>
            </div>

            <div className="mt-4 rounded-xl border border-emerald-400/10 bg-emerald-400/[0.06] p-3">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-zinc-400">Expected net profit</span>
                    <span className={`text-sm font-bold ${profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {profit > 0 ? '+' : ''}{formatMoney(profit)}
                    </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500">Expected ROI</span>
                    <span className={`text-xs font-semibold ${roi >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {roi > 0 ? '+' : ''}{roi.toFixed(2)}%
                    </span>
                </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[10px] text-zinc-500">
                <span>Model confidence</span>
                <span className="font-semibold text-violet-300">
                    {confidence !== null && confidence !== undefined
                        ? `${confidence}%`
                        : 'Not available'}
                </span>
            </div>

            {confidence !== null && confidence !== undefined && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                        className="h-full rounded-full bg-violet-400"
                        style={{ width: `${Math.min(100, Math.max(0, Number(confidence)))}%` }}
                    />
                </div>
            )}
        </Link>
    );
}

function HorizontalSection({ children, emptyText }) {
    const hasItems = React.Children.count(children) > 0;

    return (
        <div className="relative">
            {hasItems ? (
                <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 pt-1 [scrollbar-width:thin] [scrollbar-color:rgba(139,92,246,0.3)_transparent]">
                    {children}
                </div>
            ) : (
                <div className="flex min-h-[150px] items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-5 text-center">
                    <p className="text-xs text-zinc-500">{emptyText}</p>
                </div>
            )}
        </div>
    );
}

export default function Dashboard({
    game = 'cs2',
    auth,
    marketOverview = {},
    stats = {},
    categoryBreakdown = [],
    gameBreakdown = [],
    topItems = [],
    steamAccount = {},
}) {
    const { formatMoney } = useCurrency();

    const mostListed = marketOverview.mostListed || [];
    const gainers = marketOverview.gainers || [];
    const losers = marketOverview.losers || [];
    const aiMarket = marketOverview.aiMarket || [];
    const collections = marketOverview.collections || [];

    const totalListed = mostListed.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    return (
        <AppLayout title={game === 'steam' ? 'Steam Account' : 'Market Overview'}>
            <Head title={game === 'steam' ? 'Steam Account | SkinBuddy' : 'Market Overview | SkinBuddy'} />

            <div className="space-y-7">
                <header className="relative overflow-hidden rounded-2xl border sv-border sv-surface">
                    <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                        <div className="min-w-0">
                            <div className="mb-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] sv-accent">
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--sv-accent)]" />
                                {game === 'steam' ? 'Steam Community / Inventory' : `${game.toUpperCase()} / Market intelligence`}
                            </div>
                            <h1 className="max-w-3xl text-3xl font-semibold leading-tight tracking-[-0.035em] sv-text sm:text-4xl">
                                {game === 'steam' ? 'Your Steam inventory, in focus.' : 'The market, without the noise.'}
                            </h1>
                            <p className="mt-3 max-w-2xl text-sm leading-6 sv-muted">
                                {game === 'steam'
                                    ? 'A clear view of your collection, estimated value and item activity.'
                                    : 'Follow price movement, discover active listings and separate market signals from forecasts.'}
                            </p>
                        </div>
                        <Link
                            href={game === 'steam' ? '/steam-community/market' : `/${game}/market`}
                            className="group inline-flex w-full items-center justify-center gap-2 rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-4 py-3 text-sm font-medium sv-text transition hover:border-[var(--sv-accent)] hover:bg-[var(--sv-accent-soft)] sm:w-auto"
                        >
                            {game === 'steam' ? 'Explore Steam Market' : 'Explore market'}
                            <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                        </Link>
                    </div>
                    <div className="h-px bg-gradient-to-r from-[var(--sv-accent)]/50 via-[var(--sv-border)] to-transparent" />
                    <div className="flex flex-wrap gap-x-6 gap-y-2 px-5 py-3 text-[10px] font-medium uppercase tracking-[0.13em] sv-muted sm:px-7">
                        <span>Live listings</span><span>Price history</span><span>Portfolio context</span>
                    </div>
                </header>


                
<section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

    {/* Portfolio / tracked listings */}
    <div className="group relative overflow-hidden rounded-2xl border border-violet-400/15 bg-[#111321] p-5 transition duration-300 hover:-translate-y-1 hover:border-violet-400/35 hover:shadow-lg hover:shadow-violet-500/[0.07]">
        <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-violet-500/[0.08] blur-3xl transition group-hover:bg-violet-500/[0.15]" />

        <div className="relative flex items-center justify-between">
            <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
                    {game === 'steam' ? 'Portfolio overview' : 'Market overview'}
                </p>
                <h3 className="mt-1 text-sm font-medium text-zinc-300">
                    {game === 'steam' ? 'Portfolio value' : 'Tracked listings'}
                </h3>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-400/15 bg-violet-400/[0.09] text-violet-400">
                <Layers3 size={20} />
            </div>
        </div>

        <div className="relative mt-6">
            <p className="text-3xl font-bold tracking-tight text-white">
                {game === 'steam' ? formatMoney(stats.collection_value_dkk || 0) : number(totalListed)}
            </p>
            <p className="mt-2 text-[11px] text-zinc-500">
                {game === 'steam' ? 'Estimated value of your Steam inventory' : 'Across the most listed items shown'}
            </p>
        </div>

        <div className="relative mt-5 h-1 overflow-hidden rounded-full bg-white/[0.05]">
            <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-violet-500 to-indigo-400" />
        </div>
    </div>

    {/* Gainers / unique items */}
    <div className="group relative overflow-hidden rounded-2xl border border-emerald-400/15 bg-[#111321] p-5 transition duration-300 hover:-translate-y-1 hover:border-emerald-400/35 hover:shadow-lg hover:shadow-emerald-500/[0.07]">
        <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-500/[0.08] blur-3xl transition group-hover:bg-emerald-500/[0.15]" />

        <div className="relative flex items-center justify-between">
            <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
                    {game === 'steam' ? 'Inventory overview' : 'Market performance'}
                </p>
                <h3 className="mt-1 text-sm font-medium text-zinc-300">
                    {game === 'steam' ? 'Unique items' : 'Top gainers'}
                </h3>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-400/[0.09] text-emerald-400">
                <TrendingUp size={20} />
            </div>
        </div>

        <div className="relative mt-6">
            <p className="text-3xl font-bold tracking-tight text-emerald-400">
                {game === 'steam' ? number(stats.unique_items || 0) : gainers.length}
            </p>
            <p className="mt-2 text-[11px] text-zinc-500">
                {game === 'steam' ? 'Distinct items in your inventory' : 'Positive 24-hour movements'}
            </p>
        </div>

        <div className="relative mt-5 h-1 overflow-hidden rounded-full bg-white/[0.05]">
            <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" />
        </div>
    </div>

    {/* AI / priced items */}
    <div className="group relative overflow-hidden rounded-2xl border border-sky-400/15 bg-[#111321] p-5 transition duration-300 hover:-translate-y-1 hover:border-sky-400/35 hover:shadow-lg hover:shadow-sky-500/[0.07] sm:col-span-2 xl:col-span-1">
        <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-sky-500/[0.08] blur-3xl transition group-hover:bg-sky-500/[0.15]" />

        <div className="relative flex items-center justify-between">
            <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
                    {game === 'steam' ? 'Pricing overview' : 'Intelligence overview'}
                </p>
                <h3 className="mt-1 text-sm font-medium text-zinc-300">
                    {game === 'steam' ? 'Priced items' : 'AI opportunities'}
                </h3>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-400/15 bg-sky-400/[0.09] text-sky-400">
                <BrainCircuit size={20} />
            </div>
        </div>

        <div className="relative mt-6">
            <p className="text-3xl font-bold tracking-tight text-white">
                {game === 'steam' ? number(stats.priced_items || 0) : aiMarket.length}
            </p>
            <p className="mt-2 text-[11px] text-zinc-500">
                {game === 'steam' ? 'Items with an available market price' : 'Active model predictions'}
            </p>
        </div>

        <div className="relative mt-5 h-1 overflow-hidden rounded-full bg-white/[0.05]">
            <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-sky-500 to-cyan-400" />
        </div>
    </div>

</section>


                <section>
                    <SectionHeader
                        icon={Activity}
                        title={game === 'steam' ? 'Your Inventory' : 'Most Listed'}
                        subtitle={game === 'steam' ? 'Your highest-value priced Steam Community inventory items.' : 'Items with the highest available listing supply.'}
                        href={game === 'steam' ? '/steam-community/market' : `/${game}/market`}
                        accent="sky"
                    />
                    <HorizontalSection emptyText="No listing data is available yet.">
                        {mostListed.map((item) => (
                            <SkinCard key={item.id} item={item} type="listed" formatMoney={formatMoney} game={game} />
                        ))}
                    </HorizontalSection>
                </section>

              <section className="relative overflow-hidden rounded-2xl border border-emerald-400/[0.10] bg-gradient-to-br from-emerald-500/[0.035] to-transparent p-4 sm:p-5">
                    <SectionHeader
                        icon={TrendingUp}
                        title="Top Gainers"
                        subtitle={game === 'steam' ? 'Price movement insights are not available for this inventory yet.' : 'Skins with the strongest positive price movement over approximately 24 hours.'}
                        href={game === 'steam' ? '/steam-community/market' : `/${game}/market`}
                        accent="emerald"
                    />
                    <HorizontalSection emptyText={game === 'steam' ? 'Steam inventory price movements are not available yet.' : 'No positive price movements are available yet.'}>
                        {gainers.map((item) => (
                            <SkinCard key={item.id} item={item} type="movement" formatMoney={formatMoney} game={game} />
                        ))}
                    </HorizontalSection>
                </section>

               <section className="relative overflow-hidden rounded-2xl border border-rose-400/[0.10] bg-gradient-to-br from-rose-500/[0.035] to-transparent p-4 sm:p-5">
                    <SectionHeader
                        icon={TrendingDown}
                        title="Top Losers"
                        subtitle={game === 'steam' ? 'Price movement insights are not available for this inventory yet.' : 'Skins with the strongest negative price movement over approximately 24 hours.'}
                        href={game === 'steam' ? '/steam-community/market' : `/${game}/market`}
                        accent="rose"
                    />
                    <HorizontalSection emptyText={game === 'steam' ? 'Steam inventory price movements are not available yet.' : 'No negative price movements are available yet.'}>
                        {losers.map((item) => (
                            <SkinCard key={item.id} item={item} type="movement" formatMoney={formatMoney} game={game} />
                        ))}
                    </HorizontalSection>
                </section>

                <section>
                    <SectionHeader
                        icon={Layers3}
                        title="Collections"
                        subtitle={game === 'steam' ? 'Steam Community inventory categories will appear here when available.' : 'Explore skins grouped by their original CS2 collections.'}
                        accent="amber"
                    />

                    <HorizontalSection emptyText="No collections are available yet.">
                        {collections.map((collection) => (
                            <Link
                                key={collection.id}
                                href={`/${game}/collections/${collection.slug}`}
                                className="group flex w-[170px] shrink-0 flex-col items-center rounded-2xl border border-amber-400/[0.10] bg-gradient-to-b from-[#1b1a24] to-[#111321] p-4 shadow-lg shadow-black/10 transition-all duration-300 hover:-translate-y-1.5 hover:border-amber-400/35 hover:shadow-xl hover:shadow-amber-950/15 sm:w-[185px]"
                            >
                                <div className="relative flex h-[125px] w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#292538] to-[#10111d] p-4">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.10),transparent_70%)]" />
                                    {collection.image_url ? (
                                        <img
                                            src={collection.image_url}
                                            alt={collection.name}
                                            loading="lazy"
                                            className="relative z-10 h-full w-full object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)] transition duration-500 group-hover:scale-110"
                                        />
                                    ) : (
                                        <Layers3 size={34} className="text-zinc-600" />
                                    )}
                                </div>

                                <h3 className="mt-3 text-center text-xs font-semibold leading-5 text-zinc-100 line-clamp-2">
                                    {collection.name}
                                </h3>
                            </Link>
                        ))}
                    </HorizontalSection>
                </section>

                <section className="relative overflow-hidden rounded-2xl border border-violet-400/[0.16] bg-gradient-to-br from-violet-500/[0.07] via-[#111321] to-indigo-500/[0.04] p-4 shadow-lg shadow-violet-950/[0.10] sm:p-5">
                    <SectionHeader
                        icon={BrainCircuit}
                        title="AI Market"
                        subtitle="Model predictions with expected net profit and confidence."
                        href={game === 'steam' ? '/steam-community/analytics' : `/${game}/analytics`}
                        accent="violet"
                    />
                    <HorizontalSection emptyText="No active AI predictions are available right now.">
                        {aiMarket.map((item) => (
                            <AiCard key={item.id} item={item} formatMoney={formatMoney} game={game} />
                        ))}
                    </HorizontalSection>
                </section>

                <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-5 text-[10px] text-zinc-500">
                    <span>© 2026 SkinBuddy</span>
                    <span className="flex items-center gap-2">
                        <Activity size={12} />
                        {game === 'steam' ? 'Steam Community inventory' : 'Market data provided by Skinport'}
                    </span>
                </footer>
            </div>
        </AppLayout>
    );
}