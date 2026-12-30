import React, { useEffect, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, router } from '@inertiajs/react';
import {
    Bell,
    ArrowLeft,
    Package,
    TrendingDown,
    ExternalLink,
    Check,
    CheckCheck,
    Clock,
} from 'lucide-react';


export default function PriceAlertsIndex({ game = 'cs2', alerts, unreadCount = 0 }) {
    const items = alerts?.data ?? [];
    const { formatPrice, currency } = useCurrency();

    const markAsRead = (alertId) => {
        router.patch(`/${game}/price-alerts/${alertId}/read`, {}, {
            preserveScroll: true,
        });
    };

    const markAllAsRead = () => {
        router.patch(`/${game}/price-alerts/read-all`, {}, {
            preserveScroll: true,
        });
    };

    return (
        <AppLayout title="Price Alerts">
            <Head title="Price Alerts" />

            <div className="sb-price-alerts sv-page sv-text">
                <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">

                    <header className="sb-alerts-header mb-8 flex flex-wrap items-end justify-between gap-4 border-b sv-border pb-6">
                        <div>
                            <Link href={`/${game}/watchlist`} className="mb-5 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-emerald-400">
                                <ArrowLeft size={16} />
                                Back to Watchlist
                            </Link>

                            <div className="flex items-center gap-3">
                                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
                                    <Bell size={25} className="text-emerald-400" />
                                </div>
                                <div>
                                    <h1 className="text-3xl font-semibold tracking-tight sv-text">Price Alerts</h1>
                                    <p className="mt-1 text-sm text-gray-400">
                                        A clear record of the price levels your watched items have reached.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <Link href={`/${game}/market`} className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-400 hover:bg-emerald-500/20">
                            Explore Market
                            <ExternalLink size={16} />
                        </Link>
                    </header>

                    <div className="sb-alerts-metrics mb-6">
                        <div className="sb-alerts-metric"><span>Total alerts</span><strong>{alerts?.total ?? items.length}</strong><small>Notifications recorded for this game</small></div>
                        <div className="sb-alerts-metric sb-alerts-metric-unread"><span>Unread</span><strong>{unreadCount}</strong><small>Alerts still waiting for your attention</small></div>
                    </div>

                    {unreadCount > 0 && (
                        <div className="sb-alerts-unread-banner mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
                            <div className="flex items-center gap-3">
                                <Bell size={19} className="text-emerald-400" />
                                <p className="text-sm text-gray-300">
                                    You have <strong className="text-white">{unreadCount}</strong> unread price alerts.
                                </p>
                            </div>

                            <button
                                onClick={markAllAsRead}
                                className="sb-alerts-action inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition"
                            >
                                <CheckCheck size={16} />
                                Mark all as read
                            </button>
                        </div>
                    )}

                    {items.length === 0 ? (
                        <div className="sb-alerts-empty rounded-2xl border border-dashed px-6 py-20 text-center">
                            <Bell size={30} className="sb-alerts-icon mx-auto mb-5" />
                            <h2 className="text-xl font-bold">No price alerts yet</h2>
                            <p className="mx-auto mt-2 max-w-md text-sm text-gray-400">
                                When a watched item reaches its target price, the notification will be recorded here.
                            </p>
                            <Link href={`/${game}/watchlist`} className="sb-alerts-action mt-6 inline-flex rounded-xl px-5 py-3 text-sm font-bold transition">
                                View Watchlist
                            </Link>
                        </div>
                    ) : (
                        <div className="sb-alerts-list overflow-hidden rounded-2xl border">
                            <div className="sb-alerts-list-heading flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
                                <div>
                                    <h2 className="font-semibold">Alert history</h2>
                                    <p className="mt-1 text-xs text-gray-500">
                                        Read and unread notifications.
                                    </p>
                                </div>
                                <span className="text-xs sv-muted">
                                    {items.length} shown · {currency}
                                </span>
                            </div>

                            <div className="divide-y divide-white/5">
                                {items.map((alert) => {
                                    const skin = alert.market_item;
                                    const isRead = Boolean(alert.read_at);

                                    return (
                                        <div
                                            key={alert.id}
                                            className={`sb-alerts-row flex flex-wrap items-center justify-between gap-5 border-l-2 px-5 py-5 transition ${isRead ? 'is-read' : 'is-unread'}`}
                                        >
                                            <div className="flex min-w-0 items-center gap-4">
                                                <div className="sb-alerts-art flex h-16 w-20 shrink-0 items-center justify-center rounded-xl p-2">
                                                    {skin?.image_url ? (
                                                        <img
                                                            src={skin.image_url}
                                                            alt={skin.market_hash_name}
                                                            className="max-h-full max-w-full object-contain" loading="lazy" decoding="async"
                                                        />
                                                    ) : (
                                                        <Package size={25} className="text-gray-600" />
                                                    )}
                                                </div>

                                                <div className="min-w-0">
                                                    <h3 className="truncate font-semibold">
                                                        {skin?.market_hash_name ?? 'Unknown skin'}
                                                    </h3>
                                                    <p className="mt-1 text-xs text-gray-500">
                                                        {alert.triggered_at
                                                            ? new Date(alert.triggered_at).toLocaleString('da-DK')
                                                            : 'Date unavailable'}
                                                    </p>

                                                    <span className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold ${
                                                        isRead ? 'sv-muted' : 'sb-alerts-unread-text'
                                                    }`}>
                                                        {isRead ? (
                                                            <>
                                                                <Check size={13} />
                                                                Read
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Clock size={13} />
                                                                Unread
                                                            </>
                                                        )}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-6">
                                                <div>
                                                    <p className="text-xs text-gray-500">Target price</p>
                                                    <p className="mt-1 font-semibold">
                                                        {formatPrice(alert.target_price)}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-gray-500">Triggered price</p>
                                                    <p className="mt-1 flex items-center gap-1 font-semibold text-emerald-400">
                                                        <TrendingDown size={15} />
                                                        {formatPrice(alert.triggered_price)}
                                                    </p>
                                                </div>

                                                {isRead ? (
                                                    <span className="sb-alerts-read-badge rounded-lg border px-3 py-2 text-xs font-semibold">
                                                        Read
                                                    </span>
                                                ) : (
                                                    <button
                                                        onClick={() => markAsRead(alert.id)}
                                                        className="sb-alerts-action inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition"
                                                    >
                                                        <Check size={14} />
                                                        Mark as read
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {alerts?.links?.length > 3 && (
                                <div className="flex justify-between border-t border-white/10 px-5 py-4">
                                    <span className="text-xs text-gray-500">
                                        Page {alerts.current_page} of {alerts.last_page}
                                    </span>

                                    <div className="flex gap-2">
                                        {alerts.links.map((link, index) => (
                                            <button
                                                key={index}
                                                disabled={!link.url}
                                                onClick={() => link.url && router.visit(link.url)}
                                                className={`sb-alerts-page rounded-lg px-3 py-2 text-xs ${link.active ? 'is-active' : ''} disabled:opacity-30`}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}