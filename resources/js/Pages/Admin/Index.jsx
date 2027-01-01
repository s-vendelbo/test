import React, { useEffect, useMemo, useState } from 'react';
import AppLayout from '@/Layouts/AppLayout';
import { Head, router } from '@inertiajs/react';
import { Activity, AlertTriangle, Boxes, BrainCircuit, CheckCircle2, Clock3, Database, Gauge, HardDrive, Server, ShieldCheck, Users, Wallet, Wrench, CircleDollarSign, RefreshCw } from 'lucide-react';

const defaults = { currency: 'DKK', domain: '0', hosting: '0', database: '0', marketApi: '0', ai: '0', email: '0', other: '0' };
const fields = [
    ['domain', 'Domain & DNS', 'Renewals, DNS and certificates'],
    ['hosting', 'Hosting & server', 'VPS, bandwidth and backups'],
    ['database', 'Database & storage', 'Managed database and object storage'],
    ['marketApi', 'Market data APIs', 'Steam, pricing providers and feeds'],
    ['ai', 'AI / GPT usage', 'Tokens, embeddings and model services'],
    ['email', 'Email & monitoring', 'Transactional email, uptime and error tools'],
    ['other', 'Other costs', 'Anything not covered above'],
];
const money = (value, currency) => new Intl.NumberFormat('en-GB', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
const dateLabel = value => {
    if (!value) return 'No recorded update';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Update time unavailable' : new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};
function Metric({ label, value, detail, icon: Icon }) {
    return <div className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5"><div className="flex items-center justify-between"><span className="text-[11px] font-semibold uppercase tracking-[0.14em] sv-muted">{label}</span><span className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-2 sv-accent"><Icon size={17} /></span></div><div className="mt-5 text-3xl font-semibold tracking-tight sv-text">{value ?? '—'}</div><p className="mt-2 text-xs sv-muted">{detail}</p></div>;
}
function CheckRow({ label, value, detail }) {
    const known = value !== null && value !== undefined;
    const warning = known && Number(value) > 0;
    return <div className="flex flex-col gap-2 border-b sv-border py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium sv-text">{label}</p><p className="mt-1 text-xs sv-muted">{detail}</p></div><span className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${!known ? 'sv-border sv-muted' : warning ? 'border-amber-500/20 bg-amber-500/10 text-amber-500' : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-500'}`}>{!known ? 'Unknown' : warning ? <><AlertTriangle size={12}/>{Number(value).toLocaleString('en-GB')}</> : <><CheckCircle2 size={12}/>0</>}</span></div>;
}
export default function AdminIndex({ stats = {}, system = {}, maintenance: initialMaintenance = { state: 'idle' } }) {
    const [costs, setCosts] = useState(defaults);
    const [ready, setReady] = useState(false);
    const [maintenance, setMaintenance] = useState(initialMaintenance || { state: 'idle' });
    const [maintenanceBusy, setMaintenanceBusy] = useState(false);
    const [maintenanceError, setMaintenanceError] = useState('');
    useEffect(() => { try { const saved = localStorage.getItem('skinbuddy-admin-operating-costs'); if (saved) setCosts({ ...defaults, ...JSON.parse(saved) }); } catch {} setReady(true); }, []);
    useEffect(() => { if (ready) { try { localStorage.setItem('skinbuddy-admin-operating-costs', JSON.stringify(costs)); } catch {} } }, [costs, ready]);
    useEffect(() => {
        if (!['queued', 'running'].includes(maintenance.state)) return undefined;

        const timer = window.setInterval(async () => {
            try {
                const response = await fetch('/admin/maintenance/status', {
                    headers: { Accept: 'application/json' },
                    credentials: 'same-origin',
                });
                if (!response.ok) return;
                const next = await response.json();
                setMaintenance(next);
                if (!['queued', 'running'].includes(next.state)) {
                    router.reload({ only: ['stats', 'system'] });
                }
            } catch {
                // Retry on the next poll.
            }
        }, 4000);

        return () => window.clearInterval(timer);
    }, [maintenance.state]);

    const startMaintenance = async () => {
        setMaintenanceBusy(true);
        setMaintenanceError('');
        try {
            const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
            const response = await fetch('/admin/maintenance', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    ...(token ? { 'X-CSRF-TOKEN': token } : {}),
                },
                body: JSON.stringify({}),
            });
            const payload = await response.json();
            if (!response.ok) {
                setMaintenanceError(payload.message || 'Could not start the refresh.');
                if (payload.status) setMaintenance(payload.status);
                return;
            }
            setMaintenance(payload.status || { state: 'queued' });
        } catch {
            setMaintenanceError('The refresh request could not reach the server.');
        } finally {
            setMaintenanceBusy(false);
        }
    };
    const monthly = useMemo(() => fields.reduce((sum, [key]) => sum + Math.max(0, Number(costs[key]) || 0), 0), [costs]);
    const currency = costs.currency || 'DKK';
    const pricing = stats.pricing || {};
    const metrics = [
        ['Registered users', stats.users, 'Accounts in the database', Users],
        ['Market catalogue', stats.market_items, 'Tracked game-market items', Boxes],
        ['Steam market catalogue', stats.steam_market_items, 'Steam Community Market entries', Activity],
        ['Steam inventory assets', stats.steam_inventory_items, 'Assets synced across accounts', Wallet],
        ['Recorded transactions', stats.transactions, 'Platform transaction records', Database],
        ['Stored predictions', stats.predictions, 'Prediction records, if enabled', BrainCircuit],
    ];
    return <AppLayout title="Admin centre"><Head title="Admin centre · SkinBuddy"/><div className="mx-auto w-full max-w-7xl space-y-7 pb-10">
        <section className="relative overflow-hidden rounded-3xl border sv-border bg-[var(--sv-surface)] p-6 sm:p-8"><div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[var(--sv-accent)]/[0.08] blur-3xl"/><div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] sv-accent"><ShieldCheck size={14}/>Private operations</p><h1 className="text-3xl font-semibold tracking-tight sv-text sm:text-4xl">Admin centre</h1><p className="mt-3 max-w-2xl text-sm leading-6 sv-muted">Platform activity, pricing quality, data freshness and a practical view of running costs.</p></div><p className="flex items-center gap-2 text-xs sv-muted"><Clock3 size={14}/>Snapshot · {dateLabel(stats.generated_at)}</p></div></section>
        <section><div className="mb-4"><h2 className="text-sm font-semibold sv-text">Platform overview</h2><p className="mt-1 text-xs sv-muted">Database totals. Missing tables are shown as unknown rather than zero.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{metrics.map(([label,value,detail,icon])=><Metric key={label} label={label} value={value} detail={detail} icon={icon}/>)}</div></section>
        <section className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                    <span className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-3 sv-accent"><RefreshCw size={19}/></span>
                    <div>
                        <h2 className="text-sm font-semibold sv-text">Data maintenance</h2>
                        <p className="mt-1 max-w-2xl text-xs leading-5 sv-muted">Refresh market prices, game catalogues, Steam market data, opening data and price alerts in one run. Existing price validation safeguards stay enabled.</p>
                    </div>
                </div>
                <button type="button" onClick={startMaintenance} disabled={maintenanceBusy || ['queued','running'].includes(maintenance.state)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--sv-accent)]/30 bg-[var(--sv-accent-soft)] px-4 py-3 text-xs font-semibold sv-text transition hover:bg-[var(--sv-accent)]/15 disabled:cursor-not-allowed disabled:opacity-50">
                    <RefreshCw size={14} className={maintenance.state === 'running' ? 'animate-spin' : ''}/>
                    {maintenanceBusy ? 'Starting…' : ['queued','running'].includes(maintenance.state) ? 'Refresh in progress' : 'Update everything'}
                </button>
            </div>
            <div className="mt-4 rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold sv-text">{maintenance.state === 'idle' ? 'Ready when you are' : maintenance.state === 'queued' ? 'Waiting for scheduler' : maintenance.state === 'running' ? 'Refresh running' : maintenance.state === 'completed' ? 'Refresh complete' : 'Refresh finished with errors'}</p>
                    <span className="text-[10px] sv-muted">{maintenance.completed_steps || 0} / {maintenance.total_steps || 10} steps</span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--sv-border)]">
                    <div className="h-full rounded-full bg-[var(--sv-accent)] transition-all duration-500" style={{ width: String(Math.min(100, ((maintenance.completed_steps || 0) / Math.max(1, maintenance.total_steps || 10)) * 100)) + '%' }}/>
                </div>
                <p className="mt-3 text-xs leading-5 sv-muted">{maintenance.message || 'The refresh runs in the background through Laravel’s scheduler. It can take several minutes.'}</p>
                {maintenance.current_step && <p className="mt-2 text-xs font-medium sv-text">Current step: {maintenance.current_step}</p>}
                {maintenanceError && <p className="mt-2 text-xs text-rose-400">{maintenanceError}</p>}
                {maintenance.results?.length > 0 && <div className="mt-4 space-y-2 border-t sv-border pt-3">{maintenance.results.map((result,index)=><div key={result.label + index} className="rounded-lg border sv-border bg-[var(--sv-surface)] p-3"><div className="flex items-center justify-between gap-3"><span className="text-xs font-medium sv-text">{result.label}</span><span className={result.state === 'success' ? 'text-[10px] font-semibold text-emerald-500' : 'text-[10px] font-semibold text-rose-400'}>{result.state === 'success' ? 'Complete' : 'Failed'}</span></div>{result.output && <p className="mt-2 whitespace-pre-wrap break-words text-[10px] leading-5 sv-muted">{result.output}</p>}</div>)}</div>}
            </div>
            <p className="mt-3 text-[10px] leading-5 sv-muted">The request is picked up by Laravel’s scheduler (normally within one minute). The scheduler must already be running on the server; it only needs to be configured once, not for every refresh. AI predictions are not regenerated automatically, so this action does not create surprise GPT usage.</p>
        </section>
        <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
            <div className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5"><div className="mb-3 flex items-center gap-2"><Activity size={17} className="sv-accent"/><div><h2 className="text-sm font-semibold sv-text">Pricing & data quality</h2><p className="mt-1 text-xs sv-muted">Automated checks against stored market catalogue data.</p></div></div>
                <CheckRow label="Missing, zero or negative prices" value={pricing.missing_or_zero} detail="Rows without a usable positive lowest price."/>
                <CheckRow label="Stale or undated prices" value={pricing.stale} detail="No timestamp, or last updated more than 24 hours ago."/>
                <CheckRow label="Future-dated updates" value={pricing.future_timestamps} detail="Timestamps more than five minutes ahead of server time."/>
                <CheckRow label="Missing item images" value={pricing.missing_images} detail="Catalogue entries without an image URL."/>
                <CheckRow label="Failed queued jobs" value={stats.failed_jobs} detail="Failed jobs recorded by Laravel's queue system."/>
                <div className="mt-4 rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-3 text-xs sv-muted"><p>Latest game-market update: <strong className="sv-text">{dateLabel(pricing.latest_update || stats.market_updated_at)}</strong></p><p className="mt-1">Stale share: <strong className="sv-text">{pricing.stale == null || !pricing.total ? 'Unknown' : `${(Number(pricing.stale)/Number(pricing.total)*100).toFixed(1)}%`}</strong> of catalogue rows.</p></div>
            </div>
            <div className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5"><div className="mb-4 flex items-center gap-2"><Server size={17} className="sv-accent"/><h2 className="text-sm font-semibold sv-text">Runtime environment</h2></div><div className="space-y-3">{Object.entries({Environment:system.environment,PHP:system.php,Laravel:system.laravel,Database:system.database,Cache:system.cache,Queue:system.queue,Timezone:system.timezone}).map(([label,value])=><div key={label} className="flex items-center justify-between gap-4 border-b sv-border pb-3 last:border-0 last:pb-0"><span className="text-xs sv-muted">{label}</span><span className="max-w-[60%] truncate text-xs font-medium sv-text">{value||'Not configured'}</span></div>)}</div><div className="mt-5 border-t sv-border pt-4"><div className="mb-3 flex items-center gap-2"><HardDrive size={15} className="sv-accent"/><h3 className="text-xs font-semibold sv-text">Market data sources</h3></div>{(stats.market_sources||[]).length?<div className="space-y-2">{stats.market_sources.map((source,i)=><div key={source.source||i} className="flex justify-between gap-3 text-xs"><span className="truncate sv-muted">{source.source||'Unspecified'}</span><strong className="sv-text">{Number(source.total).toLocaleString('en-GB')}</strong></div>)}</div>:<p className="text-xs sv-muted">No source breakdown available.</p>}
                {(stats.market_by_game||[]).length>0&&<div className="mt-5 border-t sv-border pt-4"><h3 className="mb-3 text-xs font-semibold sv-text">Market coverage by game</h3><div className="space-y-3">{stats.market_by_game.map(row=><div key={row.game} className="rounded-lg border sv-border bg-[var(--sv-surface-secondary)] p-3"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase sv-text">{row.game}</span><span className="text-[10px] sv-muted">{Number(row.total).toLocaleString('en-GB')} catalogue rows</span></div><div className="mt-2 grid grid-cols-3 gap-2 text-[10px]"><div><p className="sv-muted">Priced</p><strong className="sv-text">{row.priced == null ? '—' : Number(row.priced).toLocaleString('en-GB')}</strong></div><div><p className="sv-muted">Fresh ≤24h</p><strong className="sv-text">{row.fresh == null ? '—' : Number(row.fresh).toLocaleString('en-GB')}</strong></div><div><p className="sv-muted">Stale</p><strong className={Number(row.stale)>0?'text-amber-500':'sv-text'}>{row.stale == null ? '—' : Number(row.stale).toLocaleString('en-GB')}</strong></div></div></div>)}</div></div>}
                {(stats.market_source_freshness||[]).length>0&&<div className="mt-5 border-t sv-border pt-4"><h3 className="mb-3 text-xs font-semibold sv-text">Source freshness</h3><div className="space-y-2">{stats.market_source_freshness.map((row,i)=><div key={row.source||i} className="flex items-center justify-between gap-3 text-xs"><div className="min-w-0"><p className="truncate sv-text">{row.source||'Unspecified'}</p><p className="text-[10px] sv-muted">Latest: {dateLabel(row.latest_update)}</p></div><span className={Number(row.stale)>0?'text-amber-500':'text-emerald-500'}>{Number(row.stale).toLocaleString('en-GB')} stale</span></div>)}</div></div>}
            </div></div>
        </section>
        <section className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5 sm:p-6"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex items-center gap-2"><CircleDollarSign size={18} className="sv-accent"/><h2 className="text-base font-semibold sv-text">Operating cost calculator</h2></div><p className="mt-1 max-w-2xl text-xs leading-5 sv-muted">Add monthly averages from invoices and usage dashboards. Totals recalculate automatically.</p></div><button type="button" onClick={()=>setCosts(defaults)} className="inline-flex items-center gap-2 self-start rounded-lg border sv-border px-3 py-2 text-xs font-medium sv-text hover:bg-[var(--sv-surface-hover)]"><RefreshCw size={13}/>Reset estimates</button></div>
            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_280px]"><div><label className="mb-4 block max-w-[220px]"><span className="mb-2 block text-[10px] font-semibold uppercase tracking-wider sv-muted">Currency</span><select value={currency} onChange={e=>setCosts(c=>({...c,currency:e.target.value}))} className="w-full rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2.5 text-sm sv-text"><option value="DKK">DKK · Danish kroner</option><option value="EUR">EUR · Euro</option><option value="USD">USD · US dollars</option><option value="GBP">GBP · British pounds</option></select></label><div className="grid gap-3 sm:grid-cols-2">{fields.map(([key,label,hint])=><label key={key} className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-3"><span className="text-xs font-semibold sv-text">{label}</span><span className="mt-1 block text-[10px] sv-muted">{hint}</span><span className="mt-3 flex items-center gap-2 rounded-lg border sv-border bg-[var(--sv-surface)] px-3"><span className="text-xs sv-muted">{currency}</span><input type="number" min="0" step="0.01" value={costs[key]} onChange={e=>setCosts(c=>({...c,[key]:e.target.value}))} className="w-full min-w-0 bg-transparent py-2.5 text-sm tabular-nums sv-text outline-none" placeholder="0.00"/></span></label>)}</div><p className="mt-3 text-[10px] leading-5 sv-muted">Saved in this browser only. These estimates are not invoices or accounting records and are not shared with other admin accounts.</p></div>
                <aside className="rounded-2xl border sv-border bg-[var(--sv-surface-secondary)] p-5"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] sv-muted">Estimated run rate</p><p className="mt-3 text-3xl font-semibold tracking-tight sv-text">{money(monthly,currency)}<span className="ml-1 text-xs font-normal sv-muted">/ month</span></p><div className="my-5 border-t sv-border"/><div className="flex justify-between gap-3 text-xs"><span className="sv-muted">Annual estimate</span><strong className="sv-text">{money(monthly*12,currency)}</strong></div><div className="mt-3 flex justify-between gap-3 text-xs"><span className="sv-muted">Daily average</span><strong className="sv-text">{money(monthly*12/365,currency)}</strong></div><div className="mt-5 rounded-xl border sv-border bg-[var(--sv-surface)] p-3"><p className="text-[10px] font-semibold uppercase tracking-wider sv-muted">Largest cost area</p><p className="mt-1 text-sm font-semibold sv-text">{(()=>{const best=fields.reduce((a,b)=>Number(costs[b[0]]||0)>Number(costs[a[0]]||0)?b:a,fields[0]);return Number(costs[best[0]]||0)>0?best[1]:'Not entered yet';})()}</p></div></aside>
            </div>
        </section>
        <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]"><div className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5"><div className="mb-4 flex items-center gap-2"><Users size={17} className="sv-accent"/><div><h2 className="text-sm font-semibold sv-text">Recent registrations</h2><p className="mt-1 text-xs sv-muted">Most recently created accounts</p></div></div><div className="overflow-x-auto"><table className="w-full min-w-[440px] text-left text-xs"><thead className="sv-muted"><tr className="border-b sv-border"><th className="pb-3 font-medium">Account</th><th className="pb-3 font-medium">Steam</th><th className="pb-3 text-right font-medium">Joined</th></tr></thead><tbody>{(stats.recent_users||[]).map(account=><tr key={account.id} className="border-b sv-border last:border-0"><td className="py-3"><div className="font-medium sv-text">{account.steam_name||account.name||'Unnamed account'}</div><div className="mt-1 sv-muted">{account.email}</div></td><td className="py-3 sv-muted">{account.steam_id?'Connected':'Not connected'}</td><td className="py-3 text-right sv-muted">{account.created_at?new Intl.DateTimeFormat('en-GB').format(new Date(account.created_at)):'—'}</td></tr>)}{!(stats.recent_users||[]).length&&<tr><td colSpan="3" className="py-8 text-center sv-muted">No account records available.</td></tr>}</tbody></table></div></div><div className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5"><div className="flex items-center gap-2"><ShieldCheck size={17} className="sv-accent"/><h2 className="text-sm font-semibold sv-text">Admin access & safeguards</h2></div><p className="mt-3 text-xs leading-6 sv-muted">Access is restricted to administrator IDs configured in <code>config/admin.php</code>. Pricing checks are diagnostic signals, not proof that every quote is correct. The cost calculator is local to this browser. Never enter API keys or passwords here.</p></div></section>
    </div></AppLayout>;
}
