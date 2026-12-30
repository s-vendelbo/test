import React, { useEffect, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import { getAppSettings } from '@/lib/appSettings';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft, Package, ShieldCheck, Activity, Receipt,
    Gem, ChartNoAxesCombined, Sparkles, Tag
} from 'lucide-react';
import {
    ResponsiveContainer, AreaChart, Area,
    XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';


const money = (value, currency = 'DKK') => {
    if (value === null || value === undefined || value === '') return '—';

    const precision = getAppSettings().decimals === '0' ? 0 : 2;

    try {
        return new Intl.NumberFormat('da-DK', {
            style: 'currency',
            currency,
            minimumFractionDigits: precision,
            maximumFractionDigits: precision,
        }).format(Number(value));
    } catch {
        return `${Number(value).toFixed(precision)} ${currency}`;
    }
};


function Metric({ label, value, note, positive, negative }) {
    return (
        <div className="rounded-2xl border border-white/[0.09] bg-[#111321] p-5">
            <div className="text-xs text-zinc-500">{label}</div>
            <div className={`mt-3 text-2xl font-semibold ${
                positive ? 'text-emerald-400'
                    : negative ? 'text-red-400'
                    : 'text-white'
            }`}>
                {value}
            </div>
            {note && <div className="mt-2 text-[11px] text-zinc-500">{note}</div>}
        </div>
    );
}

function Detail({ label, value }) {
    return (
        <div className="flex justify-between gap-3 border-b border-white/[0.045] pb-3">
            <span className="text-[11px] text-zinc-500">{label}</span>
            <span className="text-right text-[11px] text-zinc-200">
                {value === null || value === undefined || value === '' ? 'â€”' : value}
            </span>
        </div>
    );
}

function getWear(floatValue) {
    const value = Number(floatValue);

    if (!Number.isFinite(value) || value < 0 || value > 1) return null;

    if (value < 0.07) return 'Factory New';
    if (value < 0.15) return 'Minimal Wear';
    if (value < 0.38) return 'Field-Tested';
    if (value < 0.45) return 'Well-Worn';
    return 'Battle-Scarred';
}


function CollectionSection({ title, items, icon: Icon }) {
    const entries = Array.isArray(items) ? items : [];

    const groupedEntries = Object.values(
        entries.reduce((groups, item, index) => {
            const name = typeof item === 'string'
                ? item
                : item.name || item.market_hash_name || item.type || `Item ${index + 1}`;

            const image = typeof item === 'object'
                ? item.image_url || item.image || item.icon_url || null
                : null;

            const wear = typeof item === 'object' ? item.wear ?? null : null;
            const slot = typeof item === 'object' ? item.slot ?? null : null;

            const key = `${name}|${wear ?? ''}|${slot ?? ''}`;

            if (!groups[key]) {
                groups[key] = {
                    name,
                    image,
                    wear,
                    slot,
                    quantity: 0,
                };
            }

            groups[key].quantity += 1;

            return groups;
        }, {})
    );

    return (
        <section className="rounded-2xl border border-white/[0.09] bg-[#111321] p-5">
            <div className="mb-4 flex items-center gap-2">
                <Icon size={17} className="text-violet-300" />
                <h2 className="text-sm font-semibold">{title}</h2>
                <span className="ml-auto rounded-md bg-white/[0.05] px-2 py-1 text-[10px] text-zinc-500">
                    {entries.length}
                </span>
            </div>

            {groupedEntries.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {groupedEntries.map((item, index) => (
                        <div
                            key={`${item.name}-${index}`}
                            className="flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.05] bg-[#0b0d18]/70 p-3"
                        >
                            {item.image ? (
                                <img
                                    src={item.image}
                                    alt={item.name}
                                    className="h-12 w-12 rounded-lg object-contain"
                                />
                            ) : (
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white/[0.04]">
                                    <Gem size={19} className="text-zinc-400" />
                                </div>
                            )}

                            <div className="min-w-0 flex-1">
                                <div className="truncate text-xs font-medium text-zinc-200">
                                    {item.name}
                                </div>

                                {item.wear !== null && (
                                    <div className="mt-1 text-[10px] text-zinc-500">
                                        Wear: {item.wear}
                                    </div>
                                )}

                                {item.slot !== null && (
                                    <div className="mt-1 text-[10px] text-zinc-500">
                                        Slot: {item.slot}
                                    </div>
                                )}
                            </div>

                            {item.quantity > 1 && (
                                <span className="shrink-0 rounded-md bg-emerald-400/10 px-2 py-1 text-[10px] font-bold text-emerald-300">
                                    Ã—{item.quantity}
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <p className="py-5 text-center text-xs text-zinc-400">
                    No {title.toLowerCase()} recorded for this skin.
                </p>
            )}
        </section>
    );
}


export default function Show({

    skin,
    transactions = [],
    priceHistory = [],
    performance = {},
}) {
    const { formatMoney, currency } = useCurrency();

    const {
        data,
    setData,
    patch,
    processing,
    errors,
    recentlySuccessful,
} = useForm({
    notes: skin.notes ?? '',
});

const saveNotes = (event) => {
    event.preventDefault();
    patch(`/skins/${skin.id}`);
};

    const profit = performance.profit;
    const positive = profit !== null && Number(profit) >= 0;
    const floatValue = skin.float_value === null || skin.float_value === undefined
        ? null
        : Number(skin.float_value);
    const wear = floatValue !== null ? getWear(floatValue) : null;
    const stickers = skin.stickers || [];
    const charms = skin.charms || [];

    return (
        <>
            <Head title={`${skin.market_hash_name} - SkinBuddy`} />

            <div className="min-h-screen bg-transparent text-zinc-100">
                <header className="border-b border-white/[0.075] bg-[#0b0d18]">
                    <div className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between px-5 sm:px-8">
                        <Link href="/" className="flex items-center gap-2 text-sm font-bold">
                            <Gem className="text-violet-300" size={21} />
                            SkinBuddy <span className="text-violet-300">Pro</span>
                        </Link>
                        <Link href="/" className="flex items-center gap-2 text-xs text-zinc-400 hover:text-violet-300">
                            <ArrowLeft size={15} /> Back to portfolio
                        </Link>
                    </div>
                </header>

                <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8">
                    <div className="mb-7">
                        <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-300">
                            <Activity size={13} /> Individual asset performance
                        </div>

                        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                            {skin.market_hash_name}
                        </h1>

                        <div className="mt-3 flex flex-wrap gap-2">
                            {[
                                skin.exterior,
                                skin.rarity,
                                ({ cs2: 'CS2', rust: 'Rust', tf2: 'TF2' }[skin.game] || 'CS2'),
                                skin.category,
                                skin.is_stattrak ? 'StatTrak' : null,
                                skin.is_souvenir ? 'Souvenir' : null,
                                skin.status,
                            ].filter(Boolean).map((tag, index) => (
                                <span key={index} className="rounded-lg border border-white/10 bg-white/[0.035] px-3 py-1.5 text-[10px] text-zinc-400">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>

                    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <Metric
                            label="Current market value"
                            value={formatMoney(performance.current_value)}
                           note={`Latest available market price Â· ${currency}`}
                        />
                        <Metric
                            label="Purchase cost"
                            value={formatMoney(performance.purchase_cost)}
note={performance.purchase_data_complete ? `Converted from DKK to ${currency}` : 'Purchase cost unavailable or incomplete'}
/>
                        <Metric
                            label={skin.status === 'sold' ? 'Realized profit / loss' : 'Unrealized profit / loss'}
                            value={formatMoney(profit)}
                            note={profit === null ? 'More transaction or pricing data needed' : 'After recorded purchase and sale fees'}
                            positive={positive}
                            negative={profit !== null && !positive}
                        />
                        <Metric
                            label="Return"
                            value={performance.return_percent === null ? 'â€”' : `${Number(performance.return_percent).toFixed(2)}%`}
                            note="Based on recorded purchase cost"
                            positive={performance.return_percent !== null && Number(performance.return_percent) >= 0}
                            negative={performance.return_percent !== null && Number(performance.return_percent) < 0}
                        />
                    </section>

                    <section className="mt-6 grid gap-5 xl:grid-cols-3">
                        <div className="rounded-2xl border border-white/[0.09] bg-[#111321] p-5 xl:col-span-2">
                            
<div className="mb-6 flex h-48 items-center justify-center overflow-hidden rounded-xl border border-white/[0.05] bg-[#0b0d18]/70 p-4">
    {skin.image_url ? (
        <img
            src={skin.image_url}
            alt={skin.market_hash_name}
            className="h-full w-full object-contain"
            loading="lazy"
        />
    ) : (
        <div className="text-xs text-zinc-500">
            Weapon image unavailable
        </div>
    )}
</div>

                            <div className="mb-5 flex items-center justify-between">
                                <div>
                                    <h2 className="text-sm font-semibold">Price history</h2>
                                    <p className="mt-1 text-[11px] text-zinc-500">Recorded market prices over the last 90 days</p>
                                </div>
                                <ChartNoAxesCombined size={19} className="text-violet-300" />
                            </div>

                            {priceHistory.length > 1 ? (
                                <div className="h-[290px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={priceHistory}>
                                            <defs>
                                                <linearGradient id="skinPriceGradient" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.25} />
                                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid stroke="#ffffff" strokeOpacity={0.06} vertical={false} />
                                            <XAxis dataKey="date" tick={{ fill: '#71717a', fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={35} />
                                            <YAxis
                                                tick={{ fill: '#71717a', fontSize: 10 }}
                                                axisLine={false}
                                                tickLine={false}
                                                tickFormatter={value => formatMoney(value)}
                                                width={65}
                                            />
                                            <Tooltip
                                                contentStyle={{
                                                    background: '#111719',
                                                    border: '1px solid #ffffff18',
                                                    borderRadius: 12,
                                                    color: '#fff',
                                                    fontSize: 12,
                                                }}
                                                formatter={value => [formatMoney(value), 'Market price']}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="price"
                                                stroke="#8b5cf6"
                                                strokeWidth={2}
                                                fill="url(#skinPriceGradient)"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <div className="flex h-[290px] flex-col items-center justify-center text-center">
                                    <ChartNoAxesCombined size={30} className="mb-3 text-zinc-500" />
                                    <p className="text-sm text-zinc-400">Not enough price history yet</p>
                                    <p className="mt-1 max-w-sm text-xs text-zinc-400">
                                        Price history will appear here as pricing synchronization records more prices for this item.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="rounded-2xl border border-white/[0.09] bg-[#111321] p-5">
                            <div className="mb-5 flex items-center gap-2">
                                <Package size={17} className="text-violet-300" />
                                <h2 className="text-sm font-semibold">Item information</h2>
                            </div>

                            <div className="space-y-4">
                                <Detail label="Weapon" value={skin.weapon_name} />
                                <Detail label="Skin" value={skin.skin_name} />
                                <Detail label="Exterior" value={skin.exterior} />
                                <Detail label="Rarity" value={skin.rarity} />
                                <Detail label="Float value" value={floatValue !== null ? floatValue.toFixed(10) : null} />
                                <Detail label="Wear classification" value={wear || skin.exterior} />
                                <Detail label="Paint seed" value={skin.paint_seed} />
                                <Detail label="Pattern index" value={skin.pattern_index} />
                                <Detail label="StatTrak" value={skin.is_stattrak ? 'Yes' : 'No'} />
                                <Detail label="Souvenir" value={skin.is_souvenir ? 'Yes' : 'No'} />
                                <Detail
                                    label="Acquired"
                                    value={skin.acquired_at ? new Date(skin.acquired_at).toLocaleDateString('da-DK') : null}
                                />
                                <Detail label="Status" value={skin.status} />
                            </div>

                            {floatValue !== null && floatValue >= 0 && floatValue <= 1 && (
                                <div className="mt-5 rounded-xl border border-white/[0.05] bg-[#0b0d18]/70 p-3">
                                    <div className="mb-2 flex justify-between text-[10px]">
                                        <span className="text-zinc-500">Float position</span>
                                        <span className="font-semibold text-emerald-400">{(floatValue * 100).toFixed(2)}%</span>
                                    </div>
                                    
<div className="relative w-full pt-2">
    {/* Arrow showing the exact float position */}
    <div
        className="absolute top-0 z-10 -translate-x-1/2"
        style={{ left: `${floatValue * 100}%` }}
    >
        <div
            className="h-0 w-0"
            style={{
                borderLeft: '6px solid transparent',
                borderRight: '6px solid transparent',
                borderTop: '7px solid white',
            }}
        />
    </div>

    {/* Float gradient */}
    <div
        className="h-2 w-full rounded-[10px]"
        style={{
            background: 'linear-gradient(to right, #5eb648 7%, #79d154 7%, #79d154 15%, #e3e15b 15%, #e3e15b 38%, #e9a75d 38%, #e9a75d 45%, #e05a59 45%, #e05a59 100%)',
        }}
    />
</div>
</div>

                            )}

                           
<form onSubmit={saveNotes} className="mt-5 rounded-xl border border-white/[0.06] bg-[#0b0d18]/70 p-4">
    <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        Collection notes
    </label>

    <textarea
        value={data.notes}
        onChange={(event) => setData('notes', event.target.value)}
        rows={4}
        maxLength={10000}
        placeholder="Add details, trade plans or collection notes..."
        className="w-full resize-y rounded-xl border border-white/10 bg-[#0b0d18] p-3 text-xs leading-5 text-zinc-200 outline-none transition focus:border-violet-400/60"
    />

    {errors.notes && (
        <p className="mt-2 text-xs text-red-400">{errors.notes}</p>
    )}

    <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-[10px] text-zinc-500">
            {recentlySuccessful ? 'Notes saved successfully.' : 'Private notes for this item'}
        </span>

        <button
            type="submit"
            disabled={processing}
            className="rounded-lg bg-violet-400 px-4 py-2 text-xs font-semibold text-[#100b1c] transition hover:bg-violet-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
            {processing ? 'Saving...' : 'Save notes'}
        </button>
    </div>
</form>

                        </div>
                    </section>

                    <section className="mt-6 grid gap-5 lg:grid-cols-2">
                        <CollectionSection title="Stickers" items={stickers} icon={Sparkles} />
                        <CollectionSection title="Charms" items={charms} icon={Tag} />
                    </section>

                    <section className="mt-6 rounded-2xl border border-white/[0.09] bg-[#111321]">
                        <div className="flex items-center gap-2 border-b border-white/[0.075] px-5 py-5">
                            <Receipt size={17} className="text-violet-300" />
                            <div>
                                <h2 className="text-sm font-semibold">Transaction history</h2>
                                <p className="mt-1 text-[11px] text-zinc-500">Purchases and sales recorded for this skin</p>
                            </div>
                        </div>

                        {transactions.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[600px] text-left">
                                    <thead className="text-[9px] uppercase tracking-wider text-zinc-400">
                                        <tr>
                                            <th className="px-5 py-3">Type</th>
                                            <th className="px-5 py-3">Date</th>
                                            <th className="px-5 py-3 text-right">Amount</th>
                                            <th className="px-5 py-3 text-right">Fee</th>
                                            <th className="px-5 py-3">Currency</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {transactions.map(transaction => (
                                            <tr key={transaction.id} className="border-t border-white/[0.045]">
                                                <td className="px-5 py-4 text-xs capitalize text-zinc-200">{transaction.type}</td>
                                                <td className="px-5 py-4 text-xs text-zinc-400">
                                                    {transaction.occurred_at ? new Date(transaction.occurred_at).toLocaleDateString('da-DK') : 'â€”'}
                                                </td>
                                                <td className="px-5 py-4 text-right text-xs text-white">{formatMoney(transaction.amount, transaction.currency)}</td>
                                                <td className="px-5 py-4 text-right text-xs text-zinc-400">{formatMoney(transaction.fee, transaction.currency)}</td>
                                                <td className="px-5 py-4 text-xs text-zinc-500">{transaction.currency}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="px-5 py-10 text-center text-xs text-zinc-500">
                                No transactions have been recorded for this item.
                            </p>
                        )}
                    </section>

                    <footer className="mt-8 flex justify-between border-t border-white/[0.05] pt-5 text-[10px] text-zinc-400">
                        <span>SkinBuddy</span>
                        <span className="flex items-center gap-2">
                            <ShieldCheck size={12} /> Private asset details
                        </span>
                    </footer>
                </main>
            </div>
        </>
    );
}
