import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { applyThemePreferences, getThemePreferences } from '@/lib/theme';
import { applyAppSettings, getAppSettings } from '@/lib/appSettings';
import useCurrency from '@/hooks/useCurrency';
import {
    Activity,
    BrainCircuit,
    Compass,
    Bell,
    Bookmark,
    BriefcaseBusiness,
    ChartNoAxesCombined,
    CandlestickChart,
    ChevronDown,
    ChevronRight,
    ExternalLink,
    Gem,
    LayoutDashboard,
    Package,
    LogOut,
    Menu,
    PanelLeftClose,
    PanelLeftOpen,
    ShoppingBag,
    Sparkles,
    Wallet,
    X,
    ShieldCheck,
    Settings,
    Trophy,
    Check,
    CheckCheck,
    Clock,
} from 'lucide-react';

const navigation = [
    {
        label: 'OVERVIEW',
        items: [
            { label: 'Dashboard', href: '/', icon: LayoutDashboard },
            { label: 'My Portfolio', href: '/skins', icon: BriefcaseBusiness },
        ],
    },
    {
        label: 'MARKET',
        items: [
            { label: 'Collections', href: '/collections', icon: Package },
            { label: 'Opening', href: '/opening', icon: Sparkles },
            { label: 'Market Explorer', href: '/market', icon: ShoppingBag },
            { label: 'Market Insights', href: '/analytics', icon: ChartNoAxesCombined },
        ],
    },
    {
        label: 'ADVANCED',
        items: [
            { label: 'Advanced terminal', href: '/advanced', icon: CandlestickChart },
            { label: 'Market Discovery', href: '/market-discovery', icon: Compass },
            { label: 'AI Investment Intelligence', href: '/investment-intelligence', icon: BrainCircuit },
            { label: 'Portfolio Strategy Lab', href: '/strategy-lab', icon: BriefcaseBusiness },
        ],
    },
    {
        label: 'ACTIVITY',
        items: [
            { label: 'Transactions', href: '/transactions', icon: Wallet },
            { label: 'Price Alerts', href: '/price-alerts', icon: Bell },
        ],
    },
    {
        label: 'COMMUNITY',
        items: [
            { label: 'Leaderboard', href: '/community', icon: Trophy },
        ],
    },
    {
        label: 'ACCOUNT',
        items: [
            { label: 'Steam Connection', href: '/steam', icon: Activity },
        ],
    },
];

function isActive(url, href) {
    if (href === '/') return url === '/';
    return url === href || url.startsWith(`${href}/`);
}

function formatPrice(value, currency = 'DKK') {
    if (value === null || value === undefined) return '—';

    return new Intl.NumberFormat('da-DK', {
        style: 'currency',
        currency: currency || 'DKK',
        maximumFractionDigits: 2,
    }).format(Number(value));
}

function formatAlertDate(date) {
    if (!date) return '';

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return '';

    return new Intl.DateTimeFormat('da-DK', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    }).format(parsed);
}

function NavLinks({ url, closeMenu, collapsed = false, selectedGame = 'cs2', isAdmin = false }) {
    const gameNavigation = navigation
        .filter(group => group.label !== 'ACCOUNT')
        .map(group => ({
            ...group,
            items: group.items.map(item => ({
                ...item,
                href: item.href === '/'
                    ? `/${selectedGame}/dashboard`
                    : `/${selectedGame}${item.href}`,
            })),
        }));

    const steamRouteMap = {
        '/': '/steam-community/dashboard',
        '/skins': '/steam-community/portfolio',
        '/market': '/steam-community/market',
        '/analytics': '/steam-community/analytics',
        '/community': '/steam-community/leaderboard',
    };

    const steamNavigation = navigation
        .filter(group => group.label !== 'ACCOUNT')
        .map(group => ({
            ...group,
            items: group.items
                .filter(item => steamRouteMap[item.href])
                .map(item => ({
                    ...item,
                    href: steamRouteMap[item.href],
                    label: item.href === '/' ? 'Steam Overview' : item.href === '/skins' ? 'Steam Inventory' : item.label,
                })),
        }))
        .filter(group => group.items.length > 0);

const visibleNavigation = selectedGame === 'steam'
        ? steamNavigation.concat(navigation.filter(group => group.label === 'ACCOUNT'))
        : gameNavigation.concat(navigation.filter(group => group.label === 'ACCOUNT'));

    return (
        <nav className="space-y-7" aria-label="Main navigation">
            {visibleNavigation.map((group) => (
                <div key={group.label}>
                    {!collapsed && (
                        <p className="mb-3 px-3 text-[9px] font-extrabold tracking-[0.2em] sv-muted">
                            {group.label}
                        </p>
                    )}

                    <div className="space-y-1">
                        {group.items.map((item) => {
                            const Icon = item.icon;
                            const active = isActive(url, item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={closeMenu}
                                    title={collapsed ? item.label : undefined}
                                    aria-label={item.label}
                                    aria-current={active ? 'page' : undefined}
                                    className={`group relative flex items-center ${
                                        collapsed
                                            ? 'justify-center px-2'
                                            : 'justify-between px-3'
                                    } rounded-xl border py-3 text-[12px] transition-all duration-200 ${
                                        active
                                            ? 'border-[var(--sv-accent)]/30 bg-[var(--sv-accent-soft)] font-semibold sv-text shadow-sm'
                                            : 'border-transparent sv-muted hover:border-[var(--sv-border)] hover:bg-[var(--sv-surface-hover)] hover:text-[var(--sv-text)]'
                                    }`}
                                >
                                    <span className={`flex items-center ${collapsed ? '' : 'gap-3'}`}>
                                        <Icon
                                            size={17}
                                            className={`shrink-0 ${
                                                active
                                                    ? 'sv-accent'
                                                    : 'sv-subtle group-hover:text-[var(--sv-text)]'
                                            }`}
                                        />
                                        {!collapsed && item.label}
                                    </span>

                                    {!collapsed && active && (
                                        <ChevronRight size={14} className="sv-accent" />
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                </div>
            ))}
            {isAdmin && (
                <div className="pt-4">
                    {!collapsed && <p className="mb-3 px-3 text-[9px] font-extrabold tracking-[0.2em] sv-muted">OPERATIONS</p>}
                    <Link
                        href="/admin"
                        onClick={closeMenu}
                        title={collapsed ? 'Admin centre' : undefined}
                        className={`flex items-center rounded-xl border py-3 text-[12px] transition-all ${collapsed ? 'justify-center px-2' : 'px-3'} ${isActive(url, '/admin') ? 'border-[var(--sv-accent)]/30 bg-[var(--sv-accent-soft)] font-semibold sv-text' : 'border-transparent sv-muted hover:bg-[var(--sv-surface-hover)] hover:text-[var(--sv-text)]'}`}
                    >
                        <ShieldCheck size={17} className={collapsed ? '' : 'mr-3'} />
                        {!collapsed && 'Admin centre'}
                    </Link>
                </div>
            )}
        </nav>
    );
}


function Brand({ collapsed = false }) {
    return (
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--sv-accent)]/30 bg-[var(--sv-accent-strong)] text-white shadow-[0_4px_22px_rgba(0,0,0,0.22)]">
                <svg
                    viewBox="0 0 40 40"
                    className="h-7 w-7"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                >
                    <path
                        d="M20 2.5L35 11V28.5L20 37.5L5 29V11L20 2.5Z"
                        fill="currentColor"
                        fillOpacity="0.16"
                    />
                    <path
                        d="M25.8 9.5L15.2 15.6C12.8 17 12.8 20.5 15.2 21.9L23.8 26.9L17.4 30.5L11 26.8"
                        stroke="white"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <path
                        d="M14.2 30.5L24.8 24.4C27.2 23 27.2 19.5 24.8 18.1L16.2 13.1L22.6 9.5L29 13.2"
                        stroke="white"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
                <span className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-[#07110d] bg-violet-300" />
            </div>

            {!collapsed && (
                <div className="min-w-0">
                    <div className="text-[17px] font-black tracking-[-0.04em] text-white">
                        Skin<span className="sv-accent">Buddy</span>
                    </div>
                    <div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                        Your gaming inventory
                    </div>
                </div>
            )}
        </div>
    );
}



function AccountAvatar({ user, size = 'normal' }) {
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        setImageFailed(false);
    }, [user?.steam_avatar]);

    const initials = (user?.steam_name || user?.name || 'SV')
        .split(' ')
        .map(part => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    const dimensions = size === 'large' ? 'h-12 w-12' : 'h-10 w-10';

    return (
        <div className={`${dimensions} relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-emerald-400/20 bg-emerald-400/10 text-xs font-bold text-emerald-300`}>
            {user?.steam_avatar && !imageFailed ? (
                <img
                    src={user.steam_avatar}
                    alt={`${user?.name || 'Steam'} avatar`}
                    className="h-full w-full object-cover"
                    onError={() => setImageFailed(true)}
                />
            ) : (
                initials
            )}

            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[var(--sv-surface)] bg-emerald-400" />
        </div>
    );
}

function AccountMenu({ user, selectedGame = 'cs2' }) {
    const [open, setOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!open) return;

        function handlePointerDown(event) {
            if (!menuRef.current?.contains(event.target)) {
                setOpen(false);
            }
        }

        function handleKeyDown(event) {
            if (event.key === 'Escape') setOpen(false);
        }

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    const displayName = user?.steam_name || user?.name || 'Steam account';

    return (
        <div className="relative" ref={menuRef}>
            <button
                type="button"
                onClick={() => setOpen(value => !value)}
                aria-expanded={open}
                aria-haspopup="menu"
                aria-label="Open account menu"
                className={`flex items-center gap-2 rounded-xl border p-1.5 pr-2.5 transition ${
                    open
                        ? 'border-emerald-400/25 bg-emerald-400/[0.06]'
                        : 'border-white/[0.06] bg-white/[0.025] hover:border-violet-400/20 hover:bg-violet-400/[0.05]'
                }`}
            >
                <AccountAvatar user={user} />

                <div className="hidden min-w-0 text-left sm:block">
                    <p className="max-w-[130px] truncate text-xs font-semibold sv-text">
                        {displayName}
                    </p>
                    <p className="mt-0.5 text-[9px] font-medium uppercase tracking-wider text-emerald-400">
                        Steam account
                    </p>
                </div>

                <ChevronDown
                    size={15}
                    className={`ml-1 hidden text-zinc-500 transition sm:block ${open ? 'rotate-180' : ''}`}
                />
            </button>

            {open && (
                <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-3 w-[280px] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121522] shadow-2xl shadow-black/60"
                >
                    <div className="border-b sv-border bg-[var(--sv-surface-secondary)] p-4">
                        <div className="flex items-center gap-3">
                            <AccountAvatar user={user} size="large" />

                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold sv-text">
                                    {displayName}
                                </p>
                                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-emerald-400">
                                    <ShieldCheck size={12} />
                                    Steam connected
                                </div>
                            </div>
                        </div>

                        {user?.steam_id && (
                            <p className="mt-3 truncate text-[10px] sv-muted">
                                Steam ID: {user.steam_id}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1 p-2">
                        <Link
                            href={`/${['cs2', 'rust', 'tf2'].includes(selectedGame) ? selectedGame : 'cs2'}/watchlist`}
                            onClick={() => setOpen(false)}
                            role="menuitem"
                            className="flex items-center justify-between rounded-xl px-3 py-3 text-xs sv-text transition hover:bg-[var(--sv-surface-hover)]"
                        >
                            <span className="flex items-center gap-3"><Bookmark size={15} className="sv-muted" />Watchlist</span>
                            <ChevronRight size={14} className="sv-muted" />
                        </Link>

                        <Link
                            href="/settings"
                            onClick={() => setOpen(false)}
                            role="menuitem"
                            className="flex items-center justify-between rounded-xl px-3 py-3 text-xs sv-text transition hover:bg-[var(--sv-surface-hover)]"
                        >
                            <span className="flex items-center gap-3">
                                <Settings size={15} className="sv-muted" />
                                Settings
                            </span>
                            <ChevronRight size={14} className="sv-muted" />
                        </Link>

                        <Link
                            href="/steam"
                            onClick={() => setOpen(false)}
                            role="menuitem"
                            className="flex items-center justify-between rounded-xl px-3 py-3 text-xs sv-text transition hover:bg-[var(--sv-surface-hover)]"
                        >
                            <span className="flex items-center gap-3">
                                <Activity size={15} className="sv-muted" />
                                Steam connection
                            </span>
                            <ChevronRight size={14} className="sv-muted" />
                        </Link>

                        {user?.steam_profile_url && (
                            <a
                                href={user.steam_profile_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                role="menuitem"
                                onClick={() => setOpen(false)}
                                className="flex items-center justify-between rounded-xl px-3 py-3 text-xs sv-text transition hover:bg-[var(--sv-surface-hover)]"
                            >
                                <span className="flex items-center gap-3">
                                    <ExternalLink size={15} className="sv-muted" />
                                    View Steam profile
                                </span>
                                <ExternalLink size={13} className="sv-muted" />
                            </a>
                        )}
                    </div>

                    <div className="border-t sv-border p-2">
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => router.post('/logout')}
                            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-xs font-medium text-red-400 transition hover:bg-red-400/[0.08]"
                        >
                            <LogOut size={15} />
                            Sign out
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

function NotificationDropdown({ game = 'cs2', alerts = [], unreadCount = 0, onClose }) {
    const dropdownRef = useRef(null);

    useEffect(() => {
        function handlePointerDown(event) {
            if (!dropdownRef.current?.contains(event.target)) {
                onClose();
            }
        }

        function handleKeyDown(event) {
            if (event.key === 'Escape') onClose();
        }

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    function markAsRead(id) {
        router.patch(`/${game}/price-alerts/${id}/read`, {}, {
            preserveScroll: true,
        });
    }

    function markAllAsRead() {
        router.patch(`/${game}/price-alerts/read-all`, {}, {
            preserveScroll: true,
        });
    }

    return (
        <div
            ref={dropdownRef}
            className="absolute right-0 top-full z-50 mt-3 w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121522] shadow-2xl shadow-black/60"
        >
            <div className="flex items-center justify-between border-b sv-border p-4">
                <div>
                    <h2 className="text-sm font-bold sv-text">Notifications</h2>
                    <p className="mt-1 text-[11px] sv-muted">
                        {unreadCount} unread {unreadCount === 1 ? 'alert' : 'alerts'}
                    </p>
                </div>

                {unreadCount > 0 && (
                    <button
                        type="button"
                        onClick={markAllAsRead}
                        className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-semibold text-emerald-400 transition hover:bg-emerald-400/10"
                    >
                        <CheckCheck size={14} />
                        Mark all read
                    </button>
                )}
            </div>

            <div className="max-h-[390px] overflow-y-auto">
                {alerts.length === 0 ? (
                    <div className="flex flex-col items-center px-6 py-10 text-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sv-surface-secondary)]">
                            <Bell size={21} className="sv-muted" />
                        </div>
                        <p className="text-sm font-semibold sv-text">No notifications yet</p>
                        <p className="mt-1 text-xs sv-muted">
                            Your triggered price alerts will appear here.
                        </p>
                    </div>
                ) : (
                    alerts.map((alert) => {
                        const item = alert.market_item;
                        const itemName =
                            item?.market_name ||
                            item?.market_hash_name ||
                            'Price alert';

                        const unread = !alert.read_at;

                        return (
                            <div
                                key={alert.id}
                                className={`border-b sv-border p-4 transition ${
                                    unread
                                        ? 'bg-emerald-400/[0.045]'
                                        : 'hover:bg-[var(--sv-surface-hover)]'
                                }`}
                            >
                                <div className="flex gap-3">
                                    {item?.image_url ? (
                                        <img
                                            src={item.image_url}
                                            alt={itemName}
                                            className="h-14 w-16 shrink-0 rounded-lg bg-[var(--sv-surface-secondary)] object-contain p-1"
                                        />
                                    ) : (
                                        <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg bg-[var(--sv-surface-secondary)]">
                                            <Bell size={18} className="sv-muted" />
                                        </div>
                                    )}

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="truncate text-xs font-semibold sv-text">
                                                {itemName}
                                            </p>

                                            {unread && (
                                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                                            )}
                                        </div>

                                        <p className="mt-1 text-[11px] sv-muted">
                                            Your price alert was triggered.
                                        </p>

                                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                                            <span className="text-xs font-bold text-emerald-400">
                                                {formatMoney(alert.triggered_price, item?.currency || 'DKK')}
                                            </span>

                                            <span className="text-[10px] sv-muted">
                                                Target: {formatMoney(alert.target_price, item?.currency || 'DKK')}
                                            </span>
                                        </div>

                                        <div className="mt-2 flex items-center justify-between gap-2">
                                            <span className="flex items-center gap-1 text-[10px] sv-muted">
                                                <Clock size={11} />
                                                {formatAlertDate(alert.triggered_at)}
                                            </span>

                                            {unread && (
                                                <button
                                                    type="button"
                                                    onClick={() => markAsRead(alert.id)}
                                                    className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 hover:text-emerald-300"
                                                >
                                                    <Check size={12} />
                                                    Mark read
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <div className="border-t sv-border p-3">
                <Link
                    href={`/${game}/price-alerts`}
                    onClick={onClose}
                    className="flex w-full items-center justify-center rounded-xl bg-[var(--sv-surface-secondary)] px-4 py-3 text-xs font-semibold sv-text transition hover:bg-[var(--sv-surface-hover)]"
                >
                    View all price alerts
                    <ChevronRight size={14} className="ml-1" />
                </Link>
            </div>
        </div>
    );
}



function GameSelector({ selectedGame, onChange }) {
    const games = [
        { id: 'cs2', label: 'CS2' },
        { id: 'rust', label: 'RUST' },
        { id: 'tf2', label: 'TF2' },
        { id: 'steam', label: 'STEAM' },
    ];

    return (
        <div className="sb-game-selector flex shrink-0 items-center gap-0.5 rounded-xl border p-1 sm:gap-1 sm:rounded-2xl sm:p-1.5">
            {games.map((game) => {
                const active = selectedGame === game.id;

                return (
                    <button
                        key={game.id}
                        type="button"
                        onClick={() => onChange(game.id)}
                        aria-label={`Switch to ${game.label}`}
                        aria-pressed={active}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-2 text-[9px] font-black tracking-wide transition-all duration-200 sm:gap-2 sm:rounded-xl sm:px-3 sm:py-2.5 sm:text-[11px] ${
                            active
                                ? 'is-active'
                                : 'border-transparent sv-muted hover:bg-[var(--sv-surface-hover)] hover:text-[var(--sv-text)]'
                        }`}
                    >
                        <span className={`h-1.5 w-1.5 rounded-full ${
                            active ? 'bg-current shadow-[0_0_8px_currentColor]' : 'bg-zinc-700'
                        }`} />
                        {game.label}
                    </button>
                );
            })}
        </div>
    );
}



export default function AppLayout({ children, title = 'Dashboard' }) {
    const { url, props } = usePage();
const selectedGame = url.startsWith('/steam-community') ? 'steam' : (url === '/steam' ? 'cs2' : (props.gameContext?.selected ?? 'cs2'));

const switchGame = (game) => {
    const destination = game === 'steam'
        ? '/steam-community/dashboard'
        : `/${game}/dashboard`;

    router.visit(destination);
};
    const { formatMoney } = useCurrency();

    const [mobileMenu, setMobileMenu] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);

    const [collapsed, setCollapsed] = useState(
        () => localStorage.getItem('skinvault-sidebar-collapsed') === 'true'
    );

    const user = props.auth?.user;
    const notificationAlerts = props.notificationAlerts ?? [];
    const alertCount = Number(
        props.notificationUnreadCount ??
        props.unreadCount ??
        props.triggeredAlertsCount ??
        0
    );

    const closeNotifications = React.useCallback(() => {
        setNotificationsOpen(false);
    }, []);

    useEffect(() => {
        applyThemePreferences(getThemePreferences());
        applyAppSettings(getAppSettings());

        const syncTheme = (event) => {
            applyThemePreferences(event.detail || getThemePreferences());
        };

        window.addEventListener('storage', syncTheme);

        return () => window.removeEventListener('storage', syncTheme);
    }, []);


    useEffect(() => {
        const syncSettings = () => applyAppSettings(getAppSettings());
        window.addEventListener('storage', syncSettings);
        window.addEventListener('skinvault:settings-change', syncSettings);
        return () => {
            window.removeEventListener('storage', syncSettings);
            window.removeEventListener('skinvault:settings-change', syncSettings);
        };
    }, []);

    useEffect(() => {
        localStorage.setItem(
            'skinvault-sidebar-collapsed',
            String(collapsed)
        );
    }, [collapsed]);

    useEffect(() => {
        setMobileMenu(false);
        setNotificationsOpen(false);
    }, [url]);

    useEffect(() => {
        if (!mobileMenu) return;

        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                setMobileMenu(false);
            }
        }

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [mobileMenu]);

    return (
        <div className="relative min-h-screen overflow-x-hidden sv-page sv-text">
            <div className="pointer-events-none fixed -left-48 top-24 z-0 h-[420px] w-[420px] rounded-full bg-[var(--sv-accent)]/[0.035] blur-[140px]" />
            <div className="pointer-events-none fixed -right-52 top-[55%] z-0 h-[460px] w-[460px] rounded-full bg-[var(--sv-accent)]/[0.025] blur-[150px]" />
            <Head>
    <meta head-key="robots" name="robots" content="noindex, nofollow" />
</Head>
            {mobileMenu && (
                <div
                    className="fixed inset-0 z-50 bg-[#05060b]/80 backdrop-blur-md lg:hidden"
                    onClick={() => setMobileMenu(false)}
                >
                    <aside
                        role="dialog"
                        aria-modal="true"
                        aria-label="Mobile navigation"
                        className="h-full w-[min(310px,88vw)] overflow-y-auto border-r border-white/[0.08] bg-[#10121e] p-5 shadow-[24px_0_80px_rgba(0,0,0,0.55)]"
                        onClick={event => event.stopPropagation()}
                    >
                        <div className="mb-9 flex items-center justify-between">
                            <Brand />
                            <button
                                type="button"
                                onClick={() => setMobileMenu(false)}
                                aria-label="Close navigation"
                                className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 hover:text-white"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <NavLinks
                            url={url}
                            closeMenu={() => setMobileMenu(false)} selectedGame={selectedGame} isAdmin={!!user?.is_admin}
                        />

                    </aside>
                </div>
            )}

            <aside
               className={`fixed inset-y-0 left-0 z-30 hidden border-r sv-border bg-[var(--sv-page-secondary)]/95 shadow-[12px_0_50px_rgba(0,0,0,0.12)] backdrop-blur-2xl transition-[width] duration-300 ease-in-out lg:block ${
    collapsed ? 'w-[82px]' : 'w-[264px]'
}`}
            >
                <div
                    className={`flex h-[82px] items-center border-b border-white/[0.07] ${
                        collapsed ? 'justify-center px-3' : 'px-6'
                    }`}
                >
                    <Brand collapsed={collapsed} />
                </div>

               <div className="h-[calc(100vh-82px)] overflow-y-auto px-3 py-7">
    <NavLinks url={url} collapsed={collapsed} selectedGame={selectedGame} isAdmin={!!user?.is_admin} />


</div>
            </aside>

            <main
                className={`min-h-screen transition-[margin] duration-200 ease-in-out ${
                    collapsed ? 'lg:ml-[82px]' : 'lg:ml-[264px]'
                }`}
            >
                <header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between gap-2 border-b sv-border bg-[var(--sv-page)]/95 px-3 py-3 shadow-lg shadow-black/[0.08] backdrop-blur-2xl sm:h-[82px] sm:px-7 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            className="rounded-xl border sv-border sv-surface-secondary p-2 sv-muted transition hover:border-[var(--sv-accent)]/40 hover:bg-[var(--sv-accent-soft)] lg:hidden"
                            onClick={() => setMobileMenu(true)}
                            aria-label="Open navigation"
                        >
                            <Menu size={21} />
                        </button>

                        <button
                            type="button"
                            onClick={() => setCollapsed(value => !value)}
                            className="hidden rounded-xl border sv-border sv-surface-secondary p-2.5 sv-muted transition hover:border-[var(--sv-accent)]/40 hover:bg-[var(--sv-accent-soft)] hover:sv-accent lg:block"
                            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        >
                            {collapsed
                                ? <PanelLeftOpen size={19} />
                                : <PanelLeftClose size={19} />
                            }
                        </button>

                        <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[10px] sv-muted">
                                <span className="hidden sm:inline">SkinBuddy</span>
                                <ChevronRight size={12} className="hidden sm:block" />
                                <span className="truncate font-semibold sv-accent">{title}</span>
                            </div>
                            <h1 className="mt-1 truncate text-[14px] font-bold tracking-tight sv-text sm:text-[15px]">
                                {title}
                            </h1>
                        </div>
                    </div>
<GameSelector
    selectedGame={selectedGame}
    onChange={switchGame}
/>
                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                        {selectedGame !== 'steam' && (
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setNotificationsOpen(value => !value)}
                                aria-label="Open notifications"
                                aria-expanded={notificationsOpen}
                                aria-haspopup="dialog"
                                className={`relative flex h-10 w-10 items-center justify-center rounded-xl border sv-border sv-surface-secondary sv-text transition hover:border-emerald-400/30 hover:text-emerald-400 ${
                                    notificationsOpen ? 'border-emerald-400/30 text-emerald-400' : ''
                                }`}
                            >
                                <Bell size={18} />

                                {alertCount > 0 && (
                                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-400 px-1 text-[10px] font-bold text-black">
                                        {alertCount > 99 ? '99+' : alertCount}
                                    </span>
                                )}
                            </button>

                            {notificationsOpen && (
                                <NotificationDropdown
                                    game={selectedGame}
                                    alerts={notificationAlerts}
                                    unreadCount={alertCount}
                                    onClose={closeNotifications}
                                />
                            )}
                        </div>

                        
                        )}
                        <div className="mx-1 hidden h-8 w-px bg-white/[0.07] sm:block" />

                        <AccountMenu user={user} selectedGame={selectedGame} />
                    </div>
               
</header>

<div className="relative z-[1] mx-auto max-w-[1600px] px-4 pt-5 sm:px-8">
    {props.earlyAccess?.enabled && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-emerald-400/15 bg-gradient-to-r from-emerald-500/[0.07] via-[#111a1b] to-transparent px-4 py-4 shadow-lg shadow-emerald-950/[0.08] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)]" />
                <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-400">
                        SkinBuddy · Early Access
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                        {props.earlyAccess.message}
                    </p>
                </div>
            </div>

            <div className="shrink-0 border-t border-white/[0.06] pt-2 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                    Latest market data
                </p>
                <p className="mt-1 text-xs font-medium text-zinc-300">
                    {props.marketLastUpdated
                        ? new Intl.DateTimeFormat('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            timeZone: 'Europe/Copenhagen',
                        }).format(new Date(props.marketLastUpdated))
                        : 'Update time unavailable'}
                    {' · Copenhagen time'}
                </p>
            </div>
        </div>
    )}
</div>

<div className="relative z-[1] mx-auto max-w-[1600px] px-4 pb-6 sm:px-8 sm:pb-9">
    {children}
</div>
</main>
</div>
    );
}