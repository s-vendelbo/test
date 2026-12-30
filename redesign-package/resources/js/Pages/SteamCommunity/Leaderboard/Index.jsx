import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import { ArrowLeft, Eye, EyeOff, ShieldCheck, Trophy, Users } from 'lucide-react';

export default function Index({ leaderboard, privacy, participantCount }) {
    const { formatMoney } = useCurrency('DKK');
    const participants = leaderboard?.data ?? [];
    const totalParticipants = participantCount ?? leaderboard?.total ?? 0;

    const updatePrivacy = (optIn) => {
        router.patch('/steam-community/leaderboard/privacy', { opt_in: optIn }, {
            preserveScroll: true,
        });
    };

    return (
        <AppLayout>
            <Head title="Steam Community Leaderboard" />
            <main className="sb-page min-h-screen px-4 py-6 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-6xl space-y-6">
                    <header className="flex flex-col justify-between gap-5 border-b sv-border pb-6 sm:flex-row sm:items-end">
                        <div>
                            <p className="sb-eyebrow">Community / Rankings</p>
                            <h1 className="sb-heading mt-3 text-3xl font-semibold sm:text-4xl">Collection leaderboard</h1>
                            <p className="sb-copy mt-3 max-w-xl text-sm leading-6">See how public Steam collections compare by estimated market value. Only members who opt in appear here.</p>
                        </div>
                        <Link href="/steam-community/dashboard" className="inline-flex items-center gap-2 self-start text-sm font-medium sv-muted transition hover:sv-text sm:self-auto"><ArrowLeft size={15} /> Community overview</Link>
                    </header>

                    <section className="grid gap-3 sm:grid-cols-3">
                        <div className="sb-panel p-4 sm:p-5">
                            <div className="flex items-center gap-2 sb-copy text-xs"><Users size={15} /> Public participants</div>
                            <p className="sb-heading mt-3 text-3xl font-semibold tabular-nums">{Number(totalParticipants).toLocaleString('en-GB')}</p>
                            <p className="sb-copy mt-1 text-xs">Members who chose to be listed</p>
                        </div>
                        <div className="sb-panel p-4 sm:p-5">
                            <div className="flex items-center gap-2 sb-copy text-xs"><ShieldCheck size={15} /> Your listing</div>
                            <p className="sb-heading mt-3 text-2xl font-semibold">{privacy?.opted_in ? 'Visible' : 'Hidden'}</p>
                            <p className="sb-copy mt-1 text-xs">{privacy?.opted_in ? 'Your collection is included in rankings.' : 'Your collection is not shown publicly.'}</p>
                        </div>
                        <div className="sb-panel flex flex-col justify-between gap-4 p-4 sm:p-5">
                            <div><p className="text-xs font-medium sv-muted">Take part</p><p className="mt-2 text-sm font-semibold sv-text">{privacy?.opted_in ? 'You are on the leaderboard' : 'Keep your collection private or join'}</p></div>
                            <button type="button" onClick={() => updatePrivacy(!privacy?.opted_in)} disabled={!privacy?.steam_connected} className="sb-action inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40">
                                {privacy?.opted_in ? <EyeOff size={15} /> : <Eye size={15} />}
                                {privacy?.opted_in ? 'Leave leaderboard' : 'Join leaderboard'}
                            </button>
                            {!privacy?.steam_connected && <p className="sb-copy text-xs">Connect Steam before joining.</p>}
                        </div>
                    </section>

                    <section className="sb-panel overflow-hidden">
                        <div className="flex flex-wrap items-end justify-between gap-3 border-b sv-rule px-4 py-4 sm:px-5">
                            <div><p className="sb-eyebrow">Community standings</p><h2 className="sb-heading mt-1 text-lg font-semibold">Highest collection value</h2></div>
                            <p className="sb-copy text-xs">Estimated values · DKK</p>
                        </div>

                        {participants.length === 0 ? (
                            <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
                                <span className="sb-accent-surface rounded-2xl p-4"><Trophy size={25} className="sb-accent" /></span>
                                <h3 className="mt-4 font-semibold sv-text">No public collections yet</h3>
                                <p className="sb-copy mt-2 max-w-sm text-sm leading-6">When members opt in, their public collection values will appear here. Your own collection stays hidden until you join.</p>
                            </div>
                        ) : (
                            <>
                                <div className="hidden grid-cols-[64px_minmax(0,1fr)_130px_150px] gap-4 border-b sv-rule px-5 py-3 text-[10px] font-semibold uppercase tracking-wider sv-muted sm:grid">
                                    <span>Rank</span><span>Member</span><span className="text-right">Items</span><span className="text-right">Collection value</span>
                                </div>
                                <div className="divide-y sv-rule">
                                    {participants.map((player, index) => {
                                        const rank = (leaderboard.current_page - 1) * leaderboard.per_page + index + 1;
                                        return (
                                            <div key={player.id} className="grid grid-cols-[38px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 transition hover:bg-[var(--sv-surface-hover)] sm:grid-cols-[64px_minmax(0,1fr)_130px_150px] sm:gap-4 sm:px-5">
                                                <div className="sb-heading text-center text-sm font-semibold tabular-nums">{String(rank).padStart(2, '0')}</div>
                                                <div className="flex min-w-0 items-center gap-3">
                                                    {player.steam_avatar ? <img src={player.steam_avatar} alt="" className="h-10 w-10 shrink-0 rounded-full border sv-border object-cover" /> : <div className="sb-panel-soft h-10 w-10 shrink-0 rounded-full" />}
                                                    <div className="min-w-0"><p className="truncate text-sm font-semibold sv-text">{player.steam_name || player.name}</p><p className="sb-copy mt-1 text-xs">{Number(player.unique_items || 0).toLocaleString('en-GB')} unique items · {Number(player.total_quantity || 0).toLocaleString('en-GB')} total</p></div>
                                                </div>
                                                <div className="hidden text-right text-sm tabular-nums sv-muted sm:block">{Number(player.total_quantity || 0).toLocaleString('en-GB')}</div>
                                                <div className="text-right"><p className="text-sm font-semibold tabular-nums sv-text">{formatMoney(Number(player.collection_value_dkk || 0), 'DKK')}</p><p className="sb-copy mt-1 text-[10px]">Estimated value</p></div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}

                        {leaderboard?.links?.length > 0 && (
                            <nav aria-label="Leaderboard pages" className="flex flex-wrap justify-center gap-2 border-t sv-rule p-4">
                                {leaderboard.links.map((link, index) => (
                                    <button key={index} type="button" disabled={!link.url} onClick={() => link.url && router.visit(link.url)} className={`rounded-lg border px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-30 ${link.active ? 'sb-action border-transparent' : 'sv-border sv-text hover:bg-[var(--sv-surface-hover)]'}`}>
                                        {link.label.replace(/&laquo;|&raquo;/g, '').replace(/&amp;/g, '&')}
                                    </button>
                                ))}
                            </nav>
                        )}
                    </section>
                    <p className="sb-copy text-xs leading-5">Leaderboard values are estimates based on available collection pricing. They are useful for comparison, not guaranteed sale proceeds.</p>
                </div>
            </main>
        </AppLayout>
    );
}
