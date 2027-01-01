import React, { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, BriefcaseBusiness, CheckCircle2, Compass, Plus, ShieldAlert, Target, Trash2, TrendingUp } from 'lucide-react';

const money = value => value == null ? '—' : new Intl.NumberFormat(undefined, { style: 'currency', currency: 'DKK', maximumFractionDigits: 2 }).format(Number(value));
const pct = value => value == null ? '—' : (Number(value) > 0 ? '+' : '') + Number(value).toFixed(1) + '%';
const tone = value => Number(value) >= 0 ? 'sv-positive' : 'sv-negative';

function Panel({ title, eyebrow, icon: Icon, children, action }) {
    return <section className="sv-surface min-w-0 rounded-2xl p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">{Icon && <Icon size={17} className="sv-accent" />}<div>{eyebrow && <p className="text-[9px] font-semibold uppercase tracking-[0.18em] sv-accent">{eyebrow}</p>}<h2 className="text-sm font-semibold sv-text">{title}</h2></div></div>
            {action}
        </div>
        {children}
    </section>;
}

function Stat({ label, value, detail, positive }) {
    return <div className="sv-surface min-w-0 rounded-xl p-4">
        <p className="text-[9px] font-semibold uppercase tracking-wider sv-muted">{label}</p>
        <p className={'mt-2 truncate text-2xl font-semibold tabular-nums ' + (positive === true ? 'sv-positive' : positive === false ? 'sv-negative' : 'sv-text')}>{value}</p>
        {detail && <p className="mt-1 text-[10px] leading-4 sv-muted">{detail}</p>}
    </div>;
}

export default function StrategyLab({ game = 'cs2', metrics = {}, risk = {}, holdings = [], insights = [], research = [], plans: initialPlans = [] }) {
    const [shock, setShock] = useState(-15);
    const [cash, setCash] = useState(0);
    const [form, setForm] = useState({ item_name: '', side: 'buy', entry_price: '', target_price: '', stop_price: '', quantity: 1, horizon_days: 30, notes: '' });
    const [saving, setSaving] = useState(false);
    const baseValue = Number(risk.priced_value || 0);
    const scenarioValue = baseValue * (1 + Number(shock) / 100) + Number(cash || 0);
    const scenarioDelta = scenarioValue - baseValue;
    const plans = initialPlans || [];
    const topHoldings = [...holdings].filter(item => item.value != null).sort((a, b) => b.value - a.value).slice(0, 8);

    const submitPlan = event => {
        event.preventDefault();
        setSaving(true);
        router.post('/' + game + '/strategy-lab/plans', form, {
            preserveScroll: true,
            onSuccess: () => setForm({ item_name: '', side: 'buy', entry_price: '', target_price: '', stop_price: '', quantity: 1, horizon_days: 30, notes: '' }),
            onFinish: () => setSaving(false),
        });
    };
    const updatePlan = (id, status) => router.patch('/' + game + '/strategy-lab/plans/' + id, { status }, { preserveScroll: true });
    const deletePlan = id => {
        if (window.confirm('Delete this strategy plan?')) router.delete('/' + game + '/strategy-lab/plans/' + id, { preserveScroll: true });
    };
    const useResearch = item => setForm(current => ({ ...current, item_name: item.name, side: 'buy', entry_price: String(item.entry_price) }));

    const concentrationTone = Number(risk.top_item_share || 0) >= 35 ? 'sv-negative' : 'sv-text';

    return <AppLayout title="Portfolio Strategy Lab">
        <Head title="Portfolio Strategy Lab - SkinBuddy" />
        <div className="mx-auto max-w-[1600px] space-y-6 pb-12">
            <header className="flex flex-col justify-between gap-4 border-b sv-border pb-6 xl:flex-row xl:items-end">
                <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] sv-accent">{game.toUpperCase()} / PORTFOLIO OPERATIONS</p>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight sv-text sm:text-4xl">Portfolio Strategy Lab</h1>
                    <p className="mt-2 max-w-3xl text-sm leading-6 sv-muted">Understand concentration, stress-test your holdings and keep a record of planned entries and exits. Calculations use your verified portfolio prices where available.</p>
                </div>
                <div className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-4 py-3 text-xs sv-muted"><span className="font-semibold sv-text">{risk.priced_items || 0}/{risk.total_items || 0}</span> holdings with fresh verified prices</div>
            </header>

            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Stat label="Priced portfolio value" value={money(risk.priced_value)} detail="Fresh verified holdings only" />
                <Stat label="Invested capital" value={money(metrics.owned_invested)} detail="Recorded purchase costs with complete data" />
                <Stat label="Unrealised P/L" value={money(metrics.unrealized_profit)} detail="Only holdings with known cost and price" positive={Number(metrics.unrealized_profit) >= 0} />
                <Stat label="Valuation gaps" value={(risk.unpriced_items || 0) + (risk.stale_items || 0)} detail={(risk.unpriced_items || 0) + ' unpriced · ' + (risk.stale_items || 0) + ' stale'} positive={!(risk.unpriced_items || risk.stale_items)} />
            </section>

            <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
                <Panel title="Portfolio risk & concentration" eyebrow="Exposure map" icon={ShieldAlert}>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-[var(--sv-surface-secondary)] p-3"><p className="text-[9px] uppercase tracking-wider sv-muted">Largest individual item</p><p className={'mt-2 text-2xl font-semibold tabular-nums ' + concentrationTone}>{risk.top_item_share == null ? '—' : risk.top_item_share.toFixed(1) + '%'}</p><p className="mt-1 text-[10px] sv-muted">Share of fresh priced value</p></div>
                        <div className="rounded-xl bg-[var(--sv-surface-secondary)] p-3"><p className="text-[9px] uppercase tracking-wider sv-muted">Top five items</p><p className="mt-2 text-2xl font-semibold tabular-nums sv-text">{risk.top_five_share == null ? '—' : risk.top_five_share.toFixed(1) + '%'}</p><p className="mt-1 text-[10px] sv-muted">Combined concentration</p></div>
                    </div>
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                        {[['By weapon', risk.weapons || []], ['By rarity', risk.rarities || []]].map(([label, rows]) => <div key={label}><h3 className="mb-2 text-xs font-semibold sv-text">{label}</h3>{rows.length ? <div className="space-y-3">{rows.slice(0, 6).map(row => <div key={row.name}><div className="mb-1 flex justify-between gap-2 text-[10px]"><span className="truncate sv-text">{row.name}</span><span className="shrink-0 sv-muted">{row.share.toFixed(1)}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[var(--sv-surface-tertiary)]"><div className="h-full rounded-full bg-[var(--sv-accent)]" style={{ width: Math.min(100, row.share) + '%' }} /></div></div>)}</div> : <p className="text-xs sv-muted">No fresh priced allocation available.</p>}</div>)}
                    </div>
                    <p className="mt-4 border-t sv-border pt-3 text-[10px] leading-5 sv-muted">Allocation excludes unpriced and stale holdings. Concentration is a risk indicator, not a prediction of loss.</p>
                </Panel>

                <Panel title="Portfolio analyst" eyebrow="Evidence-led review" icon={Activity}>
                    <div className="space-y-3">{insights.map((item, index) => <div key={index} className="flex gap-3 rounded-xl bg-[var(--sv-surface-secondary)] p-3"><div className="mt-0.5">{item.level === 'warning' ? <AlertTriangle size={16} className="sv-negative" /> : item.level === 'positive' ? <CheckCircle2 size={16} className="sv-positive" /> : <ShieldAlert size={16} className="text-amber-500" />}</div><div><h3 className="text-xs font-semibold sv-text">{item.title}</h3><p className="mt-1 text-[11px] leading-5 sv-muted">{item.detail}</p></div></div>)}</div>
                    <div className="mt-4 rounded-lg border sv-border p-3 text-[10px] leading-5 sv-muted">These diagnostics are deterministic checks against your current holdings and price coverage. They are not generated AI advice and do not account for your personal financial circumstances.</div>
                </Panel>
            </div>

            <Panel title="What-if market simulator" eyebrow="Scenario analysis" icon={TrendingUp}>
                <p className="mb-4 text-xs leading-5 sv-muted">Apply a hypothetical percentage move to all currently priced holdings. This is a simple stress test, not a forecast and not a prediction of how the market will move.</p>
                <div className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
                    <div className="space-y-5">
                        <div><div className="mb-2 flex items-center justify-between gap-2"><label className="text-xs font-medium sv-text">Market-wide price change</label><span className={'text-sm font-semibold tabular-nums ' + tone(shock)}>{pct(shock)}</span></div><input type="range" min="-80" max="100" step="1" value={shock} onChange={event => setShock(Number(event.target.value))} className="w-full accent-[var(--sv-accent)]" /><div className="flex justify-between text-[9px] sv-muted"><span>-80% stress</span><span>0% unchanged</span><span>+100% rally</span></div></div>
                        <div><label className="mb-2 block text-xs font-medium sv-text" htmlFor="scenario-cash">Additional capital (DKK)</label><input id="scenario-cash" type="number" min="0" step="100" value={cash} onChange={event => setCash(Math.max(0, Number(event.target.value || 0)))} className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-sm sv-text" /></div>
                    </div>
                    <div className="rounded-xl bg-[var(--sv-surface-secondary)] p-4">
                        <p className="text-[9px] font-semibold uppercase tracking-wider sv-muted">Hypothetical portfolio value</p>
                        <p className="mt-2 text-3xl font-semibold tabular-nums sv-text">{money(scenarioValue)}</p>
                        <p className={'mt-1 text-sm font-semibold tabular-nums ' + tone(scenarioDelta)}>{money(scenarioDelta)} vs current priced value</p>
                        <div className="mt-4 grid grid-cols-2 gap-3 border-t sv-border pt-3"><div><p className="text-[9px] sv-muted">Current</p><p className="mt-1 text-sm font-semibold sv-text">{money(baseValue)}</p></div><div><p className="text-[9px] sv-muted">Scenario</p><p className="mt-1 text-sm font-semibold sv-text">{money(scenarioValue)}</p></div></div>
                        <p className="mt-3 text-[9px] leading-4 sv-muted">Additional capital is shown as cash added at face value; no return is assumed on it. Fees, taxes, liquidity and slippage are excluded.</p>
                    </div>
                </div>
            </Panel>

            <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
                <Panel title="Entry & exit planner" eyebrow="Saved strategy plans" icon={Target}>
                    <form onSubmit={submitPlan} className="grid gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2"><label className="mb-1 block text-[10px] font-medium sv-muted">Item / skin name</label><input required maxLength="191" value={form.item_name} onChange={e => setForm({ ...form, item_name: e.target.value })} placeholder="e.g. AK-47 | Redline (Field-Tested)" className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-text" /></div>
                        <div><label className="mb-1 block text-[10px] font-medium sv-muted">Plan type</label><select value={form.side} onChange={e => setForm({ ...form, side: e.target.value })} className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-text"><option value="buy">Buy / entry</option><option value="sell">Sell / exit</option></select></div>
                        <div><label className="mb-1 block text-[10px] font-medium sv-muted">Quantity</label><input required type="number" min="1" max="100000" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-text" /></div>
                        <div><label className="mb-1 block text-[10px] font-medium sv-muted">Planned entry price (DKK)</label><input required type="number" min="0.01" step="0.01" value={form.entry_price} onChange={e => setForm({ ...form, entry_price: e.target.value })} className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-text" /></div>
                        <div><label className="mb-1 block text-[10px] font-medium sv-muted">Target price (DKK)</label><input type="number" min="0.01" step="0.01" value={form.target_price} onChange={e => setForm({ ...form, target_price: e.target.value })} className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-text" /></div>
                        <div><label className="mb-1 block text-[10px] font-medium sv-muted">Stop / review price (DKK)</label><input type="number" min="0.01" step="0.01" value={form.stop_price} onChange={e => setForm({ ...form, stop_price: e.target.value })} className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-text" /></div>
                        <div><label className="mb-1 block text-[10px] font-medium sv-muted">Planned horizon</label><select value={form.horizon_days} onChange={e => setForm({ ...form, horizon_days: Number(e.target.value) })} className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-text"><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="180">180 days</option></select></div>
                        <div className="sm:col-span-2"><label className="mb-1 block text-[10px] font-medium sv-muted">Thesis / notes</label><textarea rows="2" maxLength="2000" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Why this entry or exit makes sense, what would invalidate the plan…" className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-xs sv-text" /></div>
                        <div className="sm:col-span-2"><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[var(--sv-accent)] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"><Plus size={14} />{saving ? 'Saving…' : 'Save strategy plan'}</button></div>
                    </form>
                    <div className="mt-5 border-t sv-border pt-4"><h3 className="mb-3 text-xs font-semibold sv-text">Your saved plans · {plans.length}</h3>{plans.length ? <div className="space-y-2">{plans.map(plan => <div key={plan.id} className="rounded-xl bg-[var(--sv-surface-secondary)] p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><p className="text-xs font-semibold sv-text">{plan.item_name}</p><p className="mt-1 text-[10px] sv-muted">{plan.side.toUpperCase()} · {plan.quantity} × {money(plan.entry_price)} · {plan.horizon_days}d</p><p className="mt-1 text-[10px] sv-muted">Target {money(plan.target_price)} · Stop/review {money(plan.stop_price)}</p>{plan.notes && <p className="mt-2 text-[10px] leading-4 sv-muted">{plan.notes}</p>}</div><div className="flex flex-wrap items-center gap-1"><span className="rounded-md border sv-border px-2 py-1 text-[9px] sv-muted">{plan.status}</span><button type="button" onClick={() => updatePlan(plan.id, plan.status === 'planned' ? 'entered' : 'closed')} className="rounded-md border sv-border px-2 py-1 text-[9px] sv-text">{plan.status === 'planned' ? 'Mark entered' : plan.status === 'entered' ? 'Mark closed' : 'Reopen'}</button><button type="button" onClick={() => deletePlan(plan.id)} className="rounded-md border sv-border p-1.5 sv-muted" aria-label="Delete plan"><Trash2 size={12} /></button></div></div></div>)}</div> : <p className="text-xs sv-muted">No plans saved yet. Add a potential buy or sell setup above.</p>}</div>
                </Panel>

                <div className="space-y-4">
                    <Panel title="Latest research opportunities" eyebrow="From weekly investment intelligence" icon={Compass}>
                        {research.length ? <div className="space-y-2">{research.map(item => <div key={item.id} className="flex items-center gap-3 rounded-xl bg-[var(--sv-surface-secondary)] p-3"><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold sv-text">{item.name}</p><p className="mt-1 text-[10px] sv-muted">Entry {money(item.entry_price)} · 30d net {pct(item.expected_net_roi_30d)} · Risk {item.risk_score ?? '—'}</p><p className="text-[9px] sv-muted">{item.already_owned ? 'Already in your holdings' : 'Not currently listed in your holdings'}</p></div><button type="button" onClick={() => useResearch(item)} className="shrink-0 rounded-lg border sv-border px-2.5 py-2 text-[10px] font-medium sv-accent">Plan entry</button></div>)}</div> : <p className="text-xs sv-muted">No weekly investment report is available for this game yet.</p>}
                        <p className="mt-3 text-[9px] leading-4 sv-muted">Research candidates are model-ranked market observations, not personalised buy recommendations. Check the full weekly report, data quality and risks before acting.</p>
                    </Panel>
                    <Panel title="Largest priced holdings" eyebrow="Position watchlist" icon={BriefcaseBusiness}>
                        {topHoldings.length ? <div className="space-y-2">{topHoldings.map(item => <div key={item.id} className="flex items-center gap-3 rounded-lg bg-[var(--sv-surface-secondary)] p-2.5"><div className="flex h-9 w-12 shrink-0 items-center justify-center rounded-md bg-[var(--sv-surface)] p-1">{item.image_url && <img src={item.image_url} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />}</div><div className="min-w-0 flex-1"><p className="truncate text-[10px] font-medium sv-text">{item.name}</p><p className="text-[9px] sv-muted">{item.weapon} · {item.rarity}</p></div><p className="text-[10px] font-semibold tabular-nums sv-text">{money(item.value)}</p></div>)}</div> : <p className="text-xs sv-muted">No fresh verified holdings to display.</p>}
                    </Panel>
                </div>
            </div>

            <div className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-4 text-[10px] leading-5 sv-muted">All monetary values in this workspace are DKK. The risk view excludes stale and unpriced holdings. Scenario analysis is hypothetical. Saved entry/exit plans are personal notes and do not place orders or automatically execute trades. Market estimates are not guaranteed sale proceeds.</div>
        </div>
    </AppLayout>;
}
