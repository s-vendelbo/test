import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import { ArrowLeft, Eye, EyeOff, Medal, ShieldCheck, Trophy, Users } from 'lucide-react';

function RankMark({ rank }) {
    if (rank === 1) return <Trophy size={17} className="text-amber-400" />;
    if (rank === 2) return <Medal size={17} className="sv-muted" />;
    if (rank === 3) return <Medal size={17} className="text-orange-400" />;
    return <span className="text-xs font-semibold tabular-nums sv-muted">#{rank}</span>;
}

export default function Index({ leaderboard, privacy, participantCount }) {
    const { formatMoney } = useCurrency('DKK');
    const participants = leaderboard?.data ?? [];
    const totalParticipants = participantCount ?? leaderboard?.total ?? participants.length;
    const currentPage = Number(leaderboard?.current_page || 1);
    const perPage = Number(leaderboard?.per_page || participants.length || 1);

    const updatePrivacy = (optIn) => {
        router.patch('/steam-community/leaderboard/privacy', { opt_in: optIn }, { preserveScroll: true });
    };

    return (
        <AppLayout title="Community leaderboard">
            <Head title="Steam Community Leaderboard" />
            <div className="mx-auto max-w-[1400px] space-y-6 pb-10">
                <header className="flex flex-col justify-between gap-5 border-b sv-border pb-6 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] sv-accent">STEAM COMMUNITY</p>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight sv-text sm:text-4xl">Collection leaderboard</h1>
                        <p className="mt-2 max-w-xl text-sm leading-6 sv-muted">Compare public collection values from players who have chosen to participate.</p>
                    </div>
                    <Link href="/steam-community/dashboard" className="inline-flex items-center gap-2 text-xs font-semibold sv-muted transition hover:text-[var(--sv-accent)]"><ArrowLeft size={15} />Community dashboard</Link>
                </header>

                <section className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
                    <div className="sv-surface p-5 sm:p-6">
                        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                            <div className="flex items-start gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--sv-accent-soft)] sv-accent"><ShieldCheck size={19} /></span>
                                <div>
                                    <h2 className="text-sm font-semibold sv-text">Your leaderboard visibility</h2>
                                    <p className="mt-1 max-w-xl text-xs leading-5 sv-muted">{privacy?.opted_in ? 'Your Steam display name and collection totals are included in the public rankings.' : 'Your collection stays out of the rankings unless you choose to join.'}</p>
                                    {!privacy?.steam_connected && <p className="mt-2 text-xs text-amber-400">Connect your Steam account before joining.</p>}
                                </div>
                            </div>
                            <button type="button" onClick={() => updatePrivacy(!privacy?.opted_in)} disabled={!privacy?.steam_connected} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--sv-accent-strong)] px-4 py-3 text-xs font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
                                {privacy?.opted_in ? <EyeOff size={15} /> : <Eye size={15} />}{privacy?.opted_in ? 'Leave leaderboard' : 'Join leaderboard'}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="sv-surface flex flex-col justify-between p-4 sm:p-5">
                            <span className="flex items-center gap-2 text-xs sv-muted"><Users size={15} />Participants</span>
                            <strong className="mt-4 text-2xl font-semibold tracking-tight sv-text tabular-nums">{Number(totalParticipants).toLocaleString()}</strong>
                        </div>
                        <div className="sv-surface flex flex-col justify-between p-4 sm:p-5">
                            <span className="flex items-center gap-2 text-xs sv-muted"><ShieldCheck size={15} />Your status</span>
                            <strong className="mt-4 text-xl font-semibold tracking-tight sv-text">{privacy?.opted_in ? 'Participating' : 'Private'}</strong>
                        </div>
                    </div>
                </section>

                <section className="sv-surface overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b sv-border px-5 py-4 sm:px-6">
                        <div><h2 className="text-sm font-semibold sv-text">Top collections</h2><p className="mt-1 text-xs sv-muted">Ranked by current collection value.</p></div>
                        <span className="rounded-full border sv-border px-3 py-1 text-[10px] font-medium sv-muted">{Number(totalParticipants).toLocaleString()} players</span>
                    </div>

                    {participants.length === 0 ? (
                        <div className="px-6 py-16 text-center">
                            <Trophy size={28} className="mx-auto mb-3 sv-muted" />
                            <h3 className="text-sm font-semibold sv-text">No public collections yet</h3>
                            <p className="mx-auto mt-2 max-w-sm text-xs leading-5 sv-muted">Join the leaderboard to add your collection to the rankings.</p>
                        </div>
                    ) : (
                        <div className="divide-y sv-border">
                            {participants.map((player, index) => {
                                const rank = (currentPage - 1) * perPage + index + 1;
                                return (
                                    <div key={player.id} className={`flex flex-wrap items-center gap-4 px-5 py-4 transition sm:px-6 ${rank <= 3 ? 'bg-[var(--sv-accent-soft)]/40' : 'hover:bg-[var(--sv-surface-hover)]'}`}>
                                        <div className="flex w-9 shrink-0 items-center justify-center"><RankMark rank={rank} /></div>
                                        {player.steam_avatar ? (
                                            <img src={player.steam_avatar} alt="" className="h-11 w-11 shrink-0 rounded-full border sv-border object-cover" loading="lazy" />
                                        ) : (
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--sv-surface-hover)] text-sm font-semibold sv-muted">{(player.steam_name || player.name || '?').slice(0, 1).toUpperCase()}</div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold sv-text">{player.steam_name || player.name}</p>
                                            <p className="mt-1 text-xs sv-muted">{Number(player.unique_items || 0).toLocaleString()} unique entries <span className="mx-1.5 opacity-50">·</span> {Number(player.total_quantity || 0).toLocaleString()} items</p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <p className="text-sm font-semibold tabular-nums sv-text">{formatMoney(Number(player.collection_value_dkk || 0), 'DKK')}</p>
                                            <p className="mt-1 text-[10px] uppercase tracking-[0.12em] sv-muted">Collection value</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {leaderboard?.links?.length > 0 && (
                        <nav aria-label="Leaderboard pages" className="flex flex-wrap items-center justify-center gap-2 border-t sv-border p-4">
                            {leaderboard.links.map((link, index) => (
                                <button key={index} type="button" disabled={!link.url} onClick={() => link.url && router.visit(link.url)} className={`min-w-9 rounded-lg border px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-30 ${link.active ? 'border-[var(--sv-accent)] bg-[var(--sv-accent-soft)] sv-accent' : 'sv-border sv-text hover:bg-[var(--sv-surface-hover)]'}`}>
                                    {link.label.replace(/&laquo;|&raquo;/g, '').replace(/&amp;/g, '&')}
                                </button>
                            ))}
                        </nav>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
