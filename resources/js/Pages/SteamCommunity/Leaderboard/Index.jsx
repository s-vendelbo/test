import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import { Trophy, ShieldCheck, Eye, EyeOff, ArrowLeft, Users } from 'lucide-react';

export default function Index({ leaderboard, privacy, participantCount }) {
    const { formatMoney } = useCurrency('DKK');
    const participants = leaderboard?.data ?? [];

    const updatePrivacy = (optIn) => {
        router.patch('/steam-community/leaderboard/privacy', {
            opt_in: optIn,
        });
    };

    return (
        <AppLayout>
            <Head title="Steam Community Leaderboard" />

            <div className="space-y-6 p-4 sm:p-6">
                <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-indigo-500/10 p-3">
                        <Trophy className="h-7 w-7 text-indigo-400" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white">Steam Community Leaderboard</h1>
                        <p className="text-sm text-gray-400">Compare public Steam Community collections.</p>
                    </div>
                </div>

                <div className="rounded-xl border border-gray-700 bg-gray-800/60 p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <div className="flex items-center gap-2 text-white">
                                <ShieldCheck size={20} />
                                <h2 className="font-semibold">Leaderboard privacy</h2>
                            </div>
                            <p className="mt-1 text-sm text-gray-400">
                                Your collection is private unless you choose to participate.
                                Only your display name and collection statistics are shown.
                            </p>
                        </div>

                        <button
                            onClick={() => updatePrivacy(!privacy?.opted_in)}
                            disabled={!privacy?.steam_connected}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {privacy?.opted_in ? <EyeOff size={16} /> : <Eye size={16} />}
                            {privacy?.opted_in ? 'Leave leaderboard' : 'Join leaderboard'}
                        </button>
                    </div>

                    {!privacy?.steam_connected && (
                        <p className="mt-3 text-sm text-amber-400">
                            Connect your Steam account before joining the leaderboard.
                        </p>
                    )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-gray-700 bg-gray-800/60 p-5">
                        <div className="flex items-center gap-2 text-gray-400">
                            <Users size={18} /> Participants
                        </div>
                        <p className="mt-2 text-2xl font-bold text-white">
                            {participantCount ?? leaderboard?.total ?? 0}
                        </p>
                    </div>
                    <div className="rounded-xl border border-gray-700 bg-gray-800/60 p-5">
                        <div className="flex items-center gap-2 text-gray-400">
                            <ShieldCheck size={18} /> Your visibility
                        </div>
                        <p className="mt-2 text-2xl font-bold text-white">
                            {privacy?.opted_in ? 'Public' : 'Private'}
                        </p>
                    </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-gray-700 bg-gray-800/60">
                    <div className="border-b border-gray-700 p-5">
                        <h2 className="font-semibold text-white">Collection rankings</h2>
                    </div>

                    {participants.length === 0 ? (
                        <div className="p-10 text-center">
                            <Trophy className="mx-auto mb-3 h-10 w-10 text-gray-500" />
                            <p className="font-medium text-white">No participants yet</p>
                            <p className="mt-1 text-sm text-gray-400">
                                Join the leaderboard to be included in the rankings.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-700">
                            {participants.map((player, index) => (
                                <div key={player.id} className="flex flex-wrap items-center gap-4 p-4">
                                    <div className="w-8 text-center font-bold text-gray-400">
                                        {(leaderboard.current_page - 1) * leaderboard.per_page + index + 1}
                                    </div>

                                    {player.steam_avatar ? (
                                        <img
                                            src={player.steam_avatar}
                                            alt=""
                                            className="h-11 w-11 rounded-full"
                                        />
                                    ) : (
                                        <div className="h-11 w-11 rounded-full bg-gray-700" />
                                    )}

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-semibold text-white">
                                            {player.steam_name || player.name}
                                        </p>
                                        <p className="text-xs text-gray-400">
                                            {player.unique_items} unique entries · {player.total_quantity} items
                                        </p>
                                    </div>

                                    <div className="text-right">
                                        <p className="font-semibold text-indigo-300">
                                            {formatMoney(Number(player.collection_value_dkk || 0), 'DKK')}
                                        </p>
                                        <p className="text-xs text-gray-400">Collection value</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {leaderboard?.links?.length > 0 && (
                        <div className="flex flex-wrap justify-center gap-2 border-t border-gray-700 p-4">
                            {leaderboard.links.map((link, index) => (
                                <button
                                    key={index}
                                    disabled={!link.url}
                                    onClick={() => link.url && router.visit(link.url)}
                                    className={`rounded-lg px-3 py-2 text-sm ${
                                        link.active
                                            ? 'bg-indigo-600 text-white'
                                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                    } disabled:cursor-not-allowed disabled:opacity-40`}
                                >
                                    {link.label.replace(/&laquo;|&raquo;/g, '').replace(/&amp;/g, '&')}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <Link
                    href="/steam-community/dashboard"
                    className="inline-flex items-center gap-2 text-sm text-indigo-400 hover:text-indigo-300"
                >
                    <ArrowLeft size={16} /> Back to Dashboard
                </Link>
            </div>
        </AppLayout>
    );
}