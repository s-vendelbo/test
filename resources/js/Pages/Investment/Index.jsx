import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { BrainCircuit, CalendarClock, ChevronDown, CircleHelp, Clock3, Gauge, History, ShieldAlert, Sparkles, Target } from 'lucide-react';

const money = (value, currency = 'DKK') => value == null ? '—' : new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'DKK', maximumFractionDigits: 2 }).format(Number(value));
const percent = value => value == null ? '—' : (Number(value) > 0 ? '+' : '') + Number(value).toFixed(2) + '%';

function Metric({ label, value, detail, icon: Icon }) {
    return <div className="sv-surface min-w-0 rounded-2xl p-4"><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-semibold uppercase tracking-wider sv-muted">{label}</span><Icon size={16} className="sv-accent" /></div><p className="mt-3 truncate text-2xl font-semibold tabular-nums sv-text">{value}</p><p className="mt-1 text-[11px] leading-5 sv-muted">{detail}</p></div>;
}

function Horizon({ days, roi, price, currency, tracking }) {
    const evaluated = tracking?.status === 'evaluated';
    return <div className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-3">
        <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-semibold uppercase tracking-wider sv-muted">{days} day</span><span className="text-[9px] sv-muted">{evaluated ? 'Evaluated' : tracking?.status === 'unavailable' ? 'No quote' : 'Forecast'}</span></div>
        <p className={'mt-2 text-lg font-semibold tabular-nums ' + (roi == null ? 'sv-muted' : Number(roi) >= 0 ? 'sv-positive' : 'sv-negative')}>{percent(roi)}</p>
        <p className="mt-1 text-[10px] sv-muted">Target {money(price, currency)}</p>
        {evaluated && <div className="mt-2 border-t sv-border pt-2 text-[10px]">
            <p className="sv-muted">Actual {money(tracking.actual_price, currency)} · Net {percent(tracking.actual_net_roi_percent)}</p>
            <p className={'mt-1 font-semibold ' + (Number(tracking.actual_price_change) >= 0 ? 'sv-positive' : 'sv-negative')}>{money(tracking.actual_price_change, currency)} ({percent(tracking.actual_price_change_percent)}) from entry</p>
            <p className={'mt-1 font-semibold ' + (tracking.target_hit ? 'sv-positive' : 'sv-negative')}>{tracking.target_hit ? 'Target hit' : 'Target missed'} · {money(tracking.target_gap_amount, currency)} vs forecast</p>
        </div>}
    </div>;
}

function evaluationVerdict(row) {
    const count = Number(row?.evaluated || 0);
    if (count < 30) return { label: 'Not enough evidence yet', detail: 'At least 30 completed outcomes are required for a preliminary assessment.', tone: 'sv-muted' };
    const baseline = Number(row?.model_beats_baseline_percent);
    const net = Number(row?.average_actual_net_roi);
    const direction = Number(row?.directional_accuracy_percent);
    if (Number.isFinite(baseline) && Number.isFinite(net) && baseline >= 55 && net > 0 && direction >= 50) {
        return { label: 'Promising historical evidence', detail: 'The model has beaten a no-change baseline in a majority of cases and average realised net return is positive.', tone: 'sv-positive' };
    }
    if ((Number.isFinite(baseline) && baseline < 45) || (Number.isFinite(net) && net < 0)) {
        return { label: 'Needs recalibration', detail: 'Recent matured outcomes are not consistently beating the simple baseline or are negative after fees.', tone: 'sv-negative' };
    }
    return { label: 'Mixed evidence', detail: 'Results are not strong or consistent enough to call the model reliable.', tone: 'text-amber-500' };
}

function OpportunityCard({ item, index }) {
    const [expanded, setExpanded] = useState(false);
    const forecast = item.forecast || {};
    const features = forecast.features || {};
    const tracking = item.tracking || {};
    const riskTone = Number(item.risk_score) >= 70 ? 'sv-negative' : Number(item.risk_score) >= 45 ? 'text-amber-500' : 'sv-positive';
    const evidence = [
        ['Available history high', money(features.available_history_high, item.currency)],
        ['Available history low', money(features.available_history_low, item.currency)],
        ['7-day momentum', percent(features.momentum_7d_percent)],
        ['30-day momentum', percent(features.momentum_30d_percent)],
        ['90-day momentum', percent(features.momentum_90d_percent)],
        ['Daily volatility', features.volatility_daily_percent == null ? '—' : features.volatility_daily_percent + '%'],
        ['RSI 14', features.rsi_14 == null ? '—' : Number(features.rsi_14).toFixed(1)],
        ['Listings vs 30d avg', percent(features.listing_supply_change_percent)],
    ];
    return <article className="sv-surface overflow-hidden rounded-2xl">
        <div className="p-4 sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--sv-surface-secondary)] text-xs font-semibold sv-muted">#{index + 1}</div>
                    <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl bg-[var(--sv-surface-secondary)] p-2">{item.image_url ? <img src={item.image_url} alt="" loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" /> : <BrainCircuit size={22} className="sv-muted" />}</div>
                    <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-sm font-semibold sv-text">{item.name}</h3>
                        <p className="mt-1 text-[10px] sv-muted">Entry snapshot · {money(item.entry_price, item.currency)} · Skinport</p>
                        <div className="mt-2 flex flex-wrap gap-2 text-[10px]">
                            <span className="rounded-md bg-[var(--sv-surface-secondary)] px-2 py-1 sv-muted">Risk {item.risk_score}/100</span>
                            <span className="rounded-md bg-[var(--sv-surface-secondary)] px-2 py-1 sv-muted">Data score {item.confidence_score}/100</span>
                            <span className="rounded-md bg-[var(--sv-surface-secondary)] px-2 py-1 sv-muted">Rank {Number(item.opportunity_score).toFixed(2)}</span>
                        </div>
                    </div>
                </div>
                <div className="grid flex-1 grid-cols-3 gap-2">
                    <Horizon days="7" roi={item.expected_net_roi_7d} price={item.expected_price_7d} currency={item.currency} tracking={tracking['7']} />
                    <Horizon days="30" roi={item.expected_net_roi_30d} price={item.expected_price_30d} currency={item.currency} tracking={tracking['30']} />
                    <Horizon days="90" roi={item.expected_net_roi_90d} price={item.expected_price_90d} currency={item.currency} tracking={tracking['90']} />
                </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t sv-border pt-3">
                <span className={'inline-flex items-center gap-1.5 text-[10px] font-medium ' + riskTone}><ShieldAlert size={13} />{Number(item.risk_score) >= 70 ? 'Elevated model risk' : Number(item.risk_score) >= 45 ? 'Moderate model risk' : 'Lower model risk'}</span>
                <button type="button" onClick={() => setExpanded(v => !v)} className="inline-flex items-center gap-1 text-xs font-medium sv-accent">{expanded ? 'Hide research' : 'View research & data'}<ChevronDown size={14} className={expanded ? 'rotate-180' : ''} /></button>
            </div>
            {expanded && <div className="mt-4 grid gap-4 border-t sv-border pt-4 lg:grid-cols-2">
                <div><h4 className="text-xs font-semibold sv-text">Why it ranked</h4>{forecast.ai_research?.status === 'available' ? <div className="mt-2 rounded-lg border sv-border bg-[var(--sv-surface-secondary)] p-3"><p className="text-[10px] font-semibold uppercase tracking-wider sv-accent">AI research note · {forecast.ai_research.evidence_quality} evidence</p><p className="mt-1 text-xs leading-5 sv-text">{forecast.ai_research.summary}</p><p className="mt-2 text-[10px] leading-5 sv-muted">Key risk: {forecast.ai_research.key_risk}</p></div> : null}<ul className="mt-2 space-y-2">{(forecast.reasoning || []).map((reason, i) => <li key={i} className="flex gap-2 text-xs leading-5 sv-muted"><span className="sv-accent">•</span>{reason}</li>)}</ul></div>
                <div><h4 className="text-xs font-semibold sv-text">Market evidence</h4><div className="mt-2 grid grid-cols-2 gap-2">{evidence.map(([label, value]) => <div key={label} className="rounded-lg bg-[var(--sv-surface-secondary)] p-2"><p className="text-[9px] sv-muted">{label}</p><p className="mt-1 text-xs font-semibold tabular-nums sv-text">{value}</p></div>)}</div><p className="mt-2 text-[10px] leading-5 sv-muted">{features.history_days || 0} daily observations · {features.first_observation || '—'} to {features.last_observation || '—'}. High/low use retained history available to the system.</p></div>
                <div className="lg:col-span-2 rounded-xl border sv-border p-3">
                    <h4 className="text-xs font-semibold sv-text">Bear / base / bull scenarios · 30 days</h4>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                        <div><p className="text-[9px] sv-muted">Bear</p><p className="mt-1 text-sm font-semibold sv-negative">{money(forecast.horizons?.['30']?.bear_price, item.currency)}</p></div>
                        <div><p className="text-[9px] sv-muted">Base</p><p className="mt-1 text-sm font-semibold sv-text">{money(forecast.horizons?.['30']?.expected_price, item.currency)}</p></div>
                        <div><p className="text-[9px] sv-muted">Bull</p><p className="mt-1 text-sm font-semibold sv-positive">{money(forecast.horizons?.['30']?.bull_price, item.currency)}</p></div>
                    </div>
                    <p className="mt-2 text-[10px] leading-5 sv-muted">Ranges are volatility-based estimates, not probability-weighted promises. Data score measures coverage and freshness, not the chance of success.</p>
                </div>
            </div>}
        </div>
    </article>;
}

export default function Index({ game = 'cs2', reports = [], selectedReport, opportunities = [], summary = {}, accuracy = {} }) {
    const [showMethodology, setShowMethodology] = useState(false);
    const [horizonSort, setHorizonSort] = useState('30');
    const selectReport = id => router.get('/' + game + '/investment-intelligence', { report: id }, { preserveScroll: true, preserveState: true });
    const ordered = [...opportunities].sort((a, b) => Number(b['expected_net_roi_' + horizonSort + 'd'] ?? -9999) - Number(a['expected_net_roi_' + horizonSort + 'd'] ?? -9999));

    return <AppLayout title="AI Investment Intelligence">
        <Head title="AI Investment Intelligence - SkinBuddy" />
        <div className="mx-auto max-w-[1600px] space-y-6 pb-10">
            <header className="flex flex-col justify-between gap-4 border-b sv-border pb-6 xl:flex-row xl:items-end">
                <div><p className="text-[10px] font-semibold uppercase tracking-[0.22em] sv-accent">{game.toUpperCase()} / RESEARCH DESK</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sv-text sm:text-4xl">AI Investment Intelligence</h1><p className="mt-2 max-w-2xl text-sm leading-6 sv-muted">Weekly, timestamped market research with 7, 30 and 90-day forecasts — and a permanent record of how each call performs.</p></div>
                <div className="flex flex-wrap gap-2"><span className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-muted">Model <strong className="sv-text">{selectedReport?.model_version || 'Awaiting first report'}</strong></span><span className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-muted">{selectedReport?.summary?.ai_commentary_enabled ? "AI research notes enabled" : "Quant model · AI notes optional"}</span></div>
            </header>

            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                <Metric label="Archived reports" value={summary.reports_available || 0} detail="Published weekly snapshots" icon={History} />
                <Metric label="Report opportunities" value={selectedReport?.opportunities_count || 0} detail={(selectedReport?.items_scanned || 0) + ' fresh listings scanned'} icon={Sparkles} />
                <Metric label="Evaluated horizons" value={summary.evaluated_horizons || 0} detail="Forecasts with target-date observations" icon={Target} />
                <Metric label="Average forecast error" value={summary.average_forecast_error == null ? '—' : summary.average_forecast_error.toFixed(2) + '%'} detail="Absolute error on evaluated prices" icon={Gauge} />
                <Metric label="Directional accuracy" value={summary.directional_accuracy_percent == null ? "—" : summary.directional_accuracy_percent.toFixed(1) + "%"} detail="Correct up / down calls on evaluated forecasts" icon={Target} />
                <Metric label="Average actual net ROI" value={summary.average_actual_net_roi == null ? "—" : percent(summary.average_actual_net_roi)} detail="Evaluated forecast outcomes after configured seller fee" icon={Target} />
            </section>

            <section className="sv-surface rounded-2xl p-4 sm:p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div><div className="flex items-center gap-2"><Target size={17} className="sv-accent" /><h2 className="text-sm font-semibold sv-text">Forecast accuracy lab</h2></div><p className="mt-1 text-xs sv-muted">Measured across all archived reports for {game.toUpperCase()}, not only the selected week. Results update as target dates mature.</p></div>
                    <span className="text-[10px] sv-muted">Historical outcomes · not a guarantee of future performance</span>
                </div>
                <div className="mt-4 grid gap-3 lg:grid-cols-3">
                    {['7','30','90'].map(days => {
                        const row = accuracy[days] || {};
                        return <div key={days} className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-4">
                            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold sv-text">{days}-day horizon</h3><span className="text-[10px] sv-muted">{row.evaluated || 0} evaluated</span></div>
                            {(() => { const verdict = evaluationVerdict(row); return <div className="mt-3 rounded-lg border sv-border bg-[var(--sv-surface)] p-3"><p className={'text-xs font-semibold ' + verdict.tone}>{verdict.label}</p><p className="mt-1 text-[10px] leading-4 sv-muted">{verdict.detail}</p></div>; })()}
                            <div className="mt-3 grid grid-cols-2 gap-3">
                                <div><p className="text-[9px] uppercase tracking-wide sv-muted">Avg. forecast error</p><p className="mt-1 text-xl font-semibold tabular-nums sv-text">{row.average_absolute_error == null ? '—' : row.average_absolute_error.toFixed(2) + '%'}</p></div>
                                <div><p className="text-[9px] uppercase tracking-wide sv-muted">Direction correct</p><p className="mt-1 text-xl font-semibold tabular-nums sv-text">{row.directional_accuracy_percent == null ? '—' : row.directional_accuracy_percent.toFixed(1) + '%'}</p></div>
                                <div><p className="text-[9px] uppercase tracking-wide sv-muted">Avg. actual net ROI</p><p className="mt-1 text-sm font-semibold tabular-nums sv-text">{percent(row.average_actual_net_roi)}</p></div>
                                <div><p className="text-[9px] uppercase tracking-wide sv-muted">Positive net returns</p><p className="mt-1 text-sm font-semibold tabular-nums sv-text">{row.positive_net_return_percent == null ? '—' : row.positive_net_return_percent.toFixed(1) + '%'}</p></div>
                                <div><p className="text-[9px] uppercase tracking-wide sv-muted">Forecast target hit</p><p className="mt-1 text-sm font-semibold tabular-nums sv-text">{row.target_hit_percent == null ? '—' : row.target_hit_percent.toFixed(1) + '%'}</p><p className="text-[9px] sv-muted">{row.target_evaluated || 0} targets judged</p></div>
                                <div><p className="text-[9px] uppercase tracking-wide sv-muted">Beats no-change baseline</p><p className="mt-1 text-sm font-semibold tabular-nums sv-text">{row.model_beats_baseline_percent == null ? '—' : row.model_beats_baseline_percent.toFixed(1) + '%'}</p><p className="text-[9px] sv-muted">{row.baseline_evaluated || 0} comparisons</p></div>
                            </div>
                            <p className="mt-3 border-t sv-border pt-2 text-[10px] sv-muted">{row.unavailable || 0} outcomes unavailable · based on available evaluation snapshots</p>
                        </div>;
                    })}
                </div>
                <p className="mt-3 text-[10px] leading-5 sv-muted">Target hit means the observed market price reached or moved beyond the forecast target in the forecast direction during the evaluation window. The baseline comparison asks whether the model's price error was smaller than simply assuming no price change from entry. Directional accuracy, forecast error and net returns are shown separately; none alone proves the algorithm works. Results need a meaningful sample and can vary by market regime.</p>
            </section>

            <section className="sv-surface rounded-2xl p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><div className="flex items-center gap-2"><CalendarClock size={17} className="sv-accent" /><h2 className="text-sm font-semibold sv-text">Weekly report archive</h2></div><p className="mt-1 text-xs sv-muted">Each report is a frozen forecast snapshot. Later reports never overwrite earlier ones.</p></div>{selectedReport && <span className="rounded-lg bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs font-semibold sv-text">{selectedReport.week_key}</span>}</div>
                {reports.length ? <div className="mt-4 flex gap-2 overflow-x-auto pb-1">{reports.map(report => <button key={report.id} type="button" onClick={() => selectReport(report.id)} className={'min-w-[155px] rounded-xl border p-3 text-left transition ' + (selectedReport?.id === report.id ? 'border-[var(--sv-accent)] bg-[var(--sv-accent)]/10' : 'sv-border bg-[var(--sv-surface-secondary)] hover:border-[var(--sv-accent)]')}><p className="text-[10px] font-semibold uppercase tracking-wider sv-muted">{report.week_key}</p><p className="mt-2 text-lg font-semibold tabular-nums sv-text">{report.opportunities_count}</p><p className="text-[10px] sv-muted">opportunities</p><p className="mt-2 text-[9px] sv-muted">{new Date(report.published_at).toLocaleDateString()}</p></button>)}</div> : <div className="mt-4 rounded-xl border border-dashed sv-border p-8 text-center"><Clock3 size={24} className="mx-auto sv-muted" /><p className="mt-3 text-sm font-semibold sv-text">No weekly report has been published yet</p><p className="mt-1 text-xs sv-muted">The first report appears after migration and the research command have run.</p></div>}
            </section>

            {selectedReport && <>
                <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-[10px] font-semibold uppercase tracking-wider sv-accent">Published {new Date(selectedReport.published_at).toLocaleString()}</p><h2 className="mt-1 text-xl font-semibold sv-text">Opportunities · {selectedReport.week_key}</h2><p className="mt-1 text-xs sv-muted">{selectedReport.eligible_items} eligible from {selectedReport.items_scanned} fresh listings · immutable publication snapshot</p></div><label className="text-xs sv-muted">Rank by horizon<select value={horizonSort} onChange={event => setHorizonSort(event.target.value)} className="ml-2 rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 sv-text"><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option></select></label></section>
                {ordered.length ? <div className="space-y-3">{ordered.map((item, index) => <OpportunityCard key={item.id} item={item} index={index} />)}</div> : <div className="sv-surface rounded-2xl p-8 text-center"><p className="text-sm font-semibold sv-text">No opportunities met the research filters</p><p className="mt-1 text-xs sv-muted">Items with stale quotes, limited history, unknown fee assumptions or negative expected net return are withheld.</p></div>}
            </>}

            <section className="rounded-2xl border sv-border bg-[var(--sv-surface-secondary)] p-4">
                <button type="button" onClick={() => setShowMethodology(v => !v)} className="flex w-full items-center justify-between gap-3 text-left"><span className="flex items-center gap-2 text-sm font-semibold sv-text"><CircleHelp size={16} className="sv-accent" />Methodology, data limits & risk controls</span><ChevronDown size={16} className={'sv-muted transition ' + (showMethodology ? 'rotate-180' : '')} /></button>
                {showMethodology && <div className="mt-4 grid gap-4 text-xs leading-5 sv-muted md:grid-cols-2">
                    <div><h3 className="font-semibold sv-text">What is analysed</h3><p className="mt-1">Up to 365 days of recorded daily prices, available high/low, 7/30/90-day momentum, RSI, realised volatility, drawdown and listing-supply changes. Only fresh Skinport quotes and observations without unresolved suspicious-price flags qualify.</p></div>
                    <div><h3 className="font-semibold sv-text">What is not claimed</h3><p className="mt-1">Listing counts are not sales volume. A single marketplace is not the whole market. Forecast ranges are not calibrated probabilities. Prices are listing observations, not guaranteed sale proceeds.</p></div>
                    <div><h3 className="font-semibold sv-text">How returns are shown</h3><p className="mt-1">Expected net ROI deducts the configured Skinport seller fee. It excludes personal purchase fees, taxes, currency conversion costs and execution slippage. If fee data is missing, net ROI is withheld.</p></div>
                    <div><h3 className="font-semibold sv-text">How reports are scored</h3><p className="mt-1">Opportunity score ranks expected net return adjusted for risk and data quality. The data-quality score is not a probability of success. Daily evaluation uses the first valid price snapshot at or after each target date, within a seven-day observation window.</p></div>
                </div>}
            </section>
        </div>
    </AppLayout>;
}
