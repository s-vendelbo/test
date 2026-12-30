import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import {
    Activity, ArrowDownRight, ArrowUpRight, BarChart3, Clock3,
    Package, Search, Sparkles, TrendingDown, TrendingUp,
} from 'lucide-react';

const comparisonDate = (date) => {
    if (!date) return null;
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toLocaleString('en-GB', {
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    });
};

function Metric({ label, value, note, icon: Icon }) {
    return (
        <div className="sb-panel min-w-0 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
                <p className="sb-copy text-xs font-medium">{label}</p>
                <span className="sb-accent-surface rounded-lg p-2"><Icon size={16} className="sb-accent" /></span>
            </div>
            <p className="sb-heading mt-4 text-2xl font-semibold tabular-nums sm:text-3xl">
                {Number(value || 0).toLocaleString('en-GB')}
            </p>
            <p className="sb-copy mt-1 text-xs">{note}</p>
        </div>
    );
}

function SkinRow({ item, type, formatMoney, game }) {
    const isGainer = type === 'gainer';
    const isLoser = type === 'loser';
    const isDiscount = type === 'undervalued';
    const change = Number(isDiscount ? item.discount_percent : item.change_percent || 0);
    const changeClass = isLoser ? 'sb-data-negative' : 'sb-data-positive';

    return (
        <Link href={`/${game}/market/${item.id}`} className="group flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-[var(--sv-surface-hover)]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border sv-border bg-[var(--sv-surface-secondary)] p-1.5">
                {item.image_url ? <img src={item.image_url} alt="" className="h-full w-full object-contain" /> : <Package size={19} className="sb-copy" />}
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold sv-text group-hover:underline">{item.market_hash_name}</p>
                <p className="sb-copy mt-1 truncate text-xs">{item.weapon_name || item.rarity || item.currency || 'Market item'}</p>
                {item.previous_recorded_at && !isDiscount && (
                    <p className="sb-copy mt-1 flex items-center gap-1 text-[10px]"><Clock3 size={10} /> Compared {comparisonDate(item.previous_recorded_at)}</p>
                )}
            </div>
            <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums sv-text">{formatMoney(item.current_price)}</p>
                {type === 'trending' ? (
                    <p className="sb-accent mt-1 text-xs">{Number(item.activity_count || 0).toLocaleString('en-GB')} updates</p>
                ) : (
                    <p className={`mt-1 flex items-center justify-end gap-1 text-xs font-semibold ${changeClass}`}>
                        {isGainer && <ArrowUpRight size={13} />}
                        {isLoser && <ArrowDownRight size={13} />}
                        {isDiscount ? `${change.toFixed(1)}% below median` : `${change > 0 ? '+' : ''}${change.toFixed(2)}%`}
                    </p>
                )}
            </div>
        </Link>
    );
}

function MarketSection({ title, description, items = [], type, icon: Icon, emptyText, formatMoney, game }) {
    const tone = type === 'loser' ? 'sb-data-negative' : type === 'gainer' || type === 'undervalued' ? 'sb-data-positive' : 'sb-accent';
    return (
        <section className="sb-panel min-w-0 p-4 sm:p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                    <span className="sb-accent-surface rounded-lg p-2"><Icon size={17} className={tone} /></span>
                    <div className="min-w-0">
                        <h2 className="font-semibold sv-text">{title}</h2>
                        <p className="sb-copy mt-1 text-xs leading-5">{description}</p>
                    </div>
                </div>
                <span className="sb-copy rounded-full bg-[var(--sv-surface-secondary)] px-2.5 py-1 text-[10px] tabular-nums">{items.length}</span>
            </div>
            {items.length ? (
                <div className="divide-y sv-border">
                    {items.slice(0, 6).map((item) => <SkinRow key={item.id} item={item} type={type} formatMoney={formatMoney} game={game} />)}
                </div>
            ) : (
                <div className="sb-panel-soft flex min-h-36 flex-col items-center justify-center px-5 text-center">
                    <Package size={22} className="sb-copy mb-2" />
                    <p className="text-sm font-medium sv-text">{emptyText}</p>
                    <p className="sb-copy mt-1 text-xs">There isn't enough recorded data to show a reliable list yet.</p>
                </div>
            )}
        </section>
    );
}

export default function Intelligence({ game = 'cs2', overview = {}, gainers = [], losers = [], trending = [], undervalued = [] }) {
    const { currency, formatMoney } = useCurrency();

    return (
        <AppLayout>
            <Head title="Market Intelligence" />
            <main className="sb-page min-h-screen px-4 py-6 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <header className="flex flex-col justify-between gap-5 border-b sv-border pb-6 sm:flex-row sm:items-end">
                        <div className="max-w-2xl">
                            <p className="sb-eyebrow">Market / Research</p>
                            <h1 className="sb-heading mt-3 text-3xl font-semibold sm:text-4xl">Market intelligence</h1>
                            <p className="sb-copy mt-3 max-w-xl text-sm leading-6">A clear read on what is moving across the tracked market — based on recorded price history, not predictions.</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="sb-panel-soft px-3 py-2 text-xs sv-muted">Values in <strong className="sv-text">{currency}</strong></span>
                            <Link href={`/${game}/market`} className="sb-action inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold"><Search size={15} /> Explore market</Link>
                        </div>
                    </header>

                    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <Metric label="Catalogue" value={overview.total_skins} note="Items in the tracked catalogue" icon={Package} />
                        <Metric label="With pricing" value={overview.priced_skins} note="Items with an available market price" icon={BarChart3} />
                        <Metric label="Price updates today" value={overview.price_updates_today} note="Recorded Skinport observations" icon={Activity} />
                        <Metric label="Items tracked today" value={overview.skins_tracked_today} note="Unique items with price history" icon={Clock3} />
                    </section>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div><h2 className="sb-heading text-lg font-semibold">What is moving</h2><p className="sb-copy mt-1 text-xs">Ranked from the latest available observations.</p></div>
                        <span className="sb-copy text-xs">Up to 6 items per view</span>
                    </div>
                    <section className="grid gap-4 xl:grid-cols-2">
                        <MarketSection title="Top gainers" description="Largest positive price changes against older observations." items={gainers} type="gainer" icon={TrendingUp} emptyText="No clear gainers in the current data." formatMoney={formatMoney} game={game} />
                        <MarketSection title="Top decliners" description="Largest negative price changes against older observations." items={losers} type="loser" icon={TrendingDown} emptyText="No clear decliners in the current data." formatMoney={formatMoney} game={game} />
                        <MarketSection title="Most active" description="Items with the most price-history activity over 24 hours." items={trending} type="trending" icon={Activity} emptyText="No unusually active items yet." formatMoney={formatMoney} game={game} />
                        <MarketSection title="Below weekly median" description="At least 10% below the seven-day median. A signal to investigate, not a buy recommendation." items={undervalued} type="undervalued" icon={Sparkles} emptyText="No items currently meet this screen." formatMoney={formatMoney} game={game} />
                    </section>

                    <footer className="sb-panel-soft p-4 sm:p-5">
                        <p className="text-xs font-semibold sv-text">How to read this page</p>
                        <p className="sb-copy mt-2 max-w-4xl text-xs leading-6">Price movements are calculated from recorded Skinport price history. Gainers and decliners compare current prices with historical observations at least 24 hours old. The weekly median screen compares current prices with the seven-day historical median and excludes suspicious prices. These signals describe past market data; they do not guarantee that an item can be sold at the displayed price or that a price will continue moving.</p>
                    </footer>
                </div>
            </main>
        </AppLayout>
    );
}
