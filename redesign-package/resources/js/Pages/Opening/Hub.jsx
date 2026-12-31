import { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
    Search, Sparkles, Boxes, Package, Sticker, Trophy, ArrowUpRight,
    SlidersHorizontal, ShieldCheck, Clock3, Layers3, RotateCcw, BadgeCheck,
} from 'lucide-react';

const filters = [
    { id: 'all', label: 'All containers', icon: Layers3 },
    { id: 'armory', label: 'Armory', icon: Boxes },
    { id: 'cases', label: 'Cases', icon: Package },
    { id: 'capsules', label: 'Sticker capsules', icon: Sticker },
    { id: 'souvenir', label: 'Souvenir', icon: Trophy },
];

const labels = {
    armory: 'Armory',
    cases: 'Weapon case',
    capsules: 'Sticker capsule',
    souvenir: 'Souvenir package',
};

const money = (value) => value == null || !Number.isFinite(Number(value))
    ? 'Price unavailable'
    : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value));

const isVerified = (item) => item.roi_status === 'complete'
    && item.net_roi_percent != null
    && Number.isFinite(Number(item.net_roi_percent));

const freshness = (item) => {
    if (item.type === 'armory') return { label: 'Fixed Star cost', tone: 'muted' };
    if (item.container_price == null) return { label: 'No container quote', tone: 'muted' };
    if (item.container_price_fresh) return { label: 'Fresh quote', tone: 'good' };
    return { label: 'Quote needs refresh', tone: 'warn' };
};

function OpportunityCard({ item, index, featured = false }) {
    const status = freshness(item);
    const model = item.probability_status === 'published'
        ? 'Published odds'
        : item.probability_status === 'estimated'
            ? 'Estimated odds'
            : 'Odds unavailable';

    return (
        <Link
            href={`/cs2/opening?container=${encodeURIComponent(item.id)}`}
            className={`group relative isolate flex min-w-0 flex-col overflow-hidden rounded-2xl border text-left transition duration-300 hover:-translate-y-1 hover:border-[var(--sv-accent)]/55 hover:shadow-[0_20px_55px_rgba(0,0,0,.18)] focus:outline-none focus:ring-2 focus:ring-[var(--sv-accent)] ${featured ? 'min-h-[270px] p-5 sm:p-6' : 'min-h-[218px] p-4'}`}
            style={{
                background: 'linear-gradient(145deg, color-mix(in srgb, var(--sv-accent) 15%, var(--sv-surface)), var(--sv-surface) 62%)',
                borderColor: 'var(--sv-border)',
            }}
        >
            <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full opacity-20 blur-3xl transition group-hover:opacity-35" style={{ background: 'var(--sv-accent)' }} />
            <div className="relative flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold" style={{ color: 'var(--sv-accent)', borderColor: 'color-mix(in srgb, var(--sv-accent) 35%, transparent)', background: 'var(--sv-accent-soft)' }}>
                    {labels[item.type] || 'Container'}
                </span>
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {item.is_discontinued && <span className="rounded-full border border-rose-400/30 bg-rose-500/10 px-2 py-1 text-[9px] font-bold text-rose-400">Discontinued</span>}
                    <span className="text-[10px] font-semibold tabular-nums sv-muted">#{String(index + 1).padStart(2, '0')}</span>
                </div>
            </div>

            <div className="relative mt-4 flex min-w-0 flex-1 items-center gap-4">
                <div className={`flex shrink-0 items-center justify-center rounded-2xl ${featured ? 'h-24 w-24 sm:h-28 sm:w-28' : 'h-20 w-20'}`} style={{ background: 'color-mix(in srgb, var(--sv-surface-secondary) 82%, transparent)' }}>
                    {item.image_url
                        ? <img src={item.image_url} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-110" />
                        : <Package className="sv-muted" size={30} />}
                </div>
                <div className="min-w-0">
                    <h2 className={`line-clamp-3 font-semibold leading-snug sv-text ${featured ? 'text-lg sm:text-xl' : 'text-sm'}`}>{item.name}</h2>
                    <p className="mt-1 text-[10px] sv-muted">{item.drop_count || 0} possible drop entries</p>
                    <div className="mt-3 flex flex-wrap items-baseline gap-2">
                        <span className={`font-bold tracking-tight tabular-nums sv-text ${featured ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>{money(item.opening_cost)}</span>
                        <span className="text-[10px] sv-muted">per opening</span>
                    </div>
                    <div className="mt-1">
                        {isVerified(item)
                            ? <span title={`Expected net value: ${money(item.expected_net_value)} per opening · Skinport public seller fee applied`} className={`text-[10px] font-bold tabular-nums ${Number(item.net_roi_percent) >= 0 ? 'text-emerald-500' : 'text-rose-400'}`}>Verified net ROI {Number(item.net_roi_percent) > 0 ? '+' : ''}{Number(item.net_roi_percent).toFixed(2)}% · EV {money(item.expected_net_value)}</span>
                            : (
                                <div className="min-w-0">
                                    <span className="text-[10px] font-semibold sv-muted">ROI not verified</span>
                                    <p className="mt-1 line-clamp-2 text-[10px] leading-4 sv-muted">
                                        {item.roi_reason || 'Complete fresh market prices and supported odds are required.'}
                                    </p>
                                </div>
                            )}
                    </div>
                </div>
            </div>

            <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: 'var(--sv-border)' }}>
                <span className="inline-flex items-center gap-1.5 text-[10px] sv-muted">
                    <ShieldCheck size={12} /> {model}
                </span>
                <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${status.tone === 'good' ? 'text-emerald-500' : status.tone === 'warn' ? 'text-amber-500' : 'sv-muted'}`}>
                    <Clock3 size={12} /> {status.label}
                </span>
                <span className="inline-flex w-full items-center justify-between rounded-lg px-3 py-2 text-[11px] font-bold transition group-hover:brightness-110" style={{ color: 'var(--sv-accent)', background: 'var(--sv-accent-soft)', border: '1px solid color-mix(in srgb, var(--sv-accent) 32%, transparent)' }}>
                    Analyse container <ArrowUpRight size={14} />
                </span>
            </div>
        </Link>
    );
}

export default function Hub({ openingOpportunities = [], openingMeta = {}, dataStatus = {} }) {
    const [category, setCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('roi_high');
    const [roiFilter, setRoiFilter] = useState('all');

    const verifiedItems = useMemo(
        () => openingOpportunities.filter(isVerified),
        [openingOpportunities]
    );
    const verifiedRoiCount = verifiedItems.length;
    const bestOpportunity = useMemo(
        () => [...verifiedItems].sort((a, b) => Number(b.net_roi_percent) - Number(a.net_roi_percent))[0] || null,
        [verifiedItems]
    );

    const counts = useMemo(() => openingOpportunities.reduce((result, item) => {
        result[item.type] = (result[item.type] || 0) + 1;
        return result;
    }, {}), [openingOpportunities]);

    const visible = useMemo(() => {
        const query = search.trim().toLowerCase();
        const list = openingOpportunities.filter((item) =>
            (category === 'all' || item.type === category)
            && (!query || String(item.name || '').toLowerCase().includes(query))
            && (roiFilter === 'all' || (roiFilter === 'verified' ? isVerified(item) : !isVerified(item)))
        );
        return list.sort((a, b) => {
            if (sort === 'name') return String(a.name).localeCompare(String(b.name));
            if (sort === 'drops') return (Number(b.drop_count) || 0) - (Number(a.drop_count) || 0);
            if (sort === 'roi_high') {
                const ar = a.net_roi_percent;
                const br = b.net_roi_percent;
                const av = ar == null || !Number.isFinite(Number(ar)) ? null : Number(ar);
                const bv = br == null || !Number.isFinite(Number(br)) ? null : Number(br);
                if (av == null && bv != null) return 1;
                if (bv == null && av != null) return -1;
                if (av != null && bv != null && av !== bv) return bv - av;
                return String(a.name).localeCompare(String(b.name));
            }
            const ac = a.opening_cost == null ? null : Number(a.opening_cost);
            const bc = b.opening_cost == null ? null : Number(b.opening_cost);
            if (ac == null && bc != null) return 1;
            if (bc == null && ac != null) return -1;
            return sort === 'cost_high' ? (bc || 0) - (ac || 0) : (ac || 0) - (bc || 0);
        });
    }, [openingOpportunities, category, search, sort, roiFilter]);

    const featured = category === 'all' && !search.trim() && sort === 'cost_low'
        ? visible.filter((item) => item.opening_cost != null).slice(0, 3)
        : [];
    const featuredIds = new Set(featured.map((item) => String(item.id)));
    const remaining = visible.filter((item) => !featuredIds.has(String(item.id)));

    return (
        <AppLayout title="Opening">
            <Head title="CS2 Opening Opportunities | SkinBuddy" />
            <div className="mx-auto max-w-[1780px] space-y-6 pb-12">
                <section className="relative overflow-hidden rounded-3xl border p-6 sm:p-8 lg:p-10" style={{ borderColor: 'var(--sv-border)', background: 'radial-gradient(ellipse at 85% 0%, color-mix(in srgb, var(--sv-accent) 22%, transparent), transparent 48%), linear-gradient(130deg, var(--sv-surface-secondary), var(--sv-surface))' }}>
                    <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full blur-3xl opacity-20" style={{ background: 'var(--sv-accent)' }} />
                    <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
                        <div>
                            <div className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] sv-accent">
                                <Sparkles size={14} /> CS2 · Opening intelligence
                            </div>
                            <h1 className="max-w-3xl text-3xl font-semibold tracking-tight sv-text sm:text-4xl lg:text-5xl">Find your next opening.</h1>
                            <p className="mt-3 max-w-2xl text-sm leading-6 sv-muted">Explore cases, Armory collections, sticker capsules and souvenir packages. Compare known opening costs and probability data, then open a container to inspect its full economics.</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:min-w-[420px]">
                            <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--sv-border)', background: 'var(--sv-surface)' }}>
                                <div className="text-[10px] font-semibold uppercase tracking-wider sv-muted">Catalogue</div>
                                <div className="mt-1 text-3xl font-bold tabular-nums sv-text">{openingOpportunities.length.toLocaleString()}</div>
                                <div className="text-[10px] sv-muted">containers tracked</div>
                            </div>
                            <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--sv-border)', background: 'var(--sv-surface)' }}>
                                <div className="text-[10px] font-semibold uppercase tracking-wider sv-muted">Verified net ROI</div>
                                <div className="mt-1 text-3xl font-bold tabular-nums sv-text">{verifiedRoiCount.toLocaleString()}</div>
                                <div className="text-[10px] sv-muted">of {openingOpportunities.length.toLocaleString()} containers</div>
                            </div>
                            <div className="col-span-2 rounded-2xl border p-4" style={{ borderColor: 'var(--sv-border)', background: 'var(--sv-surface)' }}>
                                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider sv-muted"><BadgeCheck size={12} /> Highest verified net ROI</div>
                                {bestOpportunity ? (
                                    <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                                        <span className="min-w-0 truncate text-sm font-semibold sv-text">{bestOpportunity.name}</span>
                                        <span className={`text-xl font-bold tabular-nums ${Number(bestOpportunity.net_roi_percent) >= 0 ? 'text-emerald-500' : 'text-rose-400'}`}>{Number(bestOpportunity.net_roi_percent) > 0 ? '+' : ''}{Number(bestOpportunity.net_roi_percent).toFixed(2)}%</span>
                                    </div>
                                ) : <p className="mt-2 text-xs sv-muted">No containers currently meet the full verification requirements.</p>}
                            </div>
                        </div>
                    </div>
                </section>

                <section className="space-y-4">
                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                        <div className="flex flex-wrap gap-2">
                            {filters.map((filter) => {
                                const Icon = filter.icon;
                                const active = category === filter.id;
                                const count = filter.id === 'all' ? openingOpportunities.length : (counts[filter.id] || 0);
                                return (
                                    <button key={filter.id} type="button" onClick={() => setCategory(filter.id)} aria-pressed={active} className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition" style={active ? { color: 'var(--sv-accent)', background: 'var(--sv-accent-soft)', borderColor: 'var(--sv-accent)' } : { color: 'var(--sv-muted)', background: 'var(--sv-surface)', borderColor: 'var(--sv-border)' }}>
                                        <Icon size={14} /> {filter.label}
                                        <span className="rounded-md px-1.5 py-0.5 text-[10px]" style={{ background: active ? 'rgba(255,255,255,.16)' : 'var(--sv-surface-secondary)' }}>{count}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row xl:w-[600px]">
                            <div className="relative min-w-0 flex-1">
                                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 sv-muted" />
                                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the opening catalogue..." aria-label="Search containers" className="w-full rounded-xl border py-3 pl-9 pr-3 text-xs sv-text outline-none" style={{ background: 'var(--sv-surface)', borderColor: 'var(--sv-border)' }} />
                            </div>
                            <label className="flex items-center gap-2 rounded-xl border px-3 text-xs sv-muted" style={{ background: 'var(--sv-surface)', borderColor: 'var(--sv-border)' }}>
                                <BadgeCheck size={14} />
                                <select value={roiFilter} onChange={(event) => setRoiFilter(event.target.value)} aria-label="Filter by ROI verification" className="min-w-0 bg-transparent py-3 text-xs sv-text outline-none">
                                    <option value="all">All ROI statuses</option>
                                    <option value="verified">Verified ROI only</option>
                                    <option value="unverified">Unverified only</option>
                                </select>
                            </label>
                            <label className="flex items-center gap-2 rounded-xl border px-3 text-xs sv-muted" style={{ background: 'var(--sv-surface)', borderColor: 'var(--sv-border)' }}>
                                <SlidersHorizontal size={14} />
                                <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort opportunities" className="min-w-0 bg-transparent py-3 text-xs sv-text outline-none">
                                    <option value="roi_high">Highest verified net ROI</option>
                                    <option value="cost_low">Lowest opening cost</option>
                                    <option value="cost_high">Highest opening cost</option>
                                    <option value="drops">Most possible drops</option>
                                    <option value="name">Name A–Z</option>
                                </select>
                            </label>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold sv-text">{category === 'all' ? 'Opening catalogue' : filters.find((item) => item.id === category)?.label}</h2>
                            <p className="mt-1 text-xs sv-muted">{visible.length.toLocaleString()} results · opening costs include known keys and Armory Stars where applicable</p>
                            {sort === 'roi_high' && <p className="mt-1 text-[10px] sv-muted">{visible.filter(isVerified).length} verified · {visible.length - visible.filter(isVerified).length} unranked in this view.</p>}
                        </div>
                        <div className="flex items-center gap-2">
                            {(search || category !== 'all' || roiFilter !== 'all' || sort !== 'roi_high') && (
                                <button type="button" onClick={() => { setSearch(''); setCategory('all'); setRoiFilter('all'); setSort('roi_high'); }} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[10px] font-semibold sv-muted transition hover:sv-text" style={{ borderColor: 'var(--sv-border)', background: 'var(--sv-surface)' }}>
                                    <RotateCcw size={12} /> Reset filters
                                </button>
                            )}
                            <span className="hidden rounded-full border px-3 py-1.5 text-[10px] sv-muted sm:inline-flex" style={{ borderColor: 'var(--sv-border)' }}>Skinport quotes · 24h freshness</span>
                        </div>
                    </div>

                    {featured.length > 0 && (
                        <div className="grid gap-3 lg:grid-cols-3">
                            {featured.map((item, index) => <OpportunityCard key={item.id} item={item} index={index} featured />)}
                        </div>
                    )}

                    {remaining.length > 0 ? (
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                            {remaining.map((item, index) => <OpportunityCard key={item.id} item={item} index={index + featured.length} />)}
                        </div>
                    ) : featured.length === 0 ? (
                        <div className="rounded-2xl border p-12 text-center sv-panel">
                            <Package size={28} className="mx-auto sv-muted" />
                            <h3 className="mt-3 text-sm font-semibold sv-text">No containers found</h3>
                            <p className="mt-1 text-xs sv-muted">Try another search or category.</p>
                        </div>
                    ) : null}
                </section>

                <footer className="rounded-2xl border p-4 text-xs leading-5 sv-muted" style={{ borderColor: 'var(--sv-border)', background: 'var(--sv-surface-secondary)' }}>
                    <div className="flex items-start gap-2"><ShieldCheck size={15} className="mt-0.5 shrink-0 sv-accent" /><p>Highest verified net ROI uses probability-weighted Skinport lowest asking prices after the configured public seller fee. A complete result requires supported odds, all possible outcomes to have exact quotes refreshed within 24 hours, a valid opening cost and full probability coverage. Containers missing any requirement stay unranked. Lowest asks are not guaranteed sale prices; liquidity, undercutting, market movement and time-to-sale are not modelled. Case and souvenir wear probabilities, and Armory/capsule rarity probabilities, include community estimates rather than official Valve odds.</p></div>
                </footer>
            </div>
        </AppLayout>
    );
}
