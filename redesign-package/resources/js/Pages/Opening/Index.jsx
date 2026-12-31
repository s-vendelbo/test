import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
    Boxes, Package, Sticker, Trophy, Search, Sparkles,
    ChevronRight, ExternalLink, LockKeyhole, ShieldAlert, ChevronDown, Scale,
} from 'lucide-react';

const categories = [
    { id: 'all', label: 'All containers', icon: Sparkles },
    { id: 'armory', label: 'Armory', icon: Boxes },
    { id: 'cases', label: 'Cases', icon: Package },
    { id: 'capsules', label: 'Sticker capsules', icon: Sticker },
    { id: 'souvenir', label: 'Souvenir', icon: Trophy },
];

const rarityColors = {
    'Consumer Grade': '#5797c9',
    'Industrial Grade': '#5797c9',
    'Mil-Spec Grade': '#1764d5',
    'High Grade': '#5797c9',
    'Remarkable': '#6935c7',
    'Restricted': '#6935c7',
    'Exotic': '#a20db5',
    'Classified': '#a20db5',
    'Covert': '#bd252d',
    'Extraordinary': '#bd252d',
    'Rare special': '#d4a52d',
    'Contraband': '#d4a52d',
};

const money = (value) => {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number(value));
};

const percent = (value) => (
    value === null || value === undefined || !Number.isFinite(Number(value))
        ? '—'
        : `${Number(value).toFixed(2)}%`
);

const categoryLabel = (type) => ({
    armory: 'Armory offer',
    cases: 'Weapon case',
    capsules: 'Sticker capsule',
    souvenir: 'Souvenir package',
}[type] || 'Container');

export default function Index({
    openingOpportunities = [],
    selectedContainer = null,
    dataStatus = {},
    openingMeta = {},
    feeAssumptions = {
        standard_fee_percent: 8,
    },
}) {
    const [category, setCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [detailMode, setDetailMode] = useState('odds');
    const [visibleCount, setVisibleCount] = useState(36);
    const [sortBy, setSortBy] = useState('name');
    const [dropSearch, setDropSearch] = useState('');
    const [dropSort, setDropSort] = useState('probability');
    const [comparisonOpen, setComparisonOpen] = useState(false);
    const [compareSort, setCompareSort] = useState('cost');
    const [compareIds, setCompareIds] = useState(() => (
        selectedContainer?.id ? [String(selectedContainer.id), '', ''] : ['', '', '']
    ));

    useEffect(() => {
        setDropSearch('');
        setDropSort('probability');
        if (selectedContainer?.id) {
            const id = String(selectedContainer.id);
            setCompareIds((current) => [id, ...current.filter((value) => value && value !== id)].slice(0, 3).concat(['', '', '']).slice(0, 3));
        }
    }, [selectedContainer?.id]);

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        const results = openingOpportunities.filter((item) => {
            const inCategory = category === 'all' || item.type === category;
            const matches = !query || String(item.name || '').toLowerCase().includes(query);
            return inCategory && matches;
        });

        return results.sort((a, b) => {
            const aCost = a.opening_cost == null ? null : Number(a.opening_cost);
            const bCost = b.opening_cost == null ? null : Number(b.opening_cost);

            if (sortBy !== 'name') {
                if (aCost === null && bCost !== null) return 1;
                if (bCost === null && aCost !== null) return -1;
                if (aCost !== null && bCost !== null && aCost !== bCost) {
                    return sortBy === 'cost_high' ? bCost - aCost : aCost - bCost;
                }
            }

            return String(a.name || '').localeCompare(String(b.name || ''));
        });
    }, [openingOpportunities, category, search, sortBy]);

    useEffect(() => {
        setVisibleCount(36);
    }, [category, search]);

    const selected = selectedContainer;
    const selectedIsInResults = filtered.some((item) => String(item.id) === String(selected?.id));
    const visibleContainers = filtered.slice(0, visibleCount);
    const categoryCounts = openingOpportunities.reduce((counts, item) => {
        counts[item.type] = (counts[item.type] || 0) + 1;
        return counts;
    }, {});

    const chooseContainer = (item) => {
        router.get('/cs2/opening', { container: item.id }, {
            preserveScroll: true,
            preserveState: false,
        });
    };

    const rarities = Array.isArray(selected?.rarity_breakdown)
        ? selected.rarity_breakdown
        : [];

    const visibleDrops = useMemo(() => {
        const query = dropSearch.trim().toLowerCase();
        const drops = (Array.isArray(selected?.drops) ? selected.drops : []).filter((drop) => {
            if (!query) return true;
            return [drop.name, drop.rarity, drop.market_name]
                .some((value) => String(value || '').toLowerCase().includes(query));
        });

        return drops.sort((a, b) => {
            if (dropSort === 'probability') {
                return (Number(b.probability) || 0) - (Number(a.probability) || 0);
            }
            if (dropSort === 'price_high' || dropSort === 'price_low') {
                const aRawPrice = a.price_min ?? a.price;
                const bRawPrice = b.price_min ?? b.price;
                const aPrice = aRawPrice == null ? Number.NaN : Number(aRawPrice);
                const bPrice = bRawPrice == null ? Number.NaN : Number(bRawPrice);
                const aKnown = Number.isFinite(aPrice);
                const bKnown = Number.isFinite(bPrice);
                if (!aKnown && bKnown) return 1;
                if (!bKnown && aKnown) return -1;
                if (aKnown && bKnown && aPrice !== bPrice) {
                    return dropSort === 'price_high' ? bPrice - aPrice : aPrice - bPrice;
                }
            }
            return String(a.name || '').localeCompare(String(b.name || ''));
        });
    }, [selected?.drops, dropSearch, dropSort]);

    const comparisonRows = compareIds
        .map((id) => openingOpportunities.find((item) => String(item.id) === String(id)))
        .filter(Boolean)
        .sort((a, b) => {
            const aVerified = a.roi_status === 'complete' && a.net_roi_percent != null && Number.isFinite(Number(a.net_roi_percent));
            const bVerified = b.roi_status === 'complete' && b.net_roi_percent != null && Number.isFinite(Number(b.net_roi_percent));
            if (compareSort !== 'cost') {
                if (aVerified !== bVerified) return aVerified ? -1 : 1;
                if (aVerified && bVerified) {
                    const aValue = compareSort === 'chance' ? Number(a.net_profit_chance) : Number(a.net_roi_percent);
                    const bValue = compareSort === 'chance' ? Number(b.net_profit_chance) : Number(b.net_roi_percent);
                    const aKnown = (compareSort === 'chance' ? a.net_profit_chance != null : a.net_roi_percent != null) && Number.isFinite(aValue);
                    const bKnown = (compareSort === 'chance' ? b.net_profit_chance != null : b.net_roi_percent != null) && Number.isFinite(bValue);
                    if (aKnown !== bKnown) return aKnown ? -1 : 1;
                    if (aKnown && bKnown && aValue !== bValue) return bValue - aValue;
                }
            }
            if (a.opening_cost == null && b.opening_cost != null) return 1;
            if (b.opening_cost == null && a.opening_cost != null) return -1;
            return (Number(a.opening_cost) || 0) - (Number(b.opening_cost) || 0);
        });

    const setCompareSlot = (slot, value) => {
        setCompareIds((current) => {
            const next = [...current];
            if (value && next.some((id, index) => index !== slot && id === value)) return current;
            next[slot] = value;
            return next;
        });
    };

    return (
        <AppLayout title="Opening">
            <Head title="CS2 Opening Intelligence | SkinBuddy" />

            <div className="mx-auto max-w-[1750px] space-y-5 pb-10">
                <div className="flex items-center justify-between gap-3">
                    <Link href="/cs2/opening" className="inline-flex items-center gap-2 rounded-xl border sv-border sv-panel-soft px-3 py-2 text-xs font-semibold sv-text transition hover:border-[var(--sv-accent)]">
                        <ChevronRight size={14} className="rotate-180" /> All opening opportunities
                    </Link>
                    <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] sv-muted sm:block">CS2 · Container analysis</span>
                </div>
                <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] sv-accent">
                            <Sparkles size={13} />
                            CS2 / Opening economics
                        </div>
                        <h1 className="text-3xl font-semibold tracking-tight sv-text sm:text-4xl">
                            Opening, with the numbers exposed.
                        </h1>
                        <p className="mt-2 max-w-3xl text-sm leading-6 sv-muted">
                            Select a container to inspect its opening cost, possible drops,
                            rarity probabilities and market value. Return estimates only appear
                            when the model and every required price have sufficient coverage.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 self-start rounded-full border sv-border sv-panel-soft px-3 py-2 text-xs sv-muted sm:self-auto">
                        <span className={`h-2 w-2 rounded-full ${selected?.roi_status === 'complete' ? 'bg-emerald-400' : selected?.rarity_breakdown?.length ? 'bg-amber-400' : 'bg-slate-400'}`} />
                        {selected?.roi_status === 'complete' ? 'ROI model active' : selected?.rarity_breakdown?.length ? (selected.probability_status === 'estimated' ? 'Estimated rarity model' : 'Published rarity odds loaded') : 'Rarity odds unavailable'}
                    </div>
                </header>

                <section className="rounded-2xl border sv-border sv-surface p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                            <div className="text-[10px] font-bold uppercase tracking-[0.18em] sv-accent">Compare before opening</div>
                            <h2 className="mt-1 text-base font-semibold sv-text">Container comparison</h2>
                            <p className="mt-1 text-xs leading-5 sv-muted">Compare up to three containers side by side before deciding what to open.</p>
                        </div>
                        <button type="button" onClick={() => setComparisonOpen((open) => !open)} aria-expanded={comparisonOpen} aria-controls="opening-container-comparison" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[var(--sv-accent)]" style={comparisonOpen ? { color: 'var(--sv-accent)', background: 'var(--sv-accent-soft)', borderColor: 'var(--sv-accent)' } : { color: 'var(--sv-text)', background: 'var(--sv-surface-secondary)', borderColor: 'var(--sv-border)' }}>
                            <Scale size={14} /> {comparisonOpen ? 'Hide comparison' : 'Open comparison'}
                            <span className="rounded-md px-1.5 py-0.5 text-[10px]" style={{ background: 'var(--sv-surface)' }}>{comparisonRows.length}/3</span>
                            <ChevronDown size={14} className={comparisonOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
                        </button>
                    </div>
                    {comparisonOpen && <div id="opening-container-comparison" className="mt-4 border-t sv-border pt-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <label className="flex items-center gap-2 text-[10px] font-semibold sv-muted">
                                Rank by
                                <select value={compareSort} onChange={(event) => setCompareSort(event.target.value)} aria-label="Rank compared containers" className="rounded-lg border sv-border sv-panel-soft px-2.5 py-2 text-[10px] sv-text outline-none focus:border-[var(--sv-accent)]">
                                    <option value="cost">Lowest opening cost</option>
                                    <option value="roi">Highest verified net ROI</option>
                                    <option value="chance">Highest chance to beat cost</option>
                                </select>
                            </label>
                            <span className="text-[10px] sv-muted">{comparisonRows.length}/3 selected</span>
                        </div>
                    </div>
                    <div className="grid gap-2 md:grid-cols-3">
                        {[0, 1, 2].map((slot) => (
                            <label key={slot} className="block min-w-0">
                                <span className="mb-1.5 block text-[10px] font-semibold sv-muted">Container {slot + 1}</span>
                                <select
                                    value={compareIds[slot] || ''}
                                    onChange={(event) => setCompareSlot(slot, event.target.value)}
                                    aria-label={`Choose container ${slot + 1} to compare`}
                                    className="w-full rounded-xl border sv-border sv-panel-soft px-3 py-2.5 text-xs sv-text outline-none focus:border-[var(--sv-accent)]"
                                >
                                    <option value="">Choose a container…</option>
                                    {openingOpportunities.map((item) => (
                                        <option
                                            key={item.id}
                                            value={String(item.id)}
                                            disabled={compareIds.some((id, index) => index !== slot && id === String(item.id))}
                                        >
                                            {item.name} · {categoryLabel(item.type)}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ))}
                    </div>

                    {comparisonRows.length > 0 ? (
                        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {comparisonRows.map((item, index) => {
                                const isSelected = String(item.id) === String(selected?.id);
                                const hasVerifiedRoi = item.roi_status === 'complete'
                                    && item.net_roi_percent != null
                                    && Number.isFinite(Number(item.net_roi_percent))
                                    && item.expected_net_value != null
                                    && Number.isFinite(Number(item.expected_net_value));
                                const comparisonNetValue = isSelected && selected?.expected_net_value != null
                                    ? selected.expected_net_value
                                    : item.expected_net_value;
                                const comparisonNetRoi = isSelected && selected?.net_roi_percent != null
                                    ? selected.net_roi_percent
                                    : item.net_roi_percent;
                                const comparisonNetChance = isSelected && selected?.net_profit_chance != null
                                    ? selected.net_profit_chance
                                    : item.net_profit_chance;
                                const oddsLabel = item.probability_status === 'published'
                                    ? 'Published table'
                                    : item.probability_status === 'estimated'
                                        ? 'Estimated model'
                                        : 'Odds unavailable';
                                return (
                                    <article key={item.id} className={`min-w-0 rounded-xl border p-3 ${isSelected ? 'border-[var(--sv-accent)] bg-[var(--sv-accent)]/5' : 'sv-border sv-panel-soft'}`}>
                                        <div className="flex items-start gap-3">
                                            {item.image_url
                                                ? <img src={item.image_url} alt="" loading="lazy" decoding="async" className="h-11 w-11 shrink-0 object-contain" />
                                                : <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg sv-surface"><Package size={17} className="sv-muted" /></div>}
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs font-semibold sv-text">{item.name}</p>
                                                <p className="mt-0.5 text-[10px] sv-muted">{categoryLabel(item.type)} · {compareSort === 'cost' ? 'cost' : compareSort === 'roi' ? 'verified ROI' : 'net break-even'} rank #{index + 1}</p>
                                            </div>
                                            {isSelected && <span className="rounded-full bg-[var(--sv-accent)]/10 px-2 py-1 text-[9px] font-bold sv-accent">Analysed</span>}
                                        </div>
                                        <div className="mt-3 grid grid-cols-2 gap-2">
                                            <CompareMetric label="Cost per open" value={item.opening_cost != null ? money(item.opening_cost) : 'Unavailable'} />
                                            <CompareMetric label="Possible drops" value={Number(item.drop_count || 0).toLocaleString()} />
                                            <CompareMetric label="Odds quality" value={oddsLabel} />
                                            <CompareMetric
                                                label="Container quote"
                                                value={item.type === 'armory'
                                                    ? 'Not required · fixed Star cost'
                                                    : item.container_price_fresh
                                                        ? 'Fresh · under 24h'
                                                        : item.container_price != null
                                                            ? 'Stale quote'
                                                            : 'No quote'}
                                            />
                                        </div>
                                        <div className="mt-3 rounded-lg border sv-border p-2.5">
                                            <p className="text-[9px] font-bold uppercase tracking-wider sv-muted">Expected net return</p>
                                            {hasVerifiedRoi && comparisonNetValue != null ? (
                                                <div className="mt-1 flex items-baseline justify-between gap-2">
                                                    <strong className="text-sm sv-text">{money(comparisonNetValue)}</strong>
                                                    <span className="text-right text-[10px] font-semibold sv-muted">Net ROI {percent(comparisonNetRoi)}<br />Chance net beats cost {comparisonNetChance != null ? percent(comparisonNetChance) : '—'}</span>
                                                </div>
                                            ) : (
                                                <p className="mt-1 text-[10px] leading-4 sv-muted">
                                                    {item.roi_reason || (isSelected ? 'Not enough verified prices to calculate.' : 'Select this container to load its drop prices and calculate.')}
                                                </p>
                                            )}
                                            <div className="mt-2 border-t sv-border pt-2">
                                                <p className="text-[9px] sv-muted">Exact outcome quotes</p>
                                                <p className="mt-0.5 text-[10px] font-semibold sv-text">
                                                    {item.roi_coverage
                                                        ? `${item.roi_coverage.priced ?? 0} priced outcomes · ${percent(item.roi_coverage.probability_percent)} probability covered`
                                                        : isSelected
                                                            ? (selected.type === 'cases' || selected.type === 'souvenir'
                                                                ? `${(selected.type === 'souvenir' ? selected.souvenir_outcome_coverage : selected.case_outcome_coverage)?.fresh ?? 0}/${(selected.type === 'souvenir' ? selected.souvenir_outcome_coverage : selected.case_outcome_coverage)?.total ?? 0} fresh outcomes`
                                                                : `${selected.drop_price_count ?? 0}/${selected.drops_total ?? 0} drops priced`)
                                                            : 'Not fully verified'}
                                                </p>
                                            </div>
                                        </div>
                                        {!isSelected && (
                                            <button
                                                type="button"
                                                onClick={() => chooseContainer(item)}
                                                className="mt-3 w-full rounded-lg border sv-border px-3 py-2 text-[10px] font-semibold sv-text transition hover:border-[var(--sv-accent)]/50"
                                            >
                                                Analyse this container
                                            </button>
                                        )}
                                        <p className="mt-2 text-[9px] leading-4 sv-muted">
                                            {item.probability_status === 'estimated'
                                                ? 'Odds are modelled estimates, not official Valve probabilities.'
                                                : item.probability_status === 'published'
                                                    ? 'Uses a published disclosure; regional applicability may vary.'
                                                    : 'No verified probability model is available for this container.'}
                                        </p>
                                    </article>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="mt-4 rounded-xl border sv-border sv-panel-soft px-4 py-6 text-center">
                            <p className="text-xs font-semibold sv-text">Add containers to compare</p>
                            <p className="mt-1 text-[10px] sv-muted">Choose up to three cases, capsules, Armory offers or souvenir packages above.</p>
                        </div>
                    )}
                    </div>}
                </section>

                                {!selected ? (
                    <section className="rounded-2xl border sv-border sv-surface p-8 text-center">
                        <Package size={28} className="mx-auto sv-accent" />
                        <h2 className="mt-4 text-lg font-semibold sv-text">
                            {openingOpportunities.length === 0
                                ? 'Opening catalogue not connected yet'
                                : 'Choose a container to analyse'}
                        </h2>
                        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 sv-muted">
                            {openingOpportunities.length === 0
                                ? 'The catalogue has not been imported. Once it is synced, cases, sticker capsules, Armory offers and souvenir packages will appear here.'
                                : 'Return to the opportunity catalogue to choose a case, capsule, Armory offer or souvenir package.'}
                        </p>
                        {openingOpportunities.length === 0 && (
                            <div className="mx-auto mt-6 grid max-w-3xl gap-2 text-left sm:grid-cols-3">
                                <DataStatus label="Container catalogue" value={dataStatus.container_catalogue} />
                                <DataStatus label="Drop pools" value={dataStatus.drop_tables} />
                                <DataStatus label="Market prices" value={dataStatus.market_prices} />
                            </div>
                        )}
                    </section>
                ) : (
                    <div className="grid items-start gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
                        <aside className="space-y-4">
                            <section className="overflow-hidden rounded-2xl border sv-border sv-surface">
                                <div className="bg-gradient-to-br from-[var(--sv-accent)]/15 via-transparent to-transparent p-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="rounded-full border sv-border sv-panel-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider sv-text">
                                            {categoryLabel(selected.type)}
                                        </span>
                                        <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${selected.rarity_breakdown?.length ? (selected.probability_status === 'estimated' ? 'bg-amber-400/10 text-amber-400' : 'bg-emerald-400/10 text-emerald-400') : 'bg-amber-400/10 text-amber-400'}`}>
                                            {selected.rarity_breakdown?.length ? selected.probability_label : 'Odds unavailable'}
                                        </span>
                                    </div>

                                    <div className="mt-5 flex items-center gap-3">
                                        {selected.image_url ? (
                                            <img src={selected.image_url} alt="" className="h-20 w-20 shrink-0 object-contain" />
                                        ) : (
                                            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border sv-border sv-panel-soft">
                                                <Package size={30} className="sv-accent" />
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <h2 className="text-lg font-bold leading-tight sv-text">{selected.name}</h2>
                                            <p className="mt-1 text-[11px] sv-muted">
                                                {selected.drop_count ?? 0} possible catalogue drops
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-5 rounded-xl border sv-border sv-panel-soft p-3">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider sv-muted">Opening cost</p>
                                        <p className="mt-1 text-3xl font-bold tracking-tight sv-text">
                                            {money(selected.opening_cost)}
                                        </p>
                                        <p className="mt-1 text-[10px] sv-muted">
                                            {selected.opening_cost_label}
                                        </p>
                                    </div>

                                    <div className="mt-2 grid min-w-0 grid-cols-2 gap-2">
                                        <Metric label="Expected listing value" value={selected.expected_value != null ? money(selected.expected_value) : '—'} />
                                        <Metric
                                            label="Listing value vs cost"
                                            value={selected.expected_value != null && selected.opening_cost != null ? money(selected.expected_value - selected.opening_cost) : '—'}
                                            tone={selected.expected_value != null && selected.opening_cost != null ? (selected.expected_value >= selected.opening_cost ? 'positive' : 'negative') : 'default'}
                                        />
                                        <Metric label="Listing-value ROI" value={selected.roi_percent != null ? percent(selected.roi_percent) : '—'} />
                                        <Metric label="Chance lowest ask > cost" value={selected.ask_above_cost_chance != null ? percent(selected.ask_above_cost_chance) : '—'} />
                                    </div>
                                    <div className="mt-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">After estimated Skinport seller fee</p>
                                            <span className="text-[9px] sv-muted">{feeAssumptions.standard_fee_percent}% standard public fee · high-value discount not assumed</span>
                                        </div>
                                        <div className="grid min-w-0 grid-cols-2 gap-2">
                                            <Metric label="Estimated net proceeds" value={selected.expected_net_value != null ? money(selected.expected_net_value) : '—'} />
                                            <Metric
                                                label="Net P/L vs cost"
                                                value={selected.net_profit_loss != null ? money(selected.net_profit_loss) : '—'}
                                                tone={selected.net_profit_loss != null ? (selected.net_profit_loss >= 0 ? 'positive' : 'negative') : 'default'}
                                            />
                                            <Metric label="Net ROI" value={selected.net_roi_percent != null ? percent(selected.net_roi_percent) : '—'} />
                                            <Metric label="Chance net > cost" value={selected.net_profit_chance != null ? percent(selected.net_profit_chance) : '—'} />
                                        </div>
                                        <p className="mt-2 text-[9px] leading-4 sv-muted">Assumes each reward sells at its current lowest Skinport ask, less the estimated public seller fee. It does not account for time to sell, price movement, undercutting or liquidity, and is not guaranteed cash-out value. <a href="https://skinport.com/faq" target="_blank" rel="noreferrer" className="font-semibold sv-accent hover:underline">Fee details</a>.</p>
                                    </div>
                                    {selected.roi_status !== 'complete' && selected.roi_reason && (
                                        <div className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[10px] leading-4 text-amber-700 dark:text-amber-300">
                                            <strong className="font-semibold">ROI not verified:</strong> {selected.roi_reason}
                                        </div>
                                    )}
                                    {selected.outcome_probability_coverage && (
                                        <p className="mt-2 text-[9px] sv-muted">
                                            Probability coverage: {percent(selected.outcome_probability_coverage.percent)}
                                            {selected.outcome_probability_coverage.complete ? ' · complete outcome set' : ' · incomplete, ROI withheld'}.
                                        </p>
                                    )}
                                    {selected.roi_basis && (
                                        <p className="mt-2 text-[10px] leading-4 sv-muted">{selected.roi_basis}.</p>
                                    )}
                                </div>

                                <div className="space-y-3 border-t sv-border p-4">
                                    {selected.steam_url ? (
                                        <a
                                            href={selected.steam_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--sv-accent)] px-4 py-3 text-xs font-bold text-white transition hover:brightness-110"
                                        >
                                            Open in Steam <ExternalLink size={13} />
                                        </a>
                                    ) : (
                                        <div className="flex items-center justify-center gap-2 rounded-xl border sv-border sv-panel-soft px-4 py-3 text-xs font-semibold sv-muted">
                                            <LockKeyhole size={13} /> {selected.type === 'armory' ? 'Armory Star redemption' : 'Steam market name unavailable'}
                                        </div>
                                    )}

                                    <div>
                                        <h3 className="text-xs font-bold uppercase tracking-wider sv-muted">Data coverage</h3>
                                        <div className="mt-3 space-y-2.5">
                                            {selected.type === 'armory'
                                                ? <InfoLine label="Stars required" value={`${selected.stars_required} Stars`} />
                                                : <InfoLine label="Container price" value={selected.container_price !== null ? money(selected.container_price) : 'Unavailable'} />}
                                            <InfoLine label="Price source" value={selected.price_source || selected.drop_price_source || 'Not matched'} />
                                            <InfoLine label="Price updated" value={selected.price_updated_at || selected.drop_prices_updated_at || 'Unknown'} />
                                            <InfoLine label="Drop contents" value={selected.drop_table_source || 'Not connected'} />
                                            <InfoLine label="Rarity odds" value={selected.probability_source || 'Not verified'} />
                                            {['cases', 'souvenir'].includes(selected.type) && (
                                                <InfoLine
                                                    label="Exact outcome prices"
                                                    value={`${(selected.type === 'souvenir' ? selected.souvenir_outcome_coverage : selected.case_outcome_coverage)?.fresh ?? 0}/${(selected.type === 'souvenir' ? selected.souvenir_outcome_coverage : selected.case_outcome_coverage)?.total ?? 0} fresh · ${(selected.type === 'souvenir' ? selected.souvenir_outcome_coverage : selected.case_outcome_coverage)?.wear_models ?? 0}/${(selected.type === 'souvenir' ? selected.souvenir_outcome_coverage : selected.case_outcome_coverage)?.drops_total ?? 0} wear models`}
                                                />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <section className="rounded-2xl border sv-border sv-surface p-4">
                                <div className="flex items-center gap-2">
                                    <ShieldAlert size={15} className={selected.expected_value != null ? "text-emerald-400" : "text-amber-400"} />
                                    <h3 className="text-xs font-semibold sv-text">{selected.expected_value != null ? 'ROI methodology' : 'Why ROI is withheld'}</h3>
                                </div>
                                <p className="mt-3 text-xs leading-5 sv-muted">
                                    {selected.expected_value != null
                                        ? selected.roi_basis
                                        : selected.type === 'cases'
                                            ? 'Case listing-value ROI is before fees and requires fresh exact Skinport listings for every possible wear and eligible StatTrak outcome. A separate net estimate applies the public seller fee. Lowest asks are not guaranteed sale proceeds; wear probabilities are community estimates, not official Valve probabilities.'
                                            : selected.type === 'souvenir'
                                                ? 'Souvenir estimates use the package-specific rarity table where supported, exact Souvenir wear listings and a community-measured wear model. Sticker premiums are not separately modelled. The listing-value figure is before fees; the separate net estimate applies Skinport public seller fees.'
                                                : selected.type === 'armory'
                                                    ? 'Armory listing-value estimates depend on the reward pool. Sticker and charm pools can be estimated when every exact Skinport listing is fresh; skin pools also need wear and StatTrak modelling. A separate net estimate applies Skinport public seller fees.'
                                                    : 'Capsule listing-value estimates need an estimated rarity model and a fresh exact Skinport listing for every possible sticker or autograph drop. The listing-value figure is before fees; a separate net estimate applies Skinport public seller fees.'}
                                </p>
                            </section>
                        </aside>

                        <main className="min-w-0 space-y-4">
                            <section className="overflow-hidden rounded-2xl border sv-border sv-surface">
                                <div className="flex flex-col justify-between gap-3 border-b sv-border p-3 sm:flex-row sm:items-center">
                                    <div>
                                        <h3 className="text-sm font-semibold sv-text">{detailMode === 'odds' ? 'Rarity odds' : 'Listing value by rarity'}</h3>
                                        <p className="mt-1 text-xs sv-muted">
                                            {detailMode === 'odds'
                                                ? `Chance of receiving each rarity per opening. ${selected.probability_label || 'Probability model unavailable'}. Case and supported souvenir tables use the Perfect World China disclosure; Valve has not published regional odds for other markets. Capsule and Armory odds are marked estimates.`
                                                : 'Share of estimated listing value contributed by each rarity. This view requires complete item pricing.'}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="flex rounded-xl border sv-border sv-panel-soft p-1">
                                            <button type="button" aria-pressed={detailMode === 'value'} onClick={() => setDetailMode('value')} className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${detailMode === 'value' ? 'bg-[var(--sv-accent-soft)] sv-accent' : 'sv-muted hover:sv-text'}`}>Value</button>
                                            <button type="button" aria-pressed={detailMode === 'odds'} onClick={() => setDetailMode('odds')} className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${detailMode === 'odds' ? 'bg-[var(--sv-accent-soft)] sv-accent' : 'sv-muted hover:sv-text'}`}>Odds</button>
                                        </div>
                                        <span className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${rarities.length ? 'bg-emerald-400/10 text-emerald-400' : 'bg-amber-400/10 text-amber-400'}`}>
                                            {rarities.length ? (selected.probability_status === 'estimated' ? 'Estimated tier odds' : 'Published tier odds') : 'Odds unavailable'}
                                        </span>
                                    </div>
                                </div>

                                {rarities.length ? (
                                    <RarityChart rarities={rarities} mode={detailMode} />
                                ) : (
                                    <div className="flex min-h-[360px] flex-col items-center justify-center sv-panel-soft p-8 text-center">
                                        <LockKeyhole size={30} className="sv-muted" />
                                        <h3 className="mt-4 text-lg font-semibold sv-text">Drop odds not verified</h3>
                                        <p className="mt-2 max-w-md text-xs leading-6 sv-muted">
                                            We have imported the possible contents for this container. The next step is to attach a verified probability model for each rarity and drop.
                                        </p>
                                    </div>
                                )}


                            </section>

                            <section className="overflow-hidden rounded-2xl border sv-border sv-surface">
                                <div className="space-y-3 border-b sv-border p-4">
                                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                                        <div>
                                            <h3 className="text-sm font-semibold sv-text">Possible drops</h3>
                                            <p className="mt-1 text-[11px] sv-muted">
                                                Items listed by the catalogue source. Cases include eligible StatTrak outcomes; souvenir packages use their own rarity-set table and Souvenir wear variants. Wear bands are community estimates, not official odds.
                                                {selected.drops_total > selected.drops?.length ? ` Showing ${selected.drops?.length} of ${selected.drops_total} drops.` : ''}
                                            </p>
                                        </div>
                                        <span className="text-[10px] sv-muted">{visibleDrops.length} shown · {selected.drop_count ?? 0} total</span>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_190px]">
                                        <label className="flex min-w-0 items-center gap-2 rounded-xl border sv-border sv-panel-soft px-3">
                                            <Search size={14} className="shrink-0 sv-muted" />
                                            <input value={dropSearch} onChange={(event) => setDropSearch(event.target.value)} placeholder="Search possible rewards…" aria-label="Search possible drops" className="min-w-0 flex-1 bg-transparent py-2.5 text-xs sv-text outline-none placeholder:sv-muted" />
                                        </label>
                                        <select value={dropSort} onChange={(event) => setDropSort(event.target.value)} aria-label="Sort possible drops" className="rounded-xl border sv-border sv-panel-soft px-3 py-2.5 text-xs sv-text outline-none">
                                            <option value="probability">Highest drop chance</option>
                                            <option value="price_high">Highest observed price</option>
                                            <option value="price_low">Lowest observed price</option>
                                            <option value="name">Name A–Z</option>
                                        </select>
                                    </div>
                                </div>

                                {Array.isArray(selected.drops) && selected.drops.length > 0 ? (
                                    <>
                                    {['cases', 'souvenir'].includes(selected.type) && (
                                        <div className="border-b sv-border px-4 py-3">
                                            <p className="text-[10px] leading-5 sv-muted">
                                                Item chances split the published rarity odds equally within each tier. Eligible skins have a 10% StatTrak roll. Wear chances are estimates from community-measured float data fitted to each skin's min/max float; Valve does not publish wear odds.
                                            </p>
                                            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5">
                                                {[
                                                    ['Factory New', '#35b978'],
                                                    ['Minimal Wear', '#8dbd3f'],
                                                    ['Field-Tested', '#d6a52e'],
                                                    ['Well-Worn', '#d97736'],
                                                    ['Battle-Scarred', '#c34b4b'],
                                                    ['No wear', '#64748b'],
                                                ].map(([label, color]) => (
                                                    <span key={label} className="inline-flex items-center gap-1.5 text-[9px] sv-muted">
                                                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                                                        {label}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <div className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                                        {visibleDrops.map((drop, index) => (
                                            <div key={drop.id || `${drop.name}-${index}`} className="group/drop relative flex min-w-0 items-center gap-3 overflow-hidden rounded-xl border p-2.5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg" style={{ borderColor: rarityColors[drop.rarity] || '#64748b', background: `linear-gradient(125deg, color-mix(in srgb, ${rarityColors[drop.rarity] || "#64748b"} 24%, var(--sv-surface)), color-mix(in srgb, ${rarityColors[drop.rarity] || "#64748b"} 8%, var(--sv-surface-secondary)) 62%, var(--sv-surface))` }}>
                                                {drop.image_url ? (
                                                    <img src={drop.image_url} alt="" loading="lazy" decoding="async" className="relative h-12 w-12 shrink-0 object-contain drop-shadow-md transition duration-200 group-hover/drop:scale-110" />
                                                ) : (
                                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg sv-surface">
                                                        <Package size={16} className="sv-muted" />
                                                    </div>
                                                )}
                                                <div className="pointer-events-none absolute -right-7 -top-8 h-20 w-20 rounded-full opacity-20 blur-2xl" style={{ background: rarityColors[drop.rarity] || '#64748b' }} />
                                                <div className="relative min-w-0">
                                                    <p className="truncate text-xs font-semibold sv-text">{drop.name}</p>
                                                    <p className="mt-1 truncate text-[10px] font-semibold" style={{ color: rarityColors[drop.rarity] || 'var(--sv-muted)' }}>
                                                        {drop.rarity || (drop.is_rare ? 'Rare drop' : 'Rarity not listed')}
                                                        {drop.probability != null ? ` · ${percent(drop.probability)}` : ''}
                                                    </p>
                                                    <p className="mt-1 truncate text-[10px] font-semibold sv-text">
                                                        {drop.price_is_exact && drop.price !== null
                                                            ? `${money(drop.price)} ask · net ${money(drop.estimated_net_price)}`
                                                            : drop.price_min !== null && drop.price_min !== undefined
                                                                ? `${money(drop.price_min)}–${money(drop.price_max)} · ${drop.price_variants} wear variants`
                                                                : 'Market price unavailable'}
                                                    </p>
                                                    {['cases', 'souvenir'].includes(selected.type) && (
                                                        <div className="mt-2 space-y-1.5">
                                                            <div className="flex flex-wrap gap-1 text-[9px]">
                                                                <span className="rounded-md border sv-border px-1.5 py-1 sv-muted">{selected.type === 'souvenir' ? 'Souvenir' : 'Normal'} {percent(drop.normal_probability)} per open</span>
                                                                {drop.stattrak_eligible && (
                                                                    <span className="rounded-md border sv-border px-1.5 py-1 sv-muted">StatTrak {percent(drop.stattrak_probability)} per open</span>
                                                                )}
                                                                {drop.wear_model_status === 'estimated' && (
                                                                    <span className="rounded-md border border-amber-400/20 bg-amber-400/5 px-1.5 py-1 text-amber-400">Wear estimate</span>
                                                                )}
                                                                {drop.wear_model_status === 'not_required' && (
                                                                    <span className="rounded-md border sv-border px-1.5 py-1 sv-muted">No wear roll</span>
                                                                )}
                                                            </div>
                                                            {drop.wear_probabilities && (
                                                                <div className="flex h-1.5 overflow-hidden rounded-full bg-slate-500/15" title={Object.entries(drop.wear_probabilities).map(([wear, chance]) => `${wear}: ${percent(chance)}`).join(' · ')}>
                                                                    {Object.entries(drop.wear_probabilities).map(([wear, chance]) => (
                                                                        chance > 0 ? <span key={wear} style={{ width: `${chance}%`, backgroundColor: ({ 'Factory New': '#35b978', 'Minimal Wear': '#8dbd3f', 'Field-Tested': '#d6a52e', 'Well-Worn': '#d97736', 'Battle-Scarred': '#c34b4b', 'No wear': '#64748b' })[wear] }} /> : null
                                                                    ))}
                                                                </div>
                                                            )}
                                                            {Array.isArray(drop.outcomes) && drop.outcomes.length > 0 && (
                                                                <details className="mt-2">
                                                                    <summary className="cursor-pointer text-[10px] font-semibold sv-accent">
                                                                        Inspect exact wear prices ({drop.outcomes.length} outcomes)
                                                                    </summary>
                                                                    <div className="mt-2 space-y-1 border-t sv-border pt-2">
                                                                        {drop.outcomes.map((outcome) => (
                                                                            <div key={outcome.market_name} className="flex items-center justify-between gap-2 text-[9px]">
                                                                                <span className="min-w-0 truncate sv-muted">
                                                                                    {outcome.stattrak ? 'StatTrak · ' : ''}{outcome.wear} · {percent(outcome.probability)}
                                                                                </span>
                                                                                <span className="shrink-0 font-semibold sv-text">
                                                                                    {outcome.price !== null ? money(outcome.price) : 'No quote'}
                                                                                    {outcome.estimated_net_price !== null ? ` · net ${money(outcome.estimated_net_price)}` : ''}
                                                                                    {outcome.price !== null && !outcome.price_fresh ? ' · stale' : ''}
                                                                                </span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </details>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                        {visibleDrops.length === 0 && (
                                            <div className="col-span-full rounded-xl border sv-border sv-panel-soft p-8 text-center">
                                                <Search size={20} className="mx-auto sv-muted" />
                                                <p className="mt-2 text-xs font-semibold sv-text">No matching drops</p>
                                                <p className="mt-1 text-[10px] sv-muted">Try another item name or rarity.</p>
                                            </div>
                                        )}
                                    </div>
                                    </>
                                ) : (
                                    <p className="p-8 text-center text-xs sv-muted">No contents were supplied for this container.</p>
                                )}
                            </section>
                        </main>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

function RarityChart({ rarities, mode = 'odds' }) {
    const hasValueData = rarities.some((rarity) => rarity.value_share !== null && rarity.value_share !== undefined);

    if (mode === 'value' && !hasValueData) {
        return (
            <div className="flex min-h-[300px] flex-col items-center justify-center sv-panel-soft p-8 text-center">
                <LockKeyhole size={28} className="text-slate-400" />
                <h3 className="mt-4 text-lg font-semibold sv-text">Listing value is not ready</h3>
                <p className="mt-2 max-w-md text-xs leading-6 text-slate-400">
                    The listing-value view requires a fresh exact Skinport listing for every possible outcome and a suitable probability model.
                </p>
            </div>
        );
    }

    const total = rarities.reduce((sum, rarity) => {
        const value = Number(mode === 'value' ? rarity.value_share : rarity.probability);
        return sum + (Number.isFinite(value) && value > 0 ? value : 0);
    }, 0);

    return (
        <div className="space-y-4 sv-panel-soft p-4 sm:p-5">
            <div
                className="flex h-[76px] w-full overflow-hidden rounded-xl border sv-border"
                role="img"
                aria-label={rarities.map((rarity) => `${rarity.name}: ${percent(mode === 'value' ? rarity.value_share : rarity.probability)}`).join(', ')}
            >
                {rarities.map((rarity) => {
                    const share = Number(mode === 'value' ? rarity.value_share : rarity.probability);
                    const width = total > 0 && Number.isFinite(share) ? (share / total) * 100 : 0;
                    return (
                        <div
                            key={rarity.name}
                            title={`${rarity.name}: ${percent(share)}`}
                            style={{
                                width: `${width}%`,
                                backgroundColor: rarityColors[rarity.name] || '#64748b',
                            }}
                        >
                            {width >= 12 && (
                                <span className="flex h-full flex-col items-center justify-center gap-0.5 overflow-hidden px-1 text-center text-[9px] font-bold leading-tight text-white drop-shadow">
                                    <span className="truncate max-w-full">{rarity.name}</span>
                                    <span className="tabular-nums">{percent(share)}</span>
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
            <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                {rarities.map((rarity) => {
                    const share = mode === 'value' ? rarity.value_share : rarity.probability;
                    const color = rarityColors[rarity.name] || '#64748b';
                    return (
                        <div key={rarity.name} className="flex min-w-0 items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2">
                                <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} />
                                <span className="truncate text-xs font-medium sv-text">{rarity.name}</span>
                            </div>
                            <strong className="shrink-0 text-xs tabular-nums sv-text">{percent(share)}</strong>
                        </div>
                    );
                })}
            </div>
            {mode === 'odds' && (
                <p className="text-[10px] leading-5 sv-muted">
                    Segment widths reflect each rarity's probability. Larger tiers are labelled inside the bar; smaller tiers are identified in the matching legend below.
                </p>
            )}
        </div>
    );
}

function CompareMetric({ label, value }) {
    return (
        <div className="min-w-0 rounded-lg sv-surface p-2" title={String(value)}>
            <p className="text-[9px] sv-muted">{label}</p>
            <p className="mt-1 break-words text-[11px] font-semibold leading-4 sv-text">{value}</p>
        </div>
    );
}

function Metric({ label, value, tone = 'default' }) {
    const descriptions = {
        'Expected listing value': 'Probability-weighted value of all possible drops using current lowest asking prices, before seller fees.',
        'Listing value vs cost': 'Expected listing value minus the total cost to open once.',
        'Listing-value ROI': 'Expected listing value divided by opening cost, minus 1. This is before seller fees.',
        'Chance lowest ask > cost': 'Probability that the drop’s current lowest asking price is higher than the opening cost.',
        'Estimated net proceeds': 'Probability-weighted proceeds after the estimated Skinport public seller fee.',
        'Net P/L vs cost': 'Estimated net proceeds minus the opening cost.',
        'Net ROI': 'Estimated net proceeds divided by opening cost, minus 1.',
        'Chance net > cost': 'Probability that the fee-adjusted estimated proceeds exceed the opening cost.',
    };
    const valueTone = tone === 'positive'
        ? 'text-emerald-500'
        : tone === 'negative'
            ? 'text-rose-500'
            : 'sv-text';

    return (
        <div
            className="min-w-0 rounded-xl border sv-border sv-panel-soft p-2.5 sm:p-3"
            title={descriptions[label] || label}
            aria-label={`${label}: ${value}. ${descriptions[label] || ''}`}
        >
            <p className="break-words text-[9px] leading-4 sv-muted sm:text-[10px]">{label}</p>
            <p className={`mt-1 break-words text-sm font-bold leading-tight tabular-nums sm:text-base ${valueTone}`}>{value}</p>
        </div>
    );
}

function DataStatus({ label, value }) {
    const ready = value === 'complete' || value === 'partial';

    return (
        <div className="rounded-xl border sv-border sv-panel-soft p-3">
            <p className="text-xs font-medium sv-text">{label}</p>
            <p className={`mt-2 text-[10px] font-semibold ${ready ? 'text-emerald-400' : 'text-amber-400'}`}>
                {value === 'complete' ? 'Connected' : value === 'partial' ? 'Partial coverage' : value === 'contents_only' ? 'Contents imported · odds pending' : value === 'tier_odds' ? 'Contents + tier probability models' : 'Not connected'}
            </p>
        </div>
    );
}

function InfoLine({ label, value }) {
    return (
        <div className="flex items-center justify-between gap-3 text-xs">
            <span className="sv-muted">{label}</span>
            <span className="max-w-[60%] truncate text-right font-medium sv-text">{value}</span>
        </div>
    );
}
