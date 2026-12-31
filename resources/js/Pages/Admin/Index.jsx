import React from 'react';
import AppLayout from '@/Layouts/AppLayout';
import { Head } from '@inertiajs/react';
import {
    Activity, ArrowUpRight, Boxes, BrainCircuit, Clock3, Database,
    Gauge, ShieldCheck, Users, Wallet
} from 'lucide-react';

function Metric({ label, value, detail, icon: Icon }) {
    return (
        <div className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5">
            <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] sv-muted">{label}</span>
                <span className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-2 sv-accent"><Icon size={17} /></span>
            </div>
            <div className="mt-5 text-3xl font-semibold tracking-tight sv-text">{value ?? '—'}</div>
            <p className="mt-2 text-xs sv-muted">{detail}</p>
        </div>
    );
}

function timeLabel(value) {
    if (!value) return 'No recorded update';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Update time unavailable' : date.toLocaleString();
}

export default function AdminIndex({ stats = {}, system = {} }) {
    const metrics = [
        { label: 'Registered users', value: stats.users, detail: 'All accounts in the database', icon: Users },
        { label: 'Market catalogue', value: stats.market_items, detail: 'Tracked game-market items', icon: Boxes },
        { label: 'Steam market catalogue', value: stats.steam_market_items, detail: 'Steam Community Market items', icon: Activity },
        { label: 'Steam inventory assets', value: stats.steam_inventory_items, detail: 'Assets synced across accounts', icon: Wallet },
        { label: 'Recorded transactions', value: stats.transactions, detail: 'Platform transaction records', icon: Database },
        { label: 'Market predictions', value: stats.predictions, detail: 'Stored prediction records', icon: BrainCircuit },
    ];

    return (
        <AppLayout title="Admin centre">
            <Head title="Admin centre · SkinBuddy" />
            <div className="space-y-7">
                <section className="relative overflow-hidden rounded-3xl border sv-border bg-[var(--sv-surface)] p-6 sm:p-8">
                    <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-400/[0.07] blur-3xl" />
                    <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] sv-accent">
                                <ShieldCheck size={14} /> Private operations
                            </div>
                            <h2 className="text-3xl font-semibold tracking-tight sv-text sm:text-4xl">Platform overview</h2>
                            <p className="mt-3 max-w-2xl text-sm leading-6 sv-muted">
                                A live operational snapshot of SkinBuddy. Counts are read from the application database; unavailable tables are shown as unknown rather than reported as zero.
                            </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs sv-muted">
                            <Clock3 size={14} /> Snapshot generated {timeLabel(stats.generated_at)}
                        </div>
                    </div>
                </section>

                <section>
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold sv-text">Platform data</h3>
                            <p className="mt-1 text-xs sv-muted">Core catalogue, account and activity totals</p>
                        </div>
                        <span className="rounded-full border sv-border px-3 py-1 text-[10px] font-semibold sv-muted">60-second cache</span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {metrics.map(metric => <Metric key={metric.label} {...metric} />)}
                    </div>
                </section>

                <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
                    <div className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-semibold sv-text">Recent registrations</h3>
                                <p className="mt-1 text-xs sv-muted">Most recently created accounts</p>
                            </div>
                            <Users size={17} className="sv-accent" />
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[440px] text-left text-xs">
                                <thead className="sv-muted"><tr className="border-b sv-border"><th className="pb-3 font-medium">Account</th><th className="pb-3 font-medium">Steam</th><th className="pb-3 text-right font-medium">Joined</th></tr></thead>
                                <tbody>
                                    {(stats.recent_users || []).map(account => (
                                        <tr key={account.id} className="border-b sv-border last:border-0">
                                            <td className="py-3"><div className="font-medium sv-text">{account.steam_name || account.name || 'Unnamed account'}</div><div className="mt-1 sv-muted">{account.email}</div></td>
                                            <td className="py-3 sv-muted">{account.steam_id ? 'Connected' : 'Not connected'}</td>
                                            <td className="py-3 text-right sv-muted">{account.created_at ? new Date(account.created_at).toLocaleDateString() : '—'}</td>
                                        </tr>
                                    ))}
                                    {!(stats.recent_users || []).length && <tr><td colSpan="3" className="py-8 text-center sv-muted">No account records available.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5">
                        <div className="mb-5 flex items-center gap-2"><Gauge size={17} className="sv-accent" /><h3 className="text-sm font-semibold sv-text">Runtime environment</h3></div>
                        <div className="space-y-3">
                            {Object.entries({ Environment: system.environment, PHP: system.php, Laravel: system.laravel, Database: system.database, Cache: system.cache, Queue: system.queue, Timezone: system.timezone }).map(([label, value]) => (
                                <div key={label} className="flex items-center justify-between gap-4 border-b sv-border pb-3 last:border-0 last:pb-0">
                                    <span className="text-xs sv-muted">{label}</span><span className="max-w-[60%] truncate text-xs font-medium sv-text">{value || 'Not configured'}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-2xl border sv-border bg-[var(--sv-surface)] p-5">
                        <div className="flex items-center gap-2"><Activity size={17} className="sv-accent" /><h3 className="text-sm font-semibold sv-text">Market data freshness</h3></div>
                        <div className="mt-5 space-y-4">
                            <div><p className="text-xs sv-muted">Game market catalogue</p><p className="mt-1 text-sm font-medium sv-text">{timeLabel(stats.market_updated_at)}</p></div>
                            <div><p className="text-xs sv-muted">Steam Community Market</p><p className="mt-1 text-sm font-medium sv-text">{timeLabel(stats.steam_market_updated_at)}</p></div>
                        </div>
                    </div>
                    <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-5">
                        <div className="flex items-center gap-2 text-amber-300"><ShieldCheck size={17} /><h3 className="text-sm font-semibold">Admin access & data integrity</h3></div>
                        <p className="mt-3 text-xs leading-6 sv-muted">This area is restricted to email addresses explicitly listed in SKINBUDDY_ADMIN_EMAILS. Sensitive credentials, raw logs and personal account data are intentionally not exposed on this overview.</p>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
