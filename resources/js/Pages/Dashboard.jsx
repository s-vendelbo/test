import React, { useEffect, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import {
    Activity,
    ArrowDownRight,
    ArrowRight,
    ArrowUpRight,
    BrainCircuit,
    Boxes,
    ChartNoAxesCombined,
    Layers3,
    Package,
    TrendingDown,
    TrendingUp,
    Wallet,
    Plus,
    X,
} from 'lucide-react';

const number = (value) => new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 0,
}).format(Number(value || 0));

function SectionHeading({ eyebrow, title, description, href, action = 'View all', icon: Icon = Activity }) {
    return (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] sv-accent">
                    <Icon size={13} />
                    {eyebrow}
                </div>
                <h2 className="text-lg font-semibold tracking-tight sv-text">{title}</h2>
                {description && <p className="mt-1 max-w-2xl text-xs leading-5 sv-muted">{description}</p>}
            </div>
            {href && (
                <Link href={href} className="sb-dashboard-link">
                    {action}<ArrowRight size={14} />
                </Link>
            )}
        </div>
    );
}

function Metric({ label, value, detail, icon: Icon, tone = 'default', href }) {
    const toneClass = tone === 'positive'
        ? 'sb-dashboard-metric-positive'
        : tone === 'negative'
            ? 'sb-dashboard-metric-negative'
            : '';

    const content = (
        <>
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.13em] sv-muted">{label}</p>
                    <p className={`mt-3 break-words text-2xl font-semibold tracking-tight sv-text sm:text-[1.8rem] ${toneClass}`}>{value}</p>
                </div>
                {Icon && <span className="sb-dashboard-metric-icon"><Icon size={18} /></span>}
            </div>
            {detail && <p className="mt-3 text-[11px] leading-5 sv-muted">{detail}</p>}
        </>
    );

    return href ? (
        <Link href={href} className="sb-dashboard-metric sb-dashboard-metric-clickable">{content}</Link>
    ) : (
        <div className="sb-dashboard-metric">{content}</div>
    );
}

const dashboardBlockCatalog = {
    steam: [
        { id: 'steam-metrics', label: 'Inventory overview' },
        { id: 'steam-holdings', label: 'Largest holdings' },
        { id: 'steam-breakdowns', label: 'Inventory breakdowns' },
        { id: 'steam-note', label: 'Valuation notes' },
    ],
    market: [
        { id: 'market-pulse', label: 'Market pulse' },
        { id: 'market-supply', label: 'Most listed items' },
        { id: 'market-movers', label: 'Price movers' },
        { id: 'market-forecasts', label: 'Market forecasts' },
        { id: 'market-collections', label: 'Collections' },
        { id: 'market-note', label: 'Market notes' },
    ],
};

function DashboardBlock({ id, title, visible, editing, onHide, children }) {
    if (!visible) return null;

    return (
        <div className="relative min-w-0">
            {editing && (
                <button
                    type="button"
                    onClick={() => onHide(id)}
                    aria-label={`Hide ${title}`}
                    title={`Hide ${title}`}
                    className="sb-dashboard-block-hide"
                >
                    <X size={13} /> Hide
                </button>
            )}
            {children}
        </div>
    );
}

function EmptyState({ children }) {
    return (
        <div className="flex min-h-[112px] items-center justify-center rounded-xl border border-dashed sv-border px-5 text-center text-xs leading-5 sv-muted">
            {children}
        </div>
    );
}

function ItemCard({ item, game, formatMoney, mode = 'supply' }) {
    const change = Number(item.change_percent || 0);
    const positive = change > 0;
    const name = item.market_name || item.market_hash_name || 'Unnamed item';
    const marketHref = game === 'steam'
        ? `/steam-community/market?search=${encodeURIComponent(item.market_hash_name || item.market_name || item.name || '')}`
        : `/${game}/market/${item.id}`;

    return (
        <Link href={marketHref} className="sb-dashboard-item-card group">
            <div className="sb-dashboard-item-image">
                {item.image_url ? (
                    <img src={item.image_url} alt={name} loading="lazy" decoding="async" />
                ) : (
                    <Package size={32} className="sv-muted" />
                )}
                {mode === 'movement' && (
                    <span className={`sb-dashboard-change ${positive ? 'sv-positive' : 'sv-negative'}`}>
                        {positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                        {positive ? '+' : ''}{change.toFixed(2)}%
                    </span>
                )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col p-3.5">
                <p className="line-clamp-2 min-h-10 text-xs font-semibold leading-5 sv-text">{name}</p>
                <div className="mt-auto flex items-end justify-between gap-3 border-t sv-border pt-3">
                    <div className="min-w-0">
                        <p className="text-[9px] font-semibold uppercase tracking-wider sv-muted">
                            {game === 'steam' ? 'Estimated item value' : 'Market price'}
                        </p>
                        <p className="mt-1 truncate text-sm font-semibold tabular-nums sv-text">{formatMoney(item.min_price)}</p>
                    </div>
                    {mode === 'supply' ? (
                        <div className="text-right">
                            <p className="text-[9px] sv-muted">{game === 'steam' ? 'Quantity' : 'Listings'}</p>
                            <p className="mt-1 text-xs font-semibold tabular-nums sv-accent">{number(item.quantity)}</p>
                        </div>
                    ) : (
                        <span className={`text-[10px] font-semibold ${positive ? 'sv-positive' : 'sv-negative'}`}>
                            {positive ? 'Rising' : 'Falling'}
                        </span>
                    )}
                </div>
            </div>
        </Link>
    );
}

function ForecastCard({ item, game, formatMoney }) {
    const current = item.current_price ?? item.min_price;
    const profitAvailable = item.net_profit !== null && item.net_profit !== undefined;
    const roiAvailable = item.expected_roi !== null && item.expected_roi !== undefined;
    const confidenceAvailable = item.confidence_score !== null && item.confidence_score !== undefined;
    const href = game === 'steam'
        ? `/steam-community/market?search=${encodeURIComponent(item.market_hash_name || item.market_name || '')}`
        : `/${game}/market/${item.id}`;

    return (
        <Link href={href} className="sb-dashboard-forecast">
            <div className="flex items-start gap-3">
                <div className="sb-dashboard-forecast-image">
                    {item.image_url ? <img src={item.image_url} alt="" loading="lazy" decoding="async" /> : <BrainCircuit size={20} className="sv-accent" />}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-semibold leading-5 sv-text">{item.market_name || item.market_hash_name || 'Market item'}</p>
                    <p className="mt-1 text-[10px] sv-muted">{item.horizon_days} day forecast</p>
                </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
                <div><p className="text-[9px] sv-muted">Current price</p><p className="mt-1 text-xs font-semibold tabular-nums sv-text">{formatMoney(current)}</p></div>
                <div><p className="text-[9px] sv-muted">Forecast price</p><p className="mt-1 text-xs font-semibold tabular-nums sv-accent">{formatMoney(item.predicted_price)}</p></div>
            </div>
            <div className="mt-4 rounded-lg border sv-border bg-[var(--sv-surface-secondary)] p-3">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] sv-muted">Expected net profit</span>
                    <span className={`text-xs font-semibold tabular-nums ${profitAvailable ? (Number(item.net_profit) >= 0 ? 'sv-positive' : 'sv-negative') : 'sv-muted'}`}>
                        {profitAvailable ? `${Number(item.net_profit) > 0 ? '+' : ''}${formatMoney(item.net_profit)}` : '—'}
                    </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] sv-muted">Expected ROI</span>
                    <span className="text-[10px] font-semibold sv-text">{roiAvailable ? `${Number(item.expected_roi) > 0 ? '+' : ''}${Number(item.expected_roi).toFixed(2)}%` : '—'}</span>
                </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px] sv-muted">
                <span>Model confidence</span>
                <span className="font-semibold sv-text">{confidenceAvailable ? `${number(item.confidence_score)}%` : 'Not available'}</span>
            </div>
            {confidenceAvailable && (
                <div className="sb-dashboard-confidence"><span style={{ width: `${Math.min(100, Math.max(0, Number(item.confidence_score)))}%` }} /></div>
            )}
        </Link>
    );
}

function BreakdownPanel({ title, description, rows, labelKey, formatMoney }) {
    const total = rows.reduce((sum, row) => sum + Number(row.value_dkk || 0), 0);
    const topRows = rows.slice(0, 5);

    return (
        <section className="sb-dashboard-panel p-4 sm:p-5">
            <div className="mb-4">
                <h3 className="text-sm font-semibold sv-text">{title}</h3>
                <p className="mt-1 text-[10px] sv-muted">{description}</p>
            </div>
            {topRows.length ? (
                <div className="space-y-4">
                    {topRows.map((row) => {
                        const value = Number(row.value_dkk || 0);
                        const share = total > 0 ? (value / total) * 100 : 0;
                        return (
                            <div key={row[labelKey]}>
                                <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px]">
                                    <span className="min-w-0 truncate font-medium sv-text">{row[labelKey]}</span>
                                    <span className="shrink-0 tabular-nums sv-muted">{formatMoney(value)}</span>
                                </div>
                                <div className="sb-dashboard-bar"><span style={{ width: `${share}%` }} /></div>
                                <p className="mt-1 text-[9px] sv-muted">{number(row.quantity)} units <span className="mx-1">·</span> {share.toFixed(1)}% of priced value</p>
                            </div>
                        );
                    })}
                </div>
            ) : <EmptyState>No breakdown data is available yet.</EmptyState>}
        </section>
    );
}

export default function Dashboard({
    game = 'cs2',
    marketOverview = {},
    stats = {},
    categoryBreakdown = [],
    gameBreakdown = [],
    steamAccount = {},
}) {
    const { formatMoney } = useCurrency();
    const isSteam = game === 'steam';
    const [collectionSort, setCollectionSort] = useState('popular');
    const [customizing, setCustomizing] = useState(false);
    const [showAddMenu, setShowAddMenu] = useState(false);
    const [hiddenByGame, setHiddenByGame] = useState(() => {
        try {
            if (typeof window === 'undefined') return {};
            const saved = JSON.parse(window.localStorage.getItem('skinbuddy-dashboard-layouts') || '{}');
            return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
        } catch {
            return {};
        }
    });
    const hiddenBlocks = Array.isArray(hiddenByGame[game]) ? hiddenByGame[game] : [];
    const blockCatalog = isSteam ? dashboardBlockCatalog.steam : dashboardBlockCatalog.market;
    const availableBlocks = blockCatalog.filter(block => hiddenBlocks.includes(block.id));

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('skinbuddy-dashboard-layouts', JSON.stringify(hiddenByGame));
        }
    }, [hiddenByGame]);

    const hideBlock = (id) => {
        setHiddenByGame(current => ({
            ...current,
            [game]: [...new Set([...(current[game] || []), id])],
        }));
    };

    const restoreBlock = (id) => {
        setHiddenByGame(current => ({
            ...current,
            [game]: (current[game] || []).filter(blockId => blockId !== id),
        }));
        setShowAddMenu(false);
    };

    const mostListed = marketOverview.mostListed || [];
    const gainers = marketOverview.gainers || [];
    const losers = marketOverview.losers || [];
    const forecasts = marketOverview.aiMarket || [];
    const collections = marketOverview.collections || [];
    const sortedCollections = [...collections].sort((a, b) => {
        if (collectionSort === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
        if (collectionSort === 'latest') {
            const da = a.release_date || a.released_at || a.releaseDate;
            const db = b.release_date || b.released_at || b.releaseDate;
            const yearA = Number((String(a.name || '').match(/\b(20\d{2})\b/) || [])[1] || 0);
            const yearB = Number((String(b.name || '').match(/\b(20\d{2})\b/) || [])[1] || 0);
            const ta = da ? new Date(da).getTime() : Date.UTC(yearA, 0, 1);
            const tb = db ? new Date(db).getTime() : Date.UTC(yearB, 0, 1);
            if (ta !== tb) return tb - ta;
            return String(a.name || '').localeCompare(String(b.name || ''));
        }
        return Number(b.items_count || b.market_items_count || 0) - Number(a.items_count || a.market_items_count || 0) || String(a.name || '').localeCompare(String(b.name || ''));
    });
    const inventoryEntries = Number(stats.unique_items || 0);
    const pricedEntries = Number(stats.priced_items || 0);
    const pricingCoverage = inventoryEntries > 0 ? (pricedEntries / inventoryEntries) * 100 : 0;
    const marketPath = isSteam ? '/steam-community/market' : `/${game}/market`;

    return (
        <AppLayout title={isSteam ? 'Steam Dashboard' : 'Market Dashboard'}>
            <Head title={isSteam ? 'Steam Dashboard | SkinBuddy' : 'Market Dashboard | SkinBuddy'} />

            <main className="sb-dashboard space-y-7 pb-8">
                <header className="sb-dashboard-hero">
                    <div className="relative z-10 flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
                        <div className="min-w-0">
                            <p className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] sv-accent">
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--sv-accent)]" />
                                {isSteam ? 'Steam Community / Overview' : `${game.toUpperCase()} / Market overview`}
                            </p>
                            <h1 className="max-w-3xl text-3xl font-semibold leading-[1.08] tracking-[-0.04em] sv-text sm:text-4xl">
                                {isSteam ? 'Your inventory at a glance.' : 'Know what is moving.'}
                            </h1>
                            <p className="mt-3 max-w-2xl text-sm leading-6 sv-muted">
                                {isSteam
                                    ? 'A quick read on collection value, pricing coverage and where your inventory is concentrated.'
                                    : 'A live market snapshot of listing supply, price movers and model forecasts. Open the detail views when you want to dig deeper.'}
                            </p>
                            {isSteam && steamAccount.name && (
                                <div className="mt-5 flex items-center gap-2.5">
                                    {steamAccount.avatar && <img src={steamAccount.avatar} alt="" className="h-7 w-7 rounded-full" loading="lazy" decoding="async" />}
                                    <span className="text-xs font-medium sv-text">{steamAccount.name}</span>
                                    <span className="text-[10px] sv-muted">Connected Steam account</span>
                                </div>
                            )}
                        </div>
                        <Link href={isSteam ? '/steam-community/portfolio' : `/${game}/market-intelligence`} className="sb-dashboard-primary-action">
                            {isSteam ? 'Open portfolio' : 'Explore market insights'}<ArrowRight size={15} />
                        </Link>
                    </div>
                    <div className="sb-dashboard-hero-foot">
                        <span>{isSteam ? 'Inventory value is an estimate' : 'Quotes require at least five active listings'}</span>
                        <span>{isSteam ? 'Prices require five fresh Steam Market listings' : 'Forecasts are not guaranteed outcomes'}</span>
                    </div>
                </header>
                <div className="sb-dashboard-customize">
                    <div>
                        <p className="text-xs font-semibold sv-text">Your dashboard</p>
                        <p className="mt-1 text-[10px] sv-muted">Keep the sections you use. Add them back whenever you need.</p>
                    </div>
                    <div className="relative flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setCustomizing(value => !value)}
                            className="sb-dashboard-customize-toggle"
                        >
                            {customizing ? 'Done' : 'Customize'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowAddMenu(value => !value)}
                            aria-label="Add dashboard block"
                            aria-expanded={showAddMenu}
                            title="Add a dashboard block"
                            className="sb-dashboard-add"
                        >
                            <Plus size={18} />
                        </button>
                        {showAddMenu && (
                            <div className="sb-dashboard-add-menu">
                                <p className="px-3 pb-2 text-[9px] font-bold uppercase tracking-[.15em] sv-muted">Available blocks</p>
                                {availableBlocks.length ? availableBlocks.map(block => (
                                    <button key={block.id} type="button" onClick={() => restoreBlock(block.id)}>
                                        <Plus size={13} /> {block.label}
                                    </button>
                                )) : (
                                    <p className="px-3 py-2 text-xs sv-muted">All available blocks are already on your dashboard.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>


                {isSteam ? (
                    <>
                        <DashboardBlock id="steam-metrics" title="Inventory overview" visible={!hiddenBlocks.includes('steam-metrics')} editing={customizing} onHide={hideBlock}>
<section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <Metric label="Estimated inventory value" value={formatMoney(stats.collection_value_dkk || 0)} detail="Based on available current market prices" icon={Wallet} href="/steam-community/portfolio" />
                            <Metric label="Inventory entries" value={number(inventoryEntries)} detail={`${number(stats.total_quantity)} total units across your inventory`} icon={Boxes} />
                            <Metric label="Pricing coverage" value={`${pricingCoverage.toFixed(1)}%`} detail={`${number(pricedEntries)} priced · ${number(stats.unpriced_items)} without a price`} icon={ChartNoAxesCombined} />
                            <Metric label="Priced entries" value={number(pricedEntries)} detail="Entries with an available market price" icon={Package} />
                        </section>
</DashboardBlock>

                        <DashboardBlock id="steam-holdings" title="Largest holdings" visible={!hiddenBlocks.includes('steam-holdings')} editing={customizing} onHide={hideBlock}>
<section className="sb-deferred-section">
                            <SectionHeading eyebrow="Inventory" title="Largest holdings by estimated value" description="Your highest-value priced inventory entries. Values are estimates, not guaranteed sale proceeds." href="/steam-community/portfolio" action="Manage portfolio" icon={Layers3} />
                            {mostListed.length ? (
                                <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3">
                                    {mostListed.map((item) => <ItemCard key={item.id} item={item} game={game} formatMoney={formatMoney} />)}
                                </div>
                            ) : <EmptyState>No priced Steam inventory entries are available yet.</EmptyState>}
                        </section>
</DashboardBlock>

                        <DashboardBlock id="steam-breakdowns" title="Inventory breakdowns" visible={!hiddenBlocks.includes('steam-breakdowns')} editing={customizing} onHide={hideBlock}>
<section className="sb-deferred-section grid gap-4 xl:grid-cols-2">
                            <BreakdownPanel title="Inventory by category" description="Estimated value grouped by item type." rows={categoryBreakdown} labelKey="category" formatMoney={formatMoney} />
                            <BreakdownPanel title="Inventory by game" description="Estimated value grouped by the associated game." rows={gameBreakdown} labelKey="game" formatMoney={formatMoney} />
                        </section>
</DashboardBlock>

                        <DashboardBlock id="steam-note" title="Valuation notes" visible={!hiddenBlocks.includes('steam-note')} editing={customizing} onHide={hideBlock}>
<section className="sb-deferred-section sb-dashboard-note">
                            <div className="sb-dashboard-note-icon"><Activity size={17} /></div>
                            <div>
                                <p className="text-xs font-semibold sv-text">Keep value and cash-out expectations separate</p>
                                <p className="mt-1 text-[11px] leading-5 sv-muted">Inventory value uses available market prices. It does not account for individual sale fees, buyer demand or the price you will necessarily receive when selling.</p>
                            </div>
                        </section>
</DashboardBlock>
                    </>
                ) : (
                    <>
                        <DashboardBlock id="market-pulse" title="Market pulse" visible={!hiddenBlocks.includes('market-pulse')} editing={customizing} onHide={hideBlock}>
<section className="sb-deferred-section">
                            <SectionHeading eyebrow="Market pulse" title="A quick read on current activity" description="Counts below describe the items returned in this market snapshot, not the entire market." icon={Activity} />
                            <div className="grid gap-3 sm:grid-cols-3">
                                <Metric label="Items with listing data" value={number(mostListed.length)} detail="Highest-supply items in this snapshot" icon={Package} href={marketPath} />
                                <Metric label="Price movers" value={number(gainers.length + losers.length)} detail={`${number(gainers.length)} rising · ${number(losers.length)} falling`} icon={TrendingUp} href={`/${game}/market-intelligence`} />
                                <Metric label="Active forecasts" value={number(forecasts.length)} detail="Pending model predictions with positive expected net profit" icon={BrainCircuit} href={`/${game}/analytics`} />
                            </div>
                        </section>
</DashboardBlock>

                        <DashboardBlock id="market-supply" title="Most listed items" visible={!hiddenBlocks.includes('market-supply')} editing={customizing} onHide={hideBlock}>
<section className="sb-deferred-section">
                            <SectionHeading eyebrow="Supply" title="Most listed items" description="Items with the highest available listing quantities." href={marketPath} action="Browse market" icon={Package} />
                            {mostListed.length ? (
                                <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3">
                                    {mostListed.map((item) => <ItemCard key={item.id} item={item} game={game} formatMoney={formatMoney} />)}
                                </div>
                            ) : <EmptyState>No listing data is available yet.</EmptyState>}
                        </section>
</DashboardBlock>

                        <DashboardBlock id="market-movers" title="Price movers" visible={!hiddenBlocks.includes('market-movers')} editing={customizing} onHide={hideBlock}>
<section className="sb-deferred-section grid gap-5 xl:grid-cols-2">
                            <div className="min-w-0">
                                <SectionHeading eyebrow="24-hour movement" title="Top gainers" description="Largest positive price changes in the available history window." href={`/${game}/analytics`} icon={TrendingUp} />
                                {gainers.length ? <div className="flex gap-3 overflow-x-auto pb-3">{gainers.map((item) => <ItemCard key={item.id} item={item} game={game} formatMoney={formatMoney} mode="movement" />)}</div> : <EmptyState>No positive price movements are available right now.</EmptyState>}
                            </div>
                            <div className="min-w-0">
                                <SectionHeading eyebrow="24-hour movement" title="Top decliners" description="Largest negative price changes in the available history window." href={`/${game}/analytics`} icon={TrendingDown} />
                                {losers.length ? <div className="flex gap-3 overflow-x-auto pb-3">{losers.map((item) => <ItemCard key={item.id} item={item} game={game} formatMoney={formatMoney} mode="movement" />)}</div> : <EmptyState>No negative price movements are available right now.</EmptyState>}
                            </div>
                        </section>
</DashboardBlock>

                        {forecasts.length > 0 && (
                            <DashboardBlock id="market-forecasts" title="Market forecasts" visible={!hiddenBlocks.includes('market-forecasts')} editing={customizing} onHide={hideBlock}>
<section className="sb-deferred-section">
                                <SectionHeading eyebrow="Model output" title="Market forecasts" description="Predictions are model estimates, separate from recorded market prices and never guaranteed outcomes." href={`/${game}/analytics`} action="Review analysis" icon={BrainCircuit} />
                                <div className="flex gap-3 overflow-x-auto pb-3">
                                    {forecasts.map((item) => <ForecastCard key={item.id} item={item} game={game} formatMoney={formatMoney} />)}
                                </div>
                            </section>
</DashboardBlock>
                        )}

                        {collections.length > 0 && (
                            <DashboardBlock id="market-collections" title="Collections" visible={!hiddenBlocks.includes('market-collections')} editing={customizing} onHide={hideBlock}>
<section className="sb-deferred-section">
                                <SectionHeading eyebrow="Explore" title="Collections" description="Browse items grouped by their original collection." href={`/${game}/collections`} action="All collections" icon={Layers3} />
                                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                                    <label className="flex items-center gap-2 text-[11px] sv-muted">
                                        <span>Sort by</span>
                                        <select value={collectionSort} onChange={event => setCollectionSort(event.target.value)} className="rounded-lg border sv-border bg-[var(--sv-surface)] px-3 py-2 text-xs sv-text outline-none focus:border-[var(--sv-accent)]">
                                            <option value="popular">Most popular</option>
                                            <option value="latest">Latest released</option>
                                            <option value="name">Name A–Z</option>
                                        </select>
                                    </label>
                                </div>
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                                    {sortedCollections.slice(0, 5).map((collection) => (
                                        <Link key={collection.id} href={`/${game}/collections/${collection.slug}`} className="sb-dashboard-collection">
                                            <div className="sb-dashboard-collection-image">
                                                {collection.image_url ? <img src={collection.image_url} alt="" loading="lazy" decoding="async" /> : <Layers3 size={26} className="sv-muted" />}
                                            </div>
                                            <p className="mt-3 line-clamp-2 text-xs font-semibold sv-text">{collection.name}</p>
                                        </Link>
                                    ))}
                                </div>
                            </section>
</DashboardBlock>
                        )}

                        <DashboardBlock id="market-note" title="Market notes" visible={!hiddenBlocks.includes('market-note')} editing={customizing} onHide={hideBlock}>
<section className="sb-deferred-section sb-dashboard-note">
                            <div className="sb-dashboard-note-icon"><Activity size={17} /></div>
                            <div>
                                <p className="text-xs font-semibold sv-text">Read market signals in context</p>
                                <p className="mt-1 text-[11px] leading-5 sv-muted">Listing quantity shows available supply, historical price movement shows what has changed, and model forecasts show an estimate of what may happen. None of these alone guarantees liquidity or a future selling price.</p>
                            </div>
                        </section>
</DashboardBlock>
                    </>
                )}

                <footer className="flex flex-wrap items-center justify-between gap-3 border-t sv-border pt-4 text-[10px] sv-muted">
                    <span>SkinBuddy · Market and inventory overview</span>
                    <span>{isSteam ? 'Steam Community inventory' : 'Market pricing supplied by Skinport'}</span>
                </footer>
            </main>
        </AppLayout>
    );
}
