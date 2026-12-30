import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import { Activity, ArrowDownRight, ArrowUpRight, BarChart3, Clock3, Package, RefreshCw, Search, TrendingDown, TrendingUp } from 'lucide-react';

const formatComparisonDate = (date) => {
    if (!date) return null;
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return null;
    return `Compared ${parsedDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} at ${parsedDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
};

function MetricCard({ label, value, detail, icon: Icon }) {
    return (
        <div className="sv-surface min-w-0 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.13em] sv-muted">{label}</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--sv-accent-soft)] sv-accent"><Icon size={17} /></span>
            </div>
            <p className="mt-4 text-2xl font-semibold tracking-tight sv-text sm:text-3xl tabular-nums">{Number(value || 0).toLocaleString()}</p>
            <p className="mt-1 text-xs sv-muted">{detail}</p>
        </div>
    );
}

function MarketItem({ item, type, formatMoney, game }) {
    const isTrending = type === 'trending';
    const isUndervalued = type === 'undervalued';
    const isPositive = type === 'gainer' || isUndervalued;
    const change = Number((isUndervalued ? item.discount_percent : item.change_percent) || 0);
    const changeLabel = isUndervalued ? `${change.toFixed(2)}% below median` : `${change > 0 ? '+' : ''}${change.toFixed(2)}%`;

    return (
        <Link href={`/${game}/market/${item.id}`} className="group flex min-w-0 items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-[var(--sv-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sv-accent)]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-1.5">
                {item.image_url ? <img src={item.image_url} alt={item.market_hash_name} className="h-full w-full object-contain" loading="lazy" /> : <Package size={19} className="sv-muted" />}
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium sv-text group-hover:text-[var(--sv-accent)]">{item.market_hash_name}</p>
                <p className="mt-1 truncate text-[11px] sv-muted">{item.weapon_name || item.rarity || item.currency || 'Market item'}</p>
            </div>
            <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums sv-text">{formatMoney(item.current_price)}</p>
                {isTrending ? (
                    <p className="mt-1 text-[11px] sv-accent">{Number(item.activity_count || 0).toLocaleString()} updates</p>
                ) : (
                    <p className={`mt-1 inline-flex items-center justify-end gap-1 text-[11px] font-semibold tabular-nums ${isPositive ? 'sv-positive' : 'sv-negative'}`}>
                        {isPositive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{changeLabel}
                    </p>
                )}
                {!isTrending && !isUndervalued && item.previous_recorded_at && <p className="mt-1 text-[10px] sv-muted">{formatComparisonDate(item.previous_recorded_at)}</p>}
            </div>
        </Link>
    );
}

function MarketSection({ title, subtitle, icon: Icon, items, type, emptyText, formatMoney, game }) {
    return (
        <section className="sv-surface min-w-0 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3 border-b sv-border pb-4">
                <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--sv-accent-soft)] sv-accent"><Icon size={17} /></span>
                    <div className="min-w-0">
                        <h2 className="text-sm font-semibold sv-text">{title}</h2>
                        <p className="mt-1 text-xs leading-5 sv-muted">{subtitle}</p>
                    </div>
                </div>
                <span className="shrink-0 rounded-full border sv-border px-2.5 py-1 text-[10px] font-medium sv-muted">{items?.length || 0}</span>
            </div>
            {items?.length ? (
                <div className="mt-2 divide-y sv-border">
                    {items.map((item) => <MarketItem key={item.id} item={item} type={type} formatMoney={formatMoney} game={game} />)}
                </div>
            ) : (
                <div className="mt-4 rounded-xl border border-dashed sv-border px-4 py-8 text-center">
                    <Package size={22} className="mx-auto mb-2 sv-muted" />
                    <p className="text-sm font-medium sv-text">{emptyText}</p>
                    <p className="mt-1 text-xs sv-muted">There isn't enough recorded data to show this list yet.</p>
                </div>
            )}
        </section>
    );
}

export default function Intelligence({ game = 'cs2', overview = {}, gainers = [], losers = [], trending = [], undervalued = [] }) {
    const { currency, formatMoney } = useCurrency();

    return (
        <AppLayout title="Market intelligence">
            <Head title="Market Intelligence" />
            <div className="mx-auto max-w-[1500px] space-y-6 pb-10">
                <header className="flex flex-col justify-between gap-5 border-b sv-border pb-6 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] sv-accent">{game.toUpperCase()} / MARKET</p>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight sv-text sm:text-4xl">Market intelligence</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 sv-muted">A clear read on price movement, market activity and items trading below their recent median.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2.5 text-xs sv-muted">Displaying <strong className="sv-text">{currency}</strong></span>
                        <Link href={`/${game}/market`} className="inline-flex items-center gap-2 rounded-xl bg-[var(--sv-accent-strong)] px-4 py-2.5 text-xs font-semibold text-white transition hover:brightness-110"><Search size={15} />Open market explorer</Link>
                    </div>
                </header>

                <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard label="Catalogue size" value={overview.total_skins} detail="Skins in the market catalogue" icon={Package} />
                    <MetricCard label="Currently priced" value={overview.priced_skins} detail="Items with an available market price" icon={BarChart3} />
                    <MetricCard label="Price updates today" value={overview.price_updates_today} detail="Recorded Skinport price updates" icon={RefreshCw} />
                    <MetricCard label="Skins tracked today" value={overview.skins_tracked_today} detail="Unique items with price history" icon={Activity} />
                </section>

                <section className="grid gap-4 xl:grid-cols-2">
                    <MarketSection title="Biggest price increases" subtitle="Largest increases against an observation at least 24 hours old." icon={TrendingUp} items={gainers} type="gainer" emptyText="No price increases to show." formatMoney={formatMoney} game={game} />
                    <MarketSection title="Biggest price decreases" subtitle="Largest decreases against an observation at least 24 hours old." icon={TrendingDown} items={losers} type="loser" emptyText="No price decreases to show." formatMoney={formatMoney} game={game} />
                    <MarketSection title="Most active" subtitle="Items with the most price-history activity over the last 24 hours." icon={Activity} items={trending} type="trending" emptyText="No unusually active items found." formatMoney={formatMoney} game={game} />
                    <MarketSection title="Below recent median" subtitle="Items priced at least 10% below their seven-day median." icon={BarChart3} items={undervalued} type="undervalued" emptyText="No items currently meet this threshold." formatMoney={formatMoney} game={game} />
                </section>

                <footer className="flex items-start gap-3 rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-4">
                    <Clock3 size={16} className="mt-0.5 shrink-0 sv-muted" />
                    <p className="text-xs leading-5 sv-muted">These lists are calculated from recorded Skinport price history. Price changes compare the current market price with historical observations; below-median items use the seven-day median. They are market signals, not guaranteed returns or sale prices. Values are shown in {currency}.</p>
                </footer>
            </div>
        </AppLayout>
    );
}
