import React, { useEffect, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '../Layouts/AppLayout';
import { getAppSettings } from '@/lib/appSettings';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    Activity,
    ArrowDownRight,
    ArrowUpRight,
    BarChart3,
    Boxes,
    Clock3,
    PackageSearch,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';

const originalMoney = (value, currency) => {
    try {
        const precision = getAppSettings().decimals === '0' ? 0 : 2;

        return new Intl.NumberFormat('da-DK', {
            style: 'currency',
            currency: currency || 'DKK',
            minimumFractionDigits: precision,
            maximumFractionDigits: precision,
        }).format(Number(value || 0));
    } catch {
        return `${number(value)} ${currency || ''}`;
    }
};

const number = (value) =>
    Number(value || 0).toLocaleString('da-DK');

const dateLabel = (value) =>
    new Date(`${value}T12:00:00`).toLocaleDateString('da-DK', {
        day: '2-digit',
        month: 'short',
    });


function MetricCard({ icon: Icon, label, value, description, color = 'emerald' }) {
    const colors = {
        emerald: 'bg-[var(--sv-accent-soft)] text-[var(--sv-accent)]',
        blue: 'bg-[var(--sv-accent-soft)] text-[var(--sv-accent)]',
        violet: 'bg-[var(--sv-accent-soft)] text-[var(--sv-accent)]',
        amber: 'bg-[var(--sv-accent-soft)] text-[var(--sv-accent)]',
    };

    return (
        <div className="rounded-2xl border border-white/[0.07] bg-[#111916] p-5">
            <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">{label}</p>
                <div className={`rounded-xl p-2.5 ${colors[color]}`}>
                    <Icon size={19} />
                </div>
            </div>
            <p className="mt-5 text-2xl font-semibold tracking-tight text-white">
                {value}
            </p>
            <p className="mt-2 text-xs text-gray-500">{description}</p>
        </div>
    );
}

function SectionHeading({ title, description, link }) {
    return (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
                <h2 className="text-sm font-semibold text-white">{title}</h2>
                <p className="mt-1 text-xs text-gray-500">{description}</p>
            </div>
            {link && (
                <Link
                    href={link.href}
                    className="text-xs sv-accent transition hover:opacity-80"
                >
                    {link.label} →
                </Link>
            )}
        </div>
    );
}

function MovementTable({ items, type, formatMoney, game }) {
    const isGainer = type === 'gainers';
    const Icon = isGainer ? TrendingUp : TrendingDown;

    return (
        <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111916]">
            {items.length > 0 ? (
                <div className="divide-y divide-white/[0.05]">
                    {items.map((item, index) => {
                        const encodedName = encodeURIComponent(item.name);

                        const skinportUrl =
                            `https://skinport.com/market?search=${encodedName}`;

                        const steamUrl =
                            `https://steamcommunity.com/market/listings/730/${encodedName}`;

                        return (
                            <div
                                key={item.id}
                                className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-emerald-500/[0.05]"
                            >
                                <span className="w-5 shrink-0 text-xs text-gray-600">
                                    {String(index + 1).padStart(2, '0')}
                                </span>

                                {item.image_url ? (
                                    <img
                                        src={item.image_url}
                                        alt=""
                                        className="h-11 w-14 shrink-0 rounded-lg bg-white/[0.04] object-contain"
                                    />
                                ) : (
                                    <div className="h-11 w-14 shrink-0 rounded-lg bg-white/[0.04]" />
                                )}

                                <div className="min-w-0 flex-1">
                                    <Link
                                        href={`/${game}/market/${item.id}`}
                                        className="truncate text-xs font-medium text-gray-200 hover:text-emerald-400"
                                    >
                                        {item.name}
                                    </Link>

                                    <p className="mt-1 text-[10px] text-gray-500">
                                        {item.exterior || 'Unknown exterior'}
                                    </p>

                                    <div className="mt-2 flex flex-wrap gap-3 text-[10px]">
                                        <a
                                            href={skinportUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-emerald-400 hover:text-emerald-300"
                                        >
                                            Skinport ↗
                                        </a>

                                        <a
                                            href={steamUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-sky-400 hover:text-sky-300"
                                        >
                                            Steam ↗
                                        </a>
                                    </div>
                                </div>

                                <div className="shrink-0 text-right">
                                    <p className="text-xs font-semibold text-white">
                                        {item.current_price_dkk !== null &&
                                        item.current_price_dkk !== undefined
                                            ? formatMoney(item.current_price_dkk)
                                            : formatMoney(item.current_price, item.currency)}
                                    </p>

                                    {item.current_price_dkk !== null &&
                                        item.current_price_dkk !== undefined &&
                                        item.currency !== 'DKK' && (
                                            <p className="mt-1 text-[10px] text-gray-500">
                                                {originalMoney(item.current_price, item.currency)}
                                            </p>
                                        )}

                                    {item.previous_price_dkk !== null &&
                                        item.previous_price_dkk !== undefined && (
                                            <p className="mt-1 text-[10px] text-gray-500">
                                                Previous: {formatMoney(item.previous_price_dkk)}
                                            </p>
                                        )}

                                    <p className={`mt-1 flex items-center justify-end gap-1 text-[11px] font-semibold ${
                                        isGainer ? 'text-emerald-400' : 'text-red-400'
                                    }`}>
                                        <Icon size={12} />
                                        {item.change_percent > 0 ? '+' : ''}
                                        {Number(item.change_percent).toFixed(2)}%
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">
                    <Icon size={25} className="text-gray-600" />
                    <p className="mt-3 text-sm text-gray-400">
                        Not enough historical data yet
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-gray-600">
                        Price movements will appear when historical snapshots are available.
                    </p>
                </div>
            )}
        </div>
    );
}

export default function Analytics({
    game = 'cs2',
    overview = {},
    history = [],
    gainers = [],
    losers = [],
    most_available = [],
    period = 7,
}) {
    const { formatMoney, currency } = useCurrency();

    const periods = [
        { value: 1, label: '24H' },
        { value: 7, label: '7D' },
        { value: 30, label: '30D' },
    ];

    const selectPeriod = (days) => {
        router.get(
            `/${game}/analytics`,
            { period: days },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const latestUpdate = overview.latest_update
        ? new Date(overview.latest_update).toLocaleString('da-DK')
        : 'No update recorded';

    return (
        <>
            <Head title="Market Insights" />

            <AppLayout title="Market Insights">
                <div className="sb-analytics space-y-8">

                    <section className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] sv-accent">
                                Global {game.toUpperCase()} market
                            </p>
                            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                                Market Insights
                            </h1>
                            <p className="mt-2 max-w-2xl text-sm text-gray-500">
                                Explore global {game.toUpperCase()} prices, recorded market movements and reported listing supply.
                            </p>
                        </div>

                        <Link
                            href={`/${game}/market`}
                            className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-2.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-400/10"
                        >
                            Explore market →
                        </Link>
                    </section>

                    <section>
                        <SectionHeading
                            title="Market overview"
                            description="Current figures from the available market catalogue"
                        />

                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                            <MetricCard
                                icon={Boxes}
                                label="Catalogue items"
                                value={number(overview.total_items)}
                                description="Tracked market catalogue entries"
                            />
                            <MetricCard
                                icon={PackageSearch}
                                label="Items with prices"
                                value={number(overview.priced_items)}
                                description="Catalogue entries with a valid price"
                                color="blue"
                            />
                            <MetricCard
                                icon={Activity}
                                label="Average listed price"
                                value={
                                    overview.average_price !== null &&
                                    overview.average_price !== undefined
                                        ? formatMoney(overview.average_price)
                                        : 'Unavailable'
                                }
                                description={`${number(overview.converted_priced_items)} converted to ${currency} · ${number(overview.unconverted_priced_items)} unavailable`}
                                color="violet"
                            />
                            <MetricCard
                                icon={TrendingUp}
                                label="Available supply"
                                value={number(overview.total_supply)}
                                description="Combined reported listing quantity"
                                color="amber"
                            />
                            <MetricCard
                                icon={Clock3}
                                label="Fresh prices"
                                value={number(overview.fresh_priced_items)}
                                description={`${number(overview.fresh_price_coverage_percent)}% of priced items updated within 24 hours · ${number(overview.stale_priced_items)} aging or stale`}
                                color="blue"
                            />
                        </div>
                    </section>

                    <section className="sb-analytics-chart rounded-2xl border sv-border sv-surface p-5 sm:p-6">
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <h2 className="font-semibold text-white">
                                    Market price trend
                                </h2>
                                <p className="mt-1 text-xs text-gray-500">
                                    Daily average listed price across tracked items · {currency}
                                </p>
                            </div>

                            <span className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[10px] text-gray-400">
                                30-day history
                            </span>
                        </div>

                        {history.length > 0 ? (
                            <div className="h-72 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart
                                        data={history}
                                        margin={{ top: 10, right: 8, left: 8, bottom: 0 }}
                                    >
                                        <defs>
                                            <linearGradient id="marketGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="var(--sv-accent)" stopOpacity={0.25} />
                                                <stop offset="95%" stopColor="var(--sv-accent)" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>

                                        <CartesianGrid stroke="var(--sv-chart-grid)" strokeDasharray="3 5" vertical={false} />
                                        <XAxis
                                            dataKey="date"
                                            tickFormatter={dateLabel}
                                            stroke="var(--sv-muted)"
                                            tick={{ fill: 'var(--sv-muted)', fontSize: 11 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            tickFormatter={(value) => formatMoney(value)}
                                            stroke="var(--sv-muted)"
                                            tick={{ fill: 'var(--sv-muted)', fontSize: 11 }}
                                            axisLine={false}
                                            tickLine={false}
                                            width={85}
                                        />
                                        <Tooltip
                                            labelFormatter={dateLabel}
                                            formatter={(value, name) => [
                                                name === 'average_price'
                                                    ? formatMoney(value)
                                                    : number(value),
                                                name === 'average_price'
                                                    ? 'Average listed price'
                                                    : 'Tracked items',
                                            ]}
                                            contentStyle={{
                                                background: 'var(--sv-surface)',
                                                border: '1px solid var(--sv-border-strong)',
                                                borderRadius: 12,
                                                color: 'var(--sv-text)',
                                            }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="average_price"
                                            name="average_price"
                                            stroke="var(--sv-accent)"
                                            strokeWidth={2.5}
                                            fill="url(#marketGradient)"
                                            activeDot={{ r: 5, fill: 'var(--sv-accent)', stroke: 'var(--sv-surface)', strokeWidth: 2 }}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="flex min-h-56 flex-col items-center justify-center text-center">
                                <BarChart3 size={28} className="sv-muted" />
                                <p className="mt-3 text-sm sv-text">
                                    Building market history
                                </p>
                                <p className="mt-1 max-w-md text-xs leading-5 sv-muted">
                                    Historical catalogue snapshots will appear here as the daily market sync runs.
                                </p>
                            </div>
                        )}

                        <p className="mt-4 text-[10px] text-gray-600">
                            The average is calculated from tracked catalogue entries, not total market sales.
                        </p>
                    </section>

                    <section>
                        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                            <div>
                                <h2 className="text-sm font-semibold text-white">
                                    Biggest price movements
                                </h2>
                                <p className="mt-1 text-xs text-gray-500">
                                    Current listing prices compared with historical snapshots
                                </p>
                            </div>

                            <div className="flex rounded-xl border border-white/[0.08] bg-black/20 p-1">
                                {periods.map((item) => (
                                    <button
                                        key={item.value}
                                        type="button"
                                        aria-pressed={Number(period) === item.value}
                                        onClick={() => selectPeriod(item.value)}
                                        className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                                            Number(period) === item.value
                                                ? 'bg-[var(--sv-accent-strong)] text-[#07120f]'
                                                : 'text-gray-400 hover:text-white'
                                        }`}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid gap-5 xl:grid-cols-2">
                            <div>
                                <div className="mb-3 flex items-center gap-2">
                                    <ArrowUpRight size={17} className="text-emerald-400" />
                                    <h3 className="text-sm font-medium text-gray-200">
                                        Top gainers
                                    </h3>
                                </div>
                                <MovementTable
                                    items={gainers}
                                    type="gainers"
                                    formatMoney={formatMoney}
                                    game={game}
                                />
                            </div>

                            <div>
                                <div className="mb-3 flex items-center gap-2">
                                    <ArrowDownRight size={17} className="text-red-400" />
                                    <h3 className="text-sm font-medium text-gray-200">
                                        Top losers
                                    </h3>
                                </div>
                                <MovementTable
                                    items={losers}
                                    type="losers"
                                    formatMoney={formatMoney}
                                    game={game}
                                />
                            </div>
                        </div>
                    </section>

                    <section>
                        <SectionHeading
                            title="Highest available supply"
                            description="Skins with the largest reported listing quantities"
                            link={{ href: `/${game}/market`, label: 'Browse all skins' }}
                        />

                        <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111916]">
                            {most_available.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[550px] text-left">
                                        <thead>
                                            <tr className="border-b border-white/[0.05] text-[10px] uppercase tracking-wider text-gray-500">
                                                <th className="px-5 py-4 font-medium">Skin</th>
                                                <th className="px-5 py-4 font-medium">Exterior</th>
                                                <th className="px-5 py-4 text-right font-medium">Price</th>
                                                <th className="px-5 py-4 text-right font-medium">Supply</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {most_available.map((item, index) => (
                                                <tr
                                                    key={item.id}
                                                    className="border-b border-white/[0.04] last:border-0 transition hover:bg-white/[0.02]"
                                                >
                                                    <td className="px-5 py-3">
                                                        <div className="flex items-center gap-3">
                                                            <span className="w-5 text-xs text-gray-600">
                                                                {index + 1}
                                                            </span>
                                                            {item.image_url ? (
                                                                <img
                                                                    src={item.image_url}
                                                                    alt=""
                                                                    loading="lazy"
                                                                    decoding="async"
                                                                    className="h-10 w-12 rounded-lg bg-white/[0.04] object-contain"
                                                                />
                                                            ) : (
                                                                <div className="h-10 w-12 rounded-lg bg-white/[0.04]" />
                                                            )}
                                                            <span className="max-w-xs truncate text-xs font-medium text-gray-200">
                                                                {item.name}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-5 py-3 text-xs text-gray-400">
                                                        {item.exterior || '—'}
                                                    </td>
                                                    <td className="px-5 py-3 text-right">
                                                        <p className="text-xs font-semibold text-white">
                                                            {item.price_dkk !== null &&
                                                            item.price_dkk !== undefined
                                                                ? formatMoney(item.price_dkk)
                                                                : formatMoney(item.price, item.currency)}
                                                        </p>

                                                        {item.price_dkk !== null &&
                                                            item.price_dkk !== undefined &&
                                                            item.currency !== 'DKK' && (
                                                                <p className="mt-1 text-[10px] text-gray-500">
                                                                    {originalMoney(item.price, item.currency)}
                                                                </p>
                                                            )}
                                                    </td>
                                                    <td className="px-5 py-3 text-right text-xs font-semibold text-emerald-400">
                                                        {number(item.quantity)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="p-10 text-center text-sm text-gray-500">
                                    No listing quantity data available yet.
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-300">
                                Latest catalogue update
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                                {latestUpdate}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Clock3 size={15} className="text-emerald-400" />
                            Global catalogue refreshes daily
                        </div>
                    </section>

                </div>
            </AppLayout>
        </>
    );
}