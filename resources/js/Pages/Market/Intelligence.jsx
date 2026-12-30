import React, { useEffect, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import { Head, Link } from '@inertiajs/react';
import {
    TrendingUp,
    TrendingDown,
    Activity,
    Search,
    Sparkles,
    BarChart3,
    ArrowUpRight,
    ArrowDownRight,
    Package,
    RefreshCw,
} from 'lucide-react';

const SUPPORTED_CURRENCIES = [
    'DKK',
    'EUR',
    'USD',
    'GBP',
    'SEK',
    'NOK',
    'PLN',
];




const comparisonDate = (date) => {
    if (!date) return null;

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return null;

    return `Sammenlignet med ${parsedDate.toLocaleDateString('da-DK', {
        day: '2-digit',
        month: 'short',
    })} kl. ${parsedDate.toLocaleTimeString('da-DK', {
        hour: '2-digit',
        minute: '2-digit',
    })}`;
};

function StatCard({ title, value, description, icon: Icon }) {
    return (
        <div className="group relative overflow-hidden rounded-2xl border border-indigo-400/[0.12] bg-gradient-to-br from-[#1b2032] to-[#111521] p-5 shadow-lg shadow-black/10 transition-all duration-300 hover:-translate-y-1 hover:border-indigo-400/30 hover:shadow-indigo-950/20">
            <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{title}</p>

                <div className="rounded-xl border border-indigo-400/15 bg-indigo-400/[0.08] p-2.5 transition group-hover:bg-indigo-400/[0.14]">
                    <Icon size={19} className="text-indigo-400" />
                </div>
            </div>

            <div className="mt-5 text-3xl font-black tracking-tight text-white">
                {Number(value || 0).toLocaleString('da-DK')}
            </div>

            <p className="mt-2 text-xs text-gray-500">
                {description}
            </p>
        </div>
    );
}

function SkinRow({ item, type, formatMoney, game }) {
    const positive = type === 'gainer';
    const isDiscount = type === 'undervalued';
    const isTrending = type === 'trending';

    const percentage = isDiscount
        ? item.discount_percent
        : item.change_percent;

    return (
        <Link
            href={`/${game}/market/${item.id}`}
            className="group flex items-center gap-3 rounded-xl border border-transparent p-3 transition-all duration-200 hover:border-white/[0.06] hover:bg-white/[0.04]"
        >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-1 transition group-hover:border-white/[0.15]">
                {item.image_url ? (
                    <img
                        src={item.image_url}
                        alt={item.market_hash_name}
                        className="h-full w-full object-contain"
                    />
                ) : (
                    <Package className="text-gray-500" size={22} />
                )}
            </div>

            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-zinc-100 transition group-hover:text-white">
                    {item.market_hash_name}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                    {item.weapon_name || item.rarity || item.currency}
                </p>
            </div>

            <div className="text-right">
                <p className="text-sm font-bold tabular-nums text-white">
                    {formatMoney(item.current_price)}
                </p>

                {isTrending ? (
                    <p className="mt-1 text-xs text-indigo-400">
                        {Number(item.activity_count || 0).toLocaleString('da-DK')} updates
                    </p>
                ) : (
                    <>
                        <p
                            className={`mt-1 flex items-center justify-end gap-1 text-xs font-semibold ${
                                isDiscount || positive
                                    ? 'text-emerald-400'
                                    : 'text-red-400'
                            }`}
                        >
                            {positive && <ArrowUpRight size={13} />}
                            {!positive && !isDiscount && (
                                <ArrowDownRight size={13} />
                            )}

                            {isDiscount
                                ? `${Number(percentage || 0).toFixed(2)}% below median`
                                : `${Number(percentage || 0) > 0 ? '+' : ''}${Number(percentage || 0).toFixed(2)}%`}
                        </p>

                        {!isDiscount && item.previous_recorded_at && (
                            <p className="mt-1 text-[10px] text-gray-500">
                                {comparisonDate(item.previous_recorded_at)}
                            </p>
                        )}
                    </>
                )}
            </div>
        </Link>
    );
}

function MarketSection({
    title,
    subtitle,
    icon: Icon,
    items,
    type,
    emptyText,
    formatMoney,
    game,
}) {
    return (
        <section className={`relative overflow-hidden rounded-2xl border p-5 shadow-xl shadow-black/10 transition-all duration-300 sm:p-6 ${
    type === 'gainer'
        ? 'border-emerald-400/[0.13] bg-gradient-to-br from-emerald-500/[0.07] to-[#111521]'
        : type === 'loser'
        ? 'border-rose-400/[0.13] bg-gradient-to-br from-rose-500/[0.07] to-[#111521]'
        : type === 'trending'
        ? 'border-violet-400/[0.15] bg-gradient-to-br from-violet-500/[0.08] to-[#111521]'
        : 'border-amber-400/[0.13] bg-gradient-to-br from-amber-500/[0.06] to-[#111521]'
}`}>
            <div className="mb-4 flex items-center gap-3">
                <div className={`rounded-xl border p-2.5 ${
    type === 'gainer' ? 'border-emerald-400/20 bg-emerald-400/[0.08]' :
    type === 'loser' ? 'border-rose-400/20 bg-rose-400/[0.08]' :
    type === 'trending' ? 'border-violet-400/20 bg-violet-400/[0.08]' :
    'border-amber-400/20 bg-amber-400/[0.08]'
}`}>
                    <Icon
    size={19}
    className={
        type === 'gainer' ? 'text-emerald-400' :
        type === 'loser' ? 'text-rose-400' :
        type === 'trending' ? 'text-violet-400' :
        'text-amber-400'
    }
/>
                </div>

                <div>
                    <h2 className="text-base font-bold tracking-tight text-white">{title}</h2>
                    <p className="text-xs text-gray-500">{subtitle}</p>
                </div>
            </div>

            <div className="group flex items-center gap-3 rounded-xl border border-transparent p-3 transition-all duration-200 hover:border-white/[0.07] hover:bg-white/[0.045]">
                {items?.length ? (
                    items.map((item) => (
                        <SkinRow
                            key={item.id}
                            item={item}
                            type={type}
                            formatMoney={formatMoney}
                            game={game}
                        />
                    ))
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-white/[0.02] px-4 py-10 text-center">
    <Package size={25} className="mb-3 text-zinc-600" />
    <p className="text-sm font-semibold text-zinc-400">
        {emptyText}
    </p>
    <p className="mt-1 text-xs text-zinc-600">
        Check back when more market data is available.
    </p>
</div>
                )}
            </div>
        </section>
    );
}

export default function Intelligence({ game = 'cs2',
    overview = {},
    gainers = [],
    losers = [],
    trending = [],
    undervalued = [],
}) {
    const { currency, formatMoney } = useCurrency();

    return (
        <>
            <Head title="Market Intelligence" />

            <div className="relative min-h-screen overflow-hidden px-4 py-8 text-zinc-100 sm:px-8 sm:py-10">
    <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-indigo-500/[0.07] blur-[120px]" />
    <div className="pointer-events-none absolute -right-40 top-[500px] h-96 w-96 rounded-full bg-violet-500/[0.06] blur-[120px]" />

    <div className="relative mx-auto max-w-7xl">
                    <div className="relative mb-8 flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-3xl border border-indigo-400/[0.15] bg-gradient-to-br from-[#1b1d35] via-[#141827] to-[#111321] p-6 shadow-xl shadow-indigo-950/20 sm:p-8">
                        <div>
                            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-400/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-300">
                                <Sparkles size={16} />
                                SkinBuddy Intelligence
                            </div>

                            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
                                Market Intelligence
                            </h1>

                            <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-400">
                                Discover market movements, trending skins and potential opportunities.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <div className="rounded-xl border border-indigo-400/15 bg-indigo-400/[0.06] px-4 py-3 text-xs shadow-lg shadow-indigo-950/10">
                                <span className="text-gray-400">
                                    Currency:
                                </span>{' '}
                                <span className="font-black tracking-wide text-indigo-300">
    {currency}
</span>
                            </div>

                            <Link
                                href={`/${game}/market`}
                                className="rounded-xl border border-indigo-400/25 bg-indigo-500/[0.12] px-5 py-3 text-xs font-bold text-indigo-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400/50 hover:bg-indigo-500/20"
                            >
                                <span className="flex items-center gap-2">
                                    <Search size={16} />
                                    Market Explorer
                                </span>
                            </Link>
                        </div>
                    </div>

                    <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <StatCard
                            title="Total skins"
                            value={overview.total_skins}
                            description="Skins in market catalogue"
                            icon={Package}
                        />

                        <StatCard
                            title="Priced skins"
                            value={overview.priced_skins}
                            description="Skins with an available price"
                            icon={BarChart3}
                        />

                        <StatCard
                            title="Price updates today"
                            value={overview.price_updates_today}
                            description="Skinport price history updates"
                            icon={RefreshCw}
                        />

                        <StatCard
                            title="Skins tracked today"
                            value={overview.skins_tracked_today}
                            description="Unique skins with price history"
                            icon={Activity}
                        />
                    </div>

                    <div className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
                        <MarketSection
                            title="Top Gainers"
                            subtitle="Biggest price increases (historical comparison)"
                            icon={TrendingUp}
                            items={gainers}
                            type="gainer"
                            emptyText="No gainers found yet."
                            formatMoney={formatMoney}
                            game={game}
                        />

                        <MarketSection
                            title="Top Losers"
                            subtitle="Biggest price decreases (historical comparison)"
                            icon={TrendingDown}
                            items={losers}
                            type="loser"
                            emptyText="No losers found yet."
                            formatMoney={formatMoney}
                            game={game}
                        />

                        <MarketSection
                            title="Trending Skins"
                            subtitle="Most price history activity over 24 hours"
                            icon={Activity}
                            items={trending}
                            type="trending"
                            emptyText="No trending skins found yet."
                            formatMoney={formatMoney}
                            game={game}
                        />

                        <MarketSection
                            title="Undervalued Skins"
                            subtitle="At least 10% below their seven-day median"
                            icon={Sparkles}
                            items={undervalued}
                            type="undervalued"
                            emptyText="No undervalued skins found yet."
                            formatMoney={formatMoney}
                            game={game}
                        />
                    </div>

                    <div className="relative overflow-hidden rounded-2xl border border-indigo-400/[0.16] bg-gradient-to-br from-indigo-500/[0.09] via-[#171a2a] to-violet-500/[0.05] p-5 shadow-xl shadow-indigo-950/10 sm:p-6">
                        <div className="flex items-start gap-3">
                            <Sparkles
                                className="mt-1 shrink-0 text-indigo-300"
                                size={20}
                            />

                            <div>
                                <h3 className="text-base font-bold tracking-tight text-white">
                                    Market Intelligence
                                </h3>

                                <p className="mt-2 text-xs leading-6 text-zinc-400 sm:text-sm">
                                    Market movements and opportunities are calculated
                                    from recorded Skinport price history. Prices are
                                    displayed in {currency}, while percentage changes
                                    are calculated using the original market prices.
                                    Gainers and losers compare current prices with
                                    historical observations at least 24 hours old.
                                    Undervalued skins are identified using the
                                    seven-day historical median, excluding suspicious
                                    prices. These are statistical candidates, not
                                    guaranteed investment opportunities.
                                </p>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </>
    );
}
