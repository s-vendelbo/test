import React, { useEffect, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
    Users,
    Trophy,
    Wallet,
    Package,
    ArrowLeft,
} from 'lucide-react';

const formatPrice = (value, currency = 'DKK') => {
    return new Intl.NumberFormat('da-DK', {
        style: 'currency',
        currency,
        maximumFractionDigits: 2,
    }).format(Number(value || 0));
};


export default function Index({ game = 'cs2', users = [] }) {
    const { currency, formatConverted } = useCurrency();

    const [sortConfig, setSortConfig] = useState({
        key: 'inventory_value',
        direction: 'desc',
    });

    const handleSort = (key) => {
        setSortConfig((current) => ({
            key,
            direction: current.key === key
                ? (current.direction === 'asc' ? 'desc' : 'asc')
                : (key === 'player' || key === 'rank' ? 'asc' : 'desc'),
        }));
    };

    const getSortValue = (user) => {
        switch (sortConfig.key) {
            case 'rank':
                return users.indexOf(user);
            case 'player':
                return user.name || '';
            case 'skins':
                return Number(user.total_skins || 0);
            case 'inventory_value':
                return Number(user.inventory_value || 0);
            case '1d':
                return user.progress?.[1]?.change ?? null;
            case '7d':
                return user.progress?.[7]?.change ?? null;
            case '30d':
                return user.progress?.[30]?.change ?? null;
            default:
                return 0;
        }
    };

    const sortedUsers = [...users].sort((a, b) => {
        const aValue = getSortValue(a);
        const bValue = getSortValue(b);

        if (aValue === null) return 1;
        if (bValue === null) return -1;

        const comparison = typeof aValue === 'string'
            ? aValue.localeCompare(bValue, undefined, { sensitivity: 'base' })
            : aValue - bValue;

        return sortConfig.direction === 'asc'
            ? comparison
            : -comparison;
    });

    const sortIndicator = (key) =>
        sortConfig.key === key
            ? (sortConfig.direction === 'asc' ? '↑' : '↓')
            : '↕';


    const totalValue = users.reduce(
        (sum, user) => sum + Number(user.inventory_value || 0),
        0
    );

    const totalSkins = users.reduce(
        (sum, user) => sum + Number(user.total_skins || 0),
        0
    );

    const renderProgress = (stat) => {
        if (!stat) {
            return <span className="text-zinc-600">—</span>;
        }

        const positive = stat.change > 0;
        const negative = stat.change < 0;

        return (
            <div className={`font-medium ${
                positive
                    ? 'text-emerald-400'
                    : negative
                        ? 'text-red-400'
                        : 'text-zinc-400'
            }`}>
                <p>
                    {positive ? '+' : ''}
                    {formatConverted(stat.change)}
                </p>
                <p className="mt-1 text-[11px] opacity-70">
                    {stat.percentage !== null
                        ? `${stat.percentage > 0 ? '+' : ''}${stat.percentage}%`
                        : 'N/A'}
                </p>
            </div>
        );
    };

    return (
        <AppLayout title="Community Leaderboard">
            <Head title="Community Leaderboard" />

            <div className="sb-community-leaderboard mx-auto max-w-[1600px] px-5 py-8 lg:px-10">

                <div className="mb-8">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                        SkinBuddy
                    </p>
                    <h1 className="text-3xl font-semibold tracking-tight text-white">
                        Community Leaderboard
                    </h1>
                    <p className="mt-2 text-sm text-zinc-500">
                        Discover the biggest CS2 skin collections in the community.
                    </p>
                </div>

                <div className="mb-6 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/10 bg-[#101713] p-5">
                        <Users className="mb-3 text-emerald-400" />
                        <p className="text-sm text-zinc-500">Community members</p>
                        <p className="mt-2 text-2xl font-semibold text-white">
                            {users.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[#101713] p-5">
                        <Wallet className="mb-3 text-emerald-400" />
                        <p className="text-sm text-zinc-500">Combined inventory value</p>
                        <p className="mt-2 text-2xl font-semibold text-white">
                            {formatConverted(totalValue)}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[#101713] p-5">
                        <Package className="mb-3 text-emerald-400" />
                        <p className="text-sm text-zinc-500">Total skins</p>
                        <p className="mt-2 text-2xl font-semibold text-white">
                            {totalSkins.toLocaleString('da-DK')}
                        </p>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101713]">
                    <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
                        <Trophy className="text-emerald-400" />
                        <h2 className="font-semibold text-white">Top collectors</h2>
                    </div>

                    {users.length === 0 ? (
                        <div className="px-5 py-16 text-center text-zinc-500">
                            No community members found yet.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                                                <thead className="border-b border-white/10 text-xs uppercase text-zinc-500">
                                    <tr>
                                        <th className="px-5 py-4">
                                            <button onClick={() => handleSort('rank')} className="hover:text-emerald-400">Rank {sortIndicator('rank')}</button>
                                        </th>
                                        <th className="px-5 py-4">
                                            <button onClick={() => handleSort('player')} className="hover:text-emerald-400">Player {sortIndicator('player')}</button>
                                        </th>
                                        <th className="px-5 py-4 text-right">
                                            <button onClick={() => handleSort('skins')} className="hover:text-emerald-400">Skins {sortIndicator('skins')}</button>
                                        </th>
                                        <th className="px-5 py-4 text-right">
                                            <button onClick={() => handleSort('inventory_value')} className="hover:text-emerald-400">Inventory value ({currency}) {sortIndicator('inventory_value')}</button>
                                        </th>
                                        <th className="px-5 py-4 text-right">
                                            <button onClick={() => handleSort('1d')} className="hover:text-emerald-400">1D {sortIndicator('1d')}</button>
                                        </th>
                                        <th className="px-5 py-4 text-right">
                                            <button onClick={() => handleSort('7d')} className="hover:text-emerald-400">7D {sortIndicator('7d')}</button>
                                        </th>
                                        <th className="px-5 py-4 text-right">
                                            <button onClick={() => handleSort('30d')} className="hover:text-emerald-400">30D {sortIndicator('30d')}</button>
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {sortedUsers.map((user, index) => (
                                        <tr
                                            key={user.id}
                                            className="border-b border-white/5 transition hover:bg-white/[0.03]"
                                        >
                                            <td className="px-5 py-4 font-semibold text-emerald-400">
                                                #{index + 1}
                                            </td>

                                            <td className="px-5 py-4 font-medium">
                                                <Link
                                                    href={`/${game}/community/${user.id}`}
                                                    className="text-white transition hover:text-emerald-400"
                                                >
                                                    {user.name}
                                                </Link>
                                            </td>

                                            <td className="px-5 py-4 text-right text-zinc-400">
                                                {Number(user.total_skins).toLocaleString('da-DK')}
                                            </td>

                                            <td className="px-5 py-4 text-right font-semibold text-white">
                                                {formatConverted(user.inventory_value)}
                                            </td>

                                            {[1, 7, 30].map((days) => (
                                                <td
                                                    key={days}
                                                    className="whitespace-nowrap px-5 py-4 text-right"
                                                >
                                                    {renderProgress(user.progress?.[days])}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="mt-8">
                    <Link
                        href={`/${game}/dashboard`}
                        className="inline-flex items-center gap-2 text-sm text-emerald-400 hover:text-emerald-300"
                    >
                        <ArrowLeft size={16} />
                        Back to dashboard
                    </Link>
                </div>

            </div>
        </AppLayout>
    );
}
