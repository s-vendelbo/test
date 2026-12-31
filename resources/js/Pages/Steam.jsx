import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { confirmAction } from '@/lib/appSettings';
import {
    ArrowLeft,
    CheckCircle2,
    ExternalLink,
    RefreshCw,
    Unplug,
    Gamepad2,
} from 'lucide-react';

export default function Steam({ steamAccount, flash = {} }) {
    const connected = steamAccount?.connected;

    return (
        <AppLayout title="Steam Integration">
            <Head title="Steam Integration" />

            <div className="sb-steam-page relative min-h-screen overflow-hidden px-4 py-8 text-zinc-100 sm:px-8 sm:py-10">
    <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-emerald-500/[0.06] blur-[120px]" />
    <div className="pointer-events-none absolute -right-40 top-[500px] h-96 w-96 rounded-full bg-purple-500/[0.06] blur-[120px]" />

    <div className="relative mx-auto max-w-6xl">

                    <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
                    <Link
                        href="/steam-community/dashboard"
                        className="inline-flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-xs font-medium text-zinc-400 transition hover:border-violet-400/25 hover:bg-violet-500/[0.06] hover:text-violet-300"
                    >
                        <ArrowLeft size={15} />
                        Back to Steam overview
                    </Link>
                    <Link href="/steam-community/portfolio" className="inline-flex items-center gap-2 rounded-xl border sv-border bg-[var(--sv-accent-soft)] px-4 py-2.5 text-xs font-semibold sv-accent transition hover:border-[var(--sv-accent)]">
                        Open Steam inventory <ExternalLink size={13} />
                    </Link>
                    </div>

                    <div className="relative mb-8 overflow-hidden rounded-3xl border border-violet-400/[0.13] bg-gradient-to-br from-[#1b1b30] via-[#131625] to-[#10121e] p-6 shadow-xl shadow-violet-950/10 sm:p-8">
                        <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full bg-violet-500/[0.10] blur-[80px]" />
                        <div className="relative">
                        <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">
                            External integrations
                        </div>

                        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                            Steam integration<span className="text-violet-400">.</span>
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
                            Connect Steam and sync supported game inventories here. Your Steam Community inventory has its own workspace.
                        </p>
                        </div>
                    </div>

                    {flash.success && (
                        <div className="mb-5 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.07] px-5 py-4 text-sm text-emerald-200 shadow-lg shadow-emerald-950/10">
                            {flash.success}
                        </div>
                    )}

                    {flash.error && (
                        <div className="mb-5 rounded-2xl border border-rose-400/20 bg-rose-400/[0.07] px-5 py-4 text-sm text-rose-200 shadow-lg shadow-rose-950/10">
                            {flash.error}
                        </div>
                    )}

                    <section className="relative overflow-hidden rounded-3xl border border-emerald-400/[0.13] bg-gradient-to-br from-[#172321] via-[#111a1b] to-[#111321] p-6 shadow-xl shadow-emerald-950/10 sm:p-8">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-400 shadow-lg shadow-emerald-950/20">
                                    <Gamepad2 size={27} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-semibold text-white">
                                        Steam account
                                    </h2>
                                    <p className="mt-1 text-xs text-zinc-500">
                                        Linked Steam identity · account-wide access
                                    </p>
                                </div>
                            </div>

                            <div className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-bold uppercase tracking-wider ${
    connected
        ? 'border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300'
        : 'border-zinc-400/15 bg-zinc-400/[0.06] text-zinc-400'
}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${
        connected ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-zinc-500'
    }`} />
                                {connected ? 'Connected' : 'Not connected'}
                            </div>
                        </div>

                        <div className="my-7 border-t border-white/[0.06]" />

                        {connected ? (
                            <div>
                                <div className="flex flex-wrap items-center gap-4">
                                    {steamAccount.avatar ? (
                                        <img
                                            src={steamAccount.avatar}
                                            alt="Steam avatar"
                                            className="h-16 w-16 rounded-2xl border border-emerald-400/20 object-cover shadow-lg shadow-black/20"
                                        />
                                    ) : (
                                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04] text-xl font-bold text-zinc-500">?</div>
                                    )}

                                    <div>
                                        <div className="text-base font-semibold text-white">
                                            {steamAccount.name || 'Steam user'}
                                        </div>

                                        <div className="mt-1 text-xs text-zinc-500">
                                            SteamID64: {steamAccount.steam_id}
                                        </div>

                                        <a
                                            href={steamAccount.profile_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300"
                                        >
                                            View Steam profile
                                            <ExternalLink size={12} />
                                        </a>
                                    </div>
                                </div>

                                <div className="mt-7 rounded-2xl border border-emerald-400/[0.10] bg-black/20 p-5 shadow-inner shadow-black/20">
                                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                                        <CheckCircle2 size={15} className="text-emerald-400" />
                                        Steam account linked
                                    </div>

                                    <p className="mt-2 text-xs leading-5 text-zinc-500">
                                        Your Steam identity is connected. Inventory importing requires the selected game inventory to be publicly visible.
                                    </p>

                                    <p className="mt-2 text-[10px] text-zinc-600">
                                        Last sync: {steamAccount.synced_at || 'Not synced yet'}
                                    </p>
                                </div>

                                <div className="mt-6 flex flex-wrap gap-3">
                                    <button
                                        onClick={() => router.post('/steam/sync')}
                                        className="group flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-gradient-to-r from-emerald-400 to-emerald-300 px-5 py-3 text-xs font-bold text-[#07120e] shadow-lg shadow-emerald-950/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-emerald-400/20"
                                    >
                                        <RefreshCw size={15} />
                                        Sync CS2 inventory
                                    </button>
                                    <button
                                        onClick={() => router.post('/steam/sync', { game: 'rust' })}
                                        className="group flex items-center gap-2 rounded-xl border border-orange-400/20 bg-orange-400/[0.08] px-5 py-3 text-xs font-bold text-orange-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-400/40 hover:bg-orange-400/[0.15]"
                                    >
                                        <RefreshCw size={15} />
                                        Sync Rust inventory
                                    </button>

<button
    onClick={() => router.post('/steam/sync', { game: 'tf2' })}
    className="group flex items-center gap-2 rounded-xl border border-blue-400/20 bg-blue-400/[0.08] px-5 py-3 text-xs font-bold text-blue-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400/40 hover:bg-blue-400/[0.15]"
>
    <RefreshCw size={15} />
    Sync TF2 inventory
</button>
                                    <button
                                        onClick={() => router.post('/steam/community-sync')}
                                        disabled={!connected}
                                        className="flex items-center gap-2 rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-5 py-3 text-xs font-semibold sv-text transition hover:border-[var(--sv-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <RefreshCw size={15} />
                                        Sync Steam inventory
                                    </button>
                                    <button
                                        onClick={() => router.post('/steam/community-prices')}
                                        disabled={!connected}
                                        className="flex items-center gap-2 rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-5 py-3 text-xs font-semibold sv-text transition hover:border-[var(--sv-accent)] disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <RefreshCw size={15} />
                                        Update Steam prices
                                    </button>

                                    <button
    onClick={() => {
        if (confirmAction('Disconnect your Steam account? Existing portfolio items will be preserved.')) {
            router.delete('/steam/disconnect');
        }
    }}
    className="flex items-center gap-2 rounded-xl border border-red-400/15 bg-red-400/[0.04] px-5 py-3 text-xs font-semibold text-zinc-400 transition-all duration-200 hover:-translate-y-0.5 hover:border-red-400/40 hover:bg-red-400/[0.10] hover:text-red-300"
>
    <Unplug size={15} />
    Disconnect
</button>
                                </div>
                            </div>
                        ) : (
                            <div>
                                <p className="max-w-xl text-sm leading-6 text-zinc-400">
                                    Link your Steam account securely through Steam's official sign-in flow. SkinBuddy will receive your public Steam identity and use it to look up your CS2 inventory.
                                </p>

                                <a
                                    href="/steam/redirect"
                                    className="mt-6 inline-flex items-center gap-2 rounded-xl border border-emerald-300/30 bg-gradient-to-r from-emerald-400 to-emerald-300 px-5 py-3 text-xs font-bold text-[#07120e] shadow-lg shadow-emerald-950/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-emerald-400/20"
                                >
                                    <Gamepad2 size={16} />
                                    Connect with Steam
                                </a>
                            </div>
                        )}
                    </section>




                </div>
            </div>
        </AppLayout>
    );
}