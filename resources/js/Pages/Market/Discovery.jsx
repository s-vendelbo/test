import React, { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { Activity, ArrowDownUp, ArrowUpRight, Compass, Layers3, Radar, RefreshCw, Search, ShieldAlert, TrendingDown, TrendingUp, ShieldCheck } from 'lucide-react';

const money = (value, currency) => value == null ? '—' : new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'DKK', maximumFractionDigits: 2 }).format(Number(value));
const pct = value => value == null ? '—' : (Number(value) > 0 ? '+' : '') + Number(value).toFixed(2) + '%';

function Stat({ label, value, detail, icon: Icon }) {
    return <div className="sv-surface rounded-2xl p-4"><div className="flex items-center justify-between"><span className="text-[10px] font-semibold uppercase tracking-wider sv-muted">{label}</span><Icon size={16} className="sv-accent" /></div><p className="mt-3 text-2xl font-semibold tabular-nums sv-text">{value}</p><p className="mt-1 text-[10px] sv-muted">{detail}</p></div>;
}

export default function Discovery({ game = 'cs2', signals = [], counts = {}, sources = [], generatedAt, externalEvents = [], eventStudies = [] }) {
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState('score');
    const rows = useMemo(() => {
        let result = signals.filter(item => {
            const matchesQuery = !query || item.name.toLowerCase().includes(query.toLowerCase());
            const matchesFilter = filter === 'all' || item.tags.some(tag => tag.type === filter);
            return matchesQuery && matchesFilter;
        });
        return result.sort((a, b) => sort === 'price' ? a.price - b.price : sort === 'momentum' ? (b.momentum_7d_percent ?? -Infinity) - (a.momentum_7d_percent ?? -Infinity) : sort === 'quality' ? ({ strong: 0, limited: 1, weak: 2 }[a.data_quality] - { strong: 0, limited: 1, weak: 2 }[b.data_quality]) : b.discovery_score - a.discovery_score);
    }, [signals, filter, query, sort]);

    return <AppLayout title="Market Discovery">
        <Head title={`Market Discovery · ${game.toUpperCase()} · SkinBuddy`} />
        <div className="mx-auto max-w-[1600px] space-y-6 pb-10">
            <header className="flex flex-col justify-between gap-4 border-b sv-border pb-6 xl:flex-row xl:items-end">
                <div><p className="text-[10px] font-semibold uppercase tracking-[0.22em] sv-accent">{game.toUpperCase()} / SIGNAL SCANNER</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sv-text sm:text-4xl">Market Discovery</h1><p className="mt-2 max-w-2xl text-sm leading-6 sv-muted">Find unusual movements, supply shifts and cross-market price differences in the marketplace data SkinBuddy already collects.</p></div>
                <div className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-muted"><span className="font-semibold sv-text">{sources.length} sources detected</span><span className="mx-2">·</span>Updated {generatedAt ? new Date(generatedAt).toLocaleString() : '—'}</div>
            </header>

            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
                <Stat label="Research signals" value={counts.signals || 0} detail="Items with notable data patterns" icon={Radar} />
                <Stat label="Cross-market matches" value={counts.cross_market || 0} detail="Same item quoted by 2+ sources" icon={Layers3} />
                <Stat label="Momentum shifts" value={counts.momentum || 0} detail="7-day average vs prior 7 days" icon={Activity} />
                <Stat label="Supply changes" value={counts.supply || 0} detail="Current listings vs 30-day snapshots" icon={ArrowDownUp} />
                <Stat label="Price divergence" value={counts.divergence || 0} detail="Same-currency quote dispersion" icon={Compass} />
                <Stat label="Quote anomalies" value={counts.price_anomalies || 0} detail="Current quote differs 35%+ from 30d median" icon={ShieldAlert} />
                <Stat label="Strong data coverage" value={counts.strong_quality || 0} detail="20+ history days · quote updated within 6h" icon={ShieldCheck} />
            </section>

            {game === 'cs2' && <section className="sv-surface rounded-2xl p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] sv-accent">External intelligence · Official source</p><h2 className="mt-1 text-lg font-semibold sv-text">CS2 announcements & events</h2><p className="mt-1 text-xs sv-muted">Relevant posts from the official Steam News feed, collected and timestamped by SkinBuddy.</p></div>
                    <div className="text-[10px] sv-muted">{externalEvents.length} relevant posts stored</div>
                </div>
                <div className="mt-4 grid gap-2 lg:grid-cols-2">
                    {externalEvents.length ? externalEvents.map(event => <article key={event.id} className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-3">
                        <div className="flex flex-wrap items-center gap-2 text-[9px] uppercase tracking-wider sv-muted"><span className="rounded-md border sv-border px-2 py-1">Steam News</span><span>{event.category.replace('_', ' ')}</span><span>Relevance {event.relevance_score}/100</span><span>{event.published_at ? new Date(event.published_at).toLocaleDateString() : 'Date unavailable'}</span></div>
                        <h3 className="mt-2 text-sm font-semibold sv-text">{event.title}</h3>
                        {event.summary && <p className="mt-1 line-clamp-3 text-xs leading-5 sv-muted">{event.summary}</p>}
                        <div className="mt-2 flex flex-wrap gap-1">{(event.matched_terms || []).slice(0, 5).map(term => <span key={term} className="rounded bg-[var(--sv-surface)] px-2 py-1 text-[9px] sv-muted">{term}</span>)}</div>
                        {event.url && <a href={event.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold sv-accent">Read original announcement <ArrowUpRight size={12} /></a>}
                    </article>) : <div className="rounded-xl border border-dashed sv-border p-7 text-center lg:col-span-2"><p className="text-sm font-semibold sv-text">No relevant Steam announcements stored yet</p><p className="mt-1 text-xs sv-muted">Run the Steam news sync command once, or wait for the scheduled collector.</p></div>}
                </div>
                <p className="mt-3 text-[10px] leading-5 sv-muted">Relevance is assigned by transparent keyword matching, not AI fact-checking. These posts are potential context, not proof of an item-price catalyst.</p>
            </section>}

            {game === 'cs2' && <section className="sv-surface rounded-2xl p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] sv-accent">Historical event study</p>
                        <h2 className="mt-1 text-lg font-semibold sv-text">What happened after the announcement?</h2>
                        <p className="mt-1 max-w-3xl text-xs leading-5 sv-muted">Compares median daily Skinport listing prices for the same items before and after each Steam announcement. The 3-day reaction uses days 1–3; the 7-day follow-through uses days 4–7.</p>
                    </div>
                    <span className="text-[10px] sv-muted">{eventStudies.length} events analysed · up to 300 liquid listings</span>
                </div>
                <div className="mt-4 space-y-2">
                    {eventStudies.length ? eventStudies.map(study => <article key={study.event_id} className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-3 sm:p-4">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 text-[9px] uppercase tracking-wider sv-muted">
                                    <span className="rounded-md border sv-border px-2 py-1">{String(study.category || 'event').replaceAll('_', ' ')}</span>
                                    <span>{study.published_at ? new Date(study.published_at).toLocaleDateString() : 'Date unavailable'}</span>
                                    <span>{study.reaction_sample} matched items</span>
                                </div>
                                <h3 className="mt-2 text-sm font-semibold sv-text">{study.title}</h3>
                                {study.url && <a href={study.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold sv-accent">Original announcement <ArrowUpRight size={11} /></a>}
                            </div>
                            <div className="grid grid-cols-2 gap-3 lg:w-[42%]">
                                <div>
                                    <p className="text-[9px] sv-muted">Median 3-day price change</p>
                                    <p className={'mt-1 text-lg font-semibold tabular-nums ' + (study.median_3d_change_percent > 0 ? 'text-emerald-500' : study.median_3d_change_percent < 0 ? 'text-rose-500' : 'sv-text')}>{pct(study.median_3d_change_percent)}</p>
                                    <p className="text-[9px] sv-muted">{study.positive_3d_share_percent == null ? 'Insufficient matched items' : study.positive_3d_share_percent + '% of matched items rose'}</p>
                                </div>
                                <div>
                                    <p className="text-[9px] sv-muted">Days 4–7 follow-through</p>
                                    <p className={'mt-1 text-lg font-semibold tabular-nums ' + (study.median_7d_change_percent > 0 ? 'text-emerald-500' : study.median_7d_change_percent < 0 ? 'text-rose-500' : 'sv-text')}>{pct(study.median_7d_change_percent)}</p>
                                    <p className="text-[9px] sv-muted">{study.follow_sample} matched items</p>
                                </div>
                            </div>
                        </div>
                    </article>) : <div className="rounded-xl border border-dashed sv-border p-6 text-center"><p className="text-sm font-semibold sv-text">Not enough event history yet</p><p className="mt-1 text-xs sv-muted">As SkinBuddy collects more daily price snapshots after announcements, this panel will begin reporting matched-item reactions.</p></div>}
                </div>
                <p className="mt-3 text-[10px] leading-5 sv-muted">Minimum five matched items are required before a median reaction is shown. These are observational listing-price changes, not completed-sale returns or proof that an announcement caused the movement. Newer events naturally have incomplete follow-through windows.</p>
            </section>}

            <section className="sv-surface rounded-2xl p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
                    <div><h2 className="text-sm font-semibold sv-text">Discovered patterns</h2><p className="mt-1 text-xs sv-muted">Ranked by signal strength. This is a research queue, not a buy/sell recommendation.</p></div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 sv-muted" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search items..." className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] py-2 pl-9 pr-3 text-xs sv-text sm:w-56" /></div>
                        <select value={filter} onChange={event => setFilter(event.target.value)} className="rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-text"><option value="all">All patterns</option><option value="momentum">Momentum</option><option value="supply">Supply changes</option><option value="divergence">Price divergence</option><option value="drawdown">Drawdown</option><option value="price_anomaly">Quote anomalies</option></select>
                        <select value={sort} onChange={event => setSort(event.target.value)} className="rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-text"><option value="score">Signal strength</option><option value="quality">Best data quality</option><option value="momentum">7-day momentum</option><option value="price">Lowest price</option></select>
                    </div>
                </div>

                <div className="mt-4 space-y-2">
                    {rows.length ? rows.map(item => <article key={item.id} className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-3 sm:p-4">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                                <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg bg-[var(--sv-surface)] p-2">{item.image_url ? <img src={item.image_url} alt="" loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" /> : <Compass size={18} className="sv-muted" />}</div>
                                <div className="min-w-0"><h3 className="line-clamp-2 text-xs font-semibold sv-text">{item.name}</h3><p className="mt-1 text-[10px] sv-muted">{item.source || 'Unknown source'} · {item.history_days} history days · {item.history_observations} snapshots</p><div className="mt-1 flex flex-wrap items-center gap-2 text-[9px] sv-muted"><span className={'rounded-md px-2 py-1 ' + (item.data_quality === 'strong' ? 'bg-emerald-500/10 text-emerald-500' : item.data_quality === 'limited' ? 'bg-amber-500/10 text-amber-500' : 'bg-rose-500/10 text-rose-500')}>{item.data_quality} data quality</span><span>Quote age {item.quote_age_hours == null ? '—' : item.quote_age_hours + 'h'}</span>{item.baseline_deviation_percent != null && <span>30d median deviation {pct(item.baseline_deviation_percent)}</span>}</div><div className="mt-2 flex flex-wrap gap-1">{item.tags.map(tag => <span key={tag.type} className="rounded-md border sv-border px-2 py-1 text-[9px] sv-muted">{tag.label} {tag.value == null ? '' : pct(tag.value)}</span>)}</div></div>
                            </div>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[48%]">
                                <div><p className="text-[9px] sv-muted">Current quote</p><p className="mt-1 text-sm font-semibold sv-text">{money(item.price, item.currency)}</p></div>
                                <div><p className="text-[9px] sv-muted">7d momentum</p><p className={'mt-1 text-sm font-semibold ' + (item.momentum_7d_percent > 0 ? 'sv-positive' : item.momentum_7d_percent < 0 ? 'sv-negative' : 'sv-text')}>{pct(item.momentum_7d_percent)}</p></div>
                                <div><p className="text-[9px] sv-muted">Supply vs avg.</p><p className="mt-1 text-sm font-semibold sv-text">{pct(item.supply_change_percent)}</p></div>
                                <div><p className="text-[9px] sv-muted">90d drawdown</p><p className="mt-1 text-sm font-semibold sv-text">{pct(item.drawdown_percent == null ? null : -item.drawdown_percent)}</p></div>
                            </div>
                        </div>
                        {item.cross_market && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t sv-border pt-3 text-[10px] sv-muted"><span>Marketplace quotes: {item.cross_market.source_names.join(' · ')}</span><span>Same-currency spread: <strong className="sv-text">{pct(item.cross_market.spread_percent)}</strong> · {money(item.cross_market.low, item.currency)}–{money(item.cross_market.high, item.currency)}</span></div>}
                        <div className="mt-3 flex justify-end border-t sv-border pt-3"><Link href={`/${game}/market/${item.id}`} className="inline-flex items-center gap-1 text-[10px] font-semibold sv-accent">Open item research <ArrowUpRight size={12} /></Link></div>
                    </article>) : <div className="rounded-xl border border-dashed sv-border p-10 text-center"><Radar size={24} className="mx-auto sv-muted" /><p className="mt-3 text-sm font-semibold sv-text">No matching patterns found</p><p className="mt-1 text-xs sv-muted">Try another filter or wait for more fresh price observations.</p></div>}
                </div>
                <p className="mt-4 text-[10px] leading-5 sv-muted">Signals use stored listing snapshots, not verified completed sales. Marketplace spreads are only compared where item name and currency match; they do not include fees, liquidity, withdrawal restrictions or execution costs. A price gap is not guaranteed arbitrage. Discovery scores rank the strength of observed changes and are not forecasts or probabilities.</p>
            </section>
        </div>
    </AppLayout>;
}
