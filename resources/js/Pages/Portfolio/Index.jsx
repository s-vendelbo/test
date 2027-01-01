import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import useCurrency from '@/hooks/useCurrency';
import { getAppSettings } from '@/lib/appSettings';
import { Head, Link, router } from '@inertiajs/react';
import {
    Search,
    Package,
    Layers3,
    TrendingUp,
    TrendingDown,
    ExternalLink,
    Wallet,
    Activity,
    ShieldCheck,
    AlertTriangle,
    ArrowUpRight,
    ArrowDownRight,
} from 'lucide-react';
import {
    ResponsiveContainer,
    ComposedChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    Line,
    ReferenceLine,
    useXAxisScale,
    useYAxisScale,
} from 'recharts';
import AppLayout from '../../Layouts/AppLayout';


const ActivityMarkerOverlay = ({ markers, onSelect }) => {
    const xScale = useXAxisScale();
    const yScale = useYAxisScale();

    if (!xScale || !yScale || !markers?.length) return null;

    return (
        <g>
            {markers.map((payload, index) => {
                const cx = xScale(payload.x);
                const cy = yScale(payload.portfolio_value);

                if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;

                const isAdded = payload.type === 'added';

                return (
                    <g
                        key={`${payload.date}-${payload.type}-${payload.game}-${index}`}
                        transform={`translate(${cx},${cy})`}
                        style={{ cursor: 'pointer' }}
                        onClick={(event) => {
                            event.stopPropagation();
                            onSelect(payload);
                        }}
                    >
                        <circle
                            r={9}
                            fill={isAdded ? 'var(--sv-positive)' : 'var(--sv-negative)'}
                            stroke="var(--sv-surface)"
                            strokeWidth={3}
                        />
                        <text
                            textAnchor="middle"
                            dy="4"
                            fill="var(--sv-page)"
                            fontSize="11"
                            fontWeight="bold"
                        >
                            {isAdded ? '+' : '-'}
                        </text>
                    </g>
                );
            })}
        </g>
    );
};
const number = (value) =>
    new Intl.NumberFormat('da-DK', {
        maximumFractionDigits: 2,
    }).format(Number(value || 0));

const percent = (value) =>
    `${Number(value || 0) > 0 ? '+' : ''}${number(value)}%`;

const COLORS = ['var(--sv-accent-strong)', 'var(--sv-chart-2)', 'var(--sv-chart-3)', 'var(--sv-chart-4)', 'var(--sv-chart-5)', 'var(--sv-chart-6)'];

const exteriorLabel = (value) => ({
    WearCategory0: 'Factory New',
    WearCategory1: 'Minimal Wear',
    WearCategory2: 'Field-Tested',
    WearCategory3: 'Well-Worn',
    WearCategory4: 'Battle-Scarred',
}[value] || value);
const Panel = ({ title, subtitle, children, className = '' }) => (
    <section className={`sv-surface min-w-0 p-5 sm:p-6 ${className}`}>
        <div className="mb-5 flex flex-col gap-2 border-b sv-border pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <h3 className="text-base font-semibold tracking-tight sv-text">{title}</h3>
                {subtitle && <p className="mt-1.5 max-w-3xl text-xs leading-5 sv-muted">{subtitle}</p>}
            </div>
            <span className="h-1 w-10 rounded-full bg-[var(--sv-accent-strong)]" />
        </div>
        {children}
    </section>
);

const EmptyChart = ({ children = 'Historical data will appear here as snapshots are collected.' }) => (
    <div className="flex min-h-52 items-center justify-center rounded-xl border border-dashed sv-border bg-[var(--sv-surface-secondary)] px-6 text-center text-sm sv-muted">
        {children}
    </div>
);

const StatCard = ({ label, value, detail, icon: Icon, positive }) => (
    <div className="sv-surface min-w-0 p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] sv-muted">{label}</p>
            {Icon && <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--sv-accent-soft)] sv-accent"><Icon size={17} /></span>}
        </div>
        <p className={`break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-[28px] ${positive === true ? 'sv-positive' : positive === false ? 'sv-negative' : 'sv-text'}`}>{value}</p>
        {detail && <p className="mt-3 border-t sv-border pt-3 text-[11px] leading-5 sv-muted">{detail}</p>}
    </div>
);

const ReturnBadge = ({ value }) => {
    if (value === null || value === undefined) {
        return <span className="text-xs text-zinc-500">Unavailable</span>;
    }

    const positive = Number(value) >= 0;

    return (
        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${
            positive ? 'text-emerald-400' : 'text-rose-400'
        }`}>
            {positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {percent(value)}
        </span>
    );
};

function getRarityStyle(rarity) {
    const value = String(rarity || '').toLowerCase().trim();

    const weaponRarities = {
        'consumer grade': '#B0C3D9',
        'industrial grade': '#5E98D9',
        'mil-spec grade': '#4B69FF',
        'restricted': '#8847FF',
        'classified': '#D32CE6',
        'covert': '#EB4B4B',
        'contraband': '#E4AE39',
    };

    const otherRarities = {
        'base grade': '#B0C3D9',
        'high grade': '#4B69FF',
        'remarkable': '#8847FF',
        'exotic': '#D32CE6',
        'extraordinary': '#EB4B4B',
        'rare special': '#E4AE39',
    };

    const color = weaponRarities[value] || otherRarities[value] || null;

    return color
        ? {
            border: { borderColor: `${color}99` },
            glow: {
                background: `linear-gradient(135deg, ${color}35, transparent)`,
            },
            accent: { backgroundColor: color },
        }
        : {
            border: {},
            glow: {},
            accent: {},
        };
}
export default function Portfolio({
    game = 'cs2',
    skins = [],
    metrics = {},
    allocation = {},
    allocations = {},
    performers = {},
    history = [],
    activities = [],
    steamAccount = {},
}) {
    const { formatMoney, currency } = useCurrency();

    const [portfolioSkins, setPortfolioSkins] = useState(skins);

useEffect(() => {
    setPortfolioSkins(skins);
}, [skins]);

    const [search, setSearch] = useState('');
    const [sort, setSort] = useState(() => getAppSettings().portfolioSort || 'name');
    const [exterior, setExterior] = useState('all');
    const [allocationType, setAllocationType] = useState('weapons');
    const [historyRange, setHistoryRange] = useState('daily');
    const [showInvestedCapital, setShowInvestedCapital] = useState(true);
    const [selectedActivity, setSelectedActivity] = useState(null);
    const [profitFilter, setProfitFilter] = useState('all');
    const [priceFreshnessFilter, setPriceFreshnessFilter] = useState('all');
    const [weaponFilter, setWeaponFilter] = useState('all');
    const [rarityFilter, setRarityFilter] = useState('all');
    const [stattrakFilter, setStattrakFilter] = useState('all');
    const [souvenirFilter, setSouvenirFilter] = useState('all');
    const [collectionPage, setCollectionPage] = useState(1);
    const [expandedAssetGroups, setExpandedAssetGroups] = useState(() => new Set());
    const [holdingsView, setHoldingsView] = useState('table');

    useEffect(() => {
        setCollectionPage(1);
    }, [skins, search, exterior, profitFilter, priceFreshnessFilter, weaponFilter, rarityFilter, stattrakFilter, souvenirFilter]);

    const collectionPageSize = 48;

    const transactionCurrency = ['USD', 'EUR', 'GBP', 'DKK'].includes(currency)
        ? currency
        : 'EUR';

    const postSkinTransaction = async (skinId, type, amount, notes, quantity = 1) => {
        try {
            const isSteam = game === 'steam';
            const url = isSteam
                ? `/steam-community/items/${skinId}/${type}`
                : `/${game}/skins/${skinId}/${type}`;

            const payload = {
                amount,
                fee: 0,
                currency: transactionCurrency,
                occurred_at: new Date().toISOString(),
                notes,
            };

            if (isSteam) {
                payload.quantity = quantity;
            }

            const response = await axios.post(url, payload, {
                headers: { Accept: 'application/json' },
            });

            if (isSteam) {
                if (type === 'sell') {
                    setPortfolioSkins((current) => current
                        .map((item) => item.id === skinId
                            ? {
                                ...item,
                                quantity: Math.max(
                                    0,
                                    Number(item.quantity || 1) - quantity
                                ),
                            }
                            : item
                        )
                        .filter((item) => Number(item.quantity || 0) > 0)
                    );
                }
                return;
            }

            if (type === 'purchase') {
                const accounting = response.data.accounting || {};

                setPortfolioSkins((current) => current.map((item) =>
                    item.id === skinId
                        ? {
                            ...item,
                            purchase_price: amount,
                            purchase_currency: transactionCurrency,
                            received_as_drop: notes === 'Received as drop',
                            drop_transaction_id: notes === 'Received as drop'
                                ? response.data.transaction_id
                                : null,
                            portfolio_cost_basis: accounting.cost_basis ?? item.portfolio_cost_basis,
                            portfolio_profit: accounting.profit ?? item.portfolio_profit,
                            portfolio_return_percent: accounting.return_percent ?? item.portfolio_return_percent,
                        }
                        : item
                ));
            } else if (type === 'sell') {
                setPortfolioSkins((current) =>
                    current.filter((item) => item.id !== skinId)
                );
            }
        } catch (error) {
            const validationMessage = Object.values(
                error.response?.data?.errors || {}
            ).flat()[0];

            window.alert(
                validationMessage ||
                error.response?.data?.message ||
                'The transaction could not be saved. Please try again.'
            );
        }
    };

    const undoDrop = async (transactionId, skinId) => {
        if (!transactionId) return;

        try {
            await axios.delete(`/transactions/${transactionId}`, {
                headers: { Accept: 'application/json' },
            });

            setPortfolioSkins((current) => current.map((item) =>
                item.id === skinId
                    ? {
                        ...item,
                        purchase_price: null,
                        purchase_currency: null,
                        acquired_at: null,
                        received_as_drop: false,
                        drop_transaction_id: null,
                        portfolio_cost_basis: null,
                        portfolio_profit: null,
                        portfolio_return_percent: null,
                    }
                    : item
            ));
        } catch (error) {
            window.alert(
                error.response?.data?.message ||
                'The drop transaction could not be undone.'
            );
        }
    };

    const promptForSkinPrice = (skinId, type) => {
        const isSteam = game === 'steam';
        const label = type === 'purchase' ? 'buy' : 'sell';
        let quantity = 1;

        if (isSteam) {
            const item = portfolioSkins.find((entry) => entry.id === skinId);
            const available = Math.max(1, Number(item?.quantity || 1));

            const enteredQuantity = window.prompt(
                `How many copies do you want to ${type === 'purchase' ? 'record as purchased' : 'sell'}? (1-${available})`,
                String(available)
            );

            if (enteredQuantity === null) return;

            quantity = Number(enteredQuantity.trim());

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > available
            ) {
                window.alert(`Please enter a whole number between 1 and ${available}.`);
                return;
            }
        }

        const entered = window.prompt(
            isSteam
                ? `Enter the total ${label} amount for ${quantity} ${quantity === 1 ? 'copy' : 'copies'} in ${transactionCurrency}:`
                : `Enter the ${label} price in ${transactionCurrency}:`
        );

        if (entered === null) return;

        const amount = Number(entered.trim().replace(',', '.'));

        if (!Number.isFinite(amount) || amount <= 0) {
            window.alert('Please enter a valid amount greater than zero.');
            return;
        }

        postSkinTransaction(
            skinId,
            type,
            amount,
            type === 'purchase'
                ? 'Purchase price set from portfolio'
                : 'Sale recorded from portfolio',
            quantity
        );
    };
    const rustSteamCoverage = useMemo(() => {
        const rustSkins = skins.filter(skin => skin.game === 'rust');
        const marketable = rustSkins.filter(skin => skin.marketable === true);
        const notMarketable = rustSkins.filter(skin => skin.marketable === false);
        const unknown = rustSkins.filter(
            skin => skin.marketable !== true && skin.marketable !== false
        );
        const withSteamPrice = marketable.filter(
            skin => Number(skin.steam_market_price) > 0
        );

        return {
            total: rustSkins.length,
            marketable: marketable.length,
            notMarketable: notMarketable.length,
            unknown: unknown.length,
            withSteamPrice: withSteamPrice.length,
            coverage: marketable.length > 0
                ? Math.round((withSteamPrice.length / marketable.length) * 100)
                : 0,
        };
   }, [skins]);

    const allocationSource = Object.keys(allocation || {}).length
        ? allocation
        : allocations;

    const steamTypeAllocation = useMemo(() => {
        if (game !== 'steam') return [];

        const totals = new Map();

        skins.forEach((skin) => {
            if (
                skin.current_price === null ||
                skin.current_price === undefined ||
                skin.current_price_currency !== 'DKK'
            ) return;

            const label = skin.category || skin.weapon_name || 'Other';
            const quantity = Math.max(1, Number(skin.quantity || 1));
            const value = Number(skin.current_price) * quantity;

            if (!Number.isFinite(value) || value <= 0) return;

            totals.set(label, (totals.get(label) || 0) + value);
        });

        const totalValue = Number(metrics.current_value || 0);

        return Array.from(totals.entries())
            .map(([name, value]) => ({
                name,
                value: Number(value.toFixed(2)),
                percentage: totalValue > 0 ? Number(((value / totalValue) * 100).toFixed(2)) : 0,
            }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 10);
    }, [game, skins, metrics.current_value]);

    const groupedSkins = useMemo(() => {
        const groups = new Map();

        portfolioSkins.forEach((skin) => {
            const key = [
                skin.game || 'cs2',
                skin.market_hash_name,
                skin.float_value ?? '',
                skin.paint_seed ?? '',
                skin.is_stattrak ? 'stattrak' : '',
                skin.is_souvenir ? 'souvenir' : '',
            ].join('|');

            if (!groups.has(key)) {
                groups.set(key, {
                    ...skin,
                    quantity: 0,
                    itemIds: [],
                    totalValue: 0,
                    totalCostBasis: 0,
                    totalProfit: 0,
                    pricedCount: 0,
                    costCount: 0,
                    profitCount: 0,
                    totalPrevious24h: 0,
                    totalPrevious7d: 0,
                    totalCurrent24h: 0,
                    totalCurrent7d: 0,
                    history24hCount: 0,
                    history7dCount: 0,
                    freshCount: 0,
                    agingCount: 0,
                    staleCount: 0,
                    missingCount: 0,
                    oldestPriceUpdatedAt: null,
                    steamMarketTotal: 0,
                    steamMarketCount: 0,
                    latestSteamMarketAt: null,
                    protectedAssets: [],
                    unpricedItemIds: [],
                    assets: [],
                });
            }

            const group = groups.get(key);
            const stackQuantity = skin.game === 'steam'
                ? Math.max(1, Number(skin.quantity || 1))
                : 1;
            group.quantity += stackQuantity;
            group.itemIds.push(skin.id);
            group.assets.push({
                id: skin.id,
                assetId: skin.asset_id,
                purchasePrice: skin.purchase_price,
                has_paid_purchase: Boolean(skin.has_paid_purchase),
                receivedAsDrop: Boolean(skin.received_as_drop),
                dropTransactionId: skin.drop_transaction_id,
                quantity: stackQuantity,
            });

            if (
                skin.purchase_price === null ||
                skin.purchase_price === undefined
            ) {
                group.unpricedItemIds.push(skin.id);
            }

            if (skin.game === 'cs2' && Boolean(skin.trade_protected)) {
                group.protectedAssets.push({
                    id: skin.id,
                    assetId: skin.asset_id,
                    protectionText: skin.trade_protection_text,
                });
            }

            if (
                skin.game === 'rust' &&
                skin.steam_market_price !== null &&
                skin.steam_market_price !== undefined &&
                Number.isFinite(Number(skin.steam_market_price)) &&
                Number(skin.steam_market_price) > 0
            ) {
                group.steamMarketTotal += Number(skin.steam_market_price);
                group.steamMarketCount += 1;

                if (skin.steam_market_price_captured_at) {
                    const observedAt = new Date(skin.steam_market_price_captured_at);

                    if (
                        !Number.isNaN(observedAt.getTime()) &&
                        (
                            !group.latestSteamMarketAt ||
                            observedAt > new Date(group.latestSteamMarketAt)
                        )
                    ) {
                        group.latestSteamMarketAt = skin.steam_market_price_captured_at;
                    }
                }
            }

            if (
                skin.current_price !== null &&
                skin.current_price_currency === 'DKK'
            ) {
                group.totalValue += Number(skin.current_price) * stackQuantity;
                group.pricedCount += stackQuantity;
            }

            if (
                skin.price_change_24h_percent !== null &&
                skin.price_change_24h_percent !== undefined &&
                skin.current_price !== null &&
                skin.current_price_currency === 'DKK'
            ) {
                const current = Number(skin.current_price);
                const previous = current / (
                    1 + Number(skin.price_change_24h_percent) / 100
                );

                if (Number.isFinite(previous) && previous > 0) {
                    group.totalPrevious24h += previous * stackQuantity;
                    group.totalCurrent24h += current * stackQuantity;
                    group.history24hCount += stackQuantity;
                }
            }

            if (
                skin.price_change_7d_percent !== null &&
                skin.price_change_7d_percent !== undefined &&
                skin.current_price !== null &&
                skin.current_price_currency === 'DKK'
            ) {
                const current = Number(skin.current_price);
                const previous = current / (
                    1 + Number(skin.price_change_7d_percent) / 100
                );

                if (Number.isFinite(previous) && previous > 0) {
                    group.totalPrevious7d += previous * stackQuantity;
                    group.totalCurrent7d += current * stackQuantity;
                    group.history7dCount += stackQuantity;
                }
            }

            const freshness = skin.price_freshness || 'missing';

            if (skin.price_updated_at) {
                const updatedAt = new Date(skin.price_updated_at);

                if (
                    !Number.isNaN(updatedAt.getTime()) &&
                    (
                        !group.oldestPriceUpdatedAt ||
                        updatedAt < new Date(group.oldestPriceUpdatedAt)
                    )
                ) {
                    group.oldestPriceUpdatedAt = skin.price_updated_at;
                }
            }

            if (freshness === 'fresh') group.freshCount += stackQuantity;
            else if (freshness === 'aging') group.agingCount += stackQuantity;
            else if (freshness === 'stale') group.staleCount += stackQuantity;
            else group.missingCount += stackQuantity;

            const cost = skin.portfolio_cost_basis;
            const profit = skin.portfolio_profit;

            if (cost !== null && cost !== undefined) {
                group.totalCostBasis += Number(cost) * stackQuantity;
                group.costCount += stackQuantity;
            }

            if (profit !== null && profit !== undefined) {
                group.totalProfit += Number(profit) * stackQuantity;
                group.profitCount += stackQuantity;
            }
        });

        let result = Array.from(groups.values());

        result = result.filter((skin) => {
            const matchesSearch = skin.market_hash_name
                ?.toLowerCase()
                .includes(search.toLowerCase());

            const matchesExterior =
                exterior === 'all' || skin.exterior === exterior;

            const matchesWeapon =
                weaponFilter === 'all' || skin.weapon === weaponFilter;

            const matchesRarity =
                rarityFilter === 'all' || skin.rarity === rarityFilter;

            const matchesStatTrak =
                stattrakFilter === 'all'
                || (stattrakFilter === 'yes' && Boolean(skin.is_stattrak))
                || (stattrakFilter === 'no' && !skin.is_stattrak);

            const matchesSouvenir =
                souvenirFilter === 'all'
                || (souvenirFilter === 'yes' && Boolean(skin.is_souvenir))
                || (souvenirFilter === 'no' && !skin.is_souvenir);

            const accountingComplete =
                skin.profitCount === skin.quantity &&
                skin.costCount === skin.quantity;

            const returnPercent =
                accountingComplete && skin.totalCostBasis > 0
                    ? (skin.totalProfit / skin.totalCostBasis) * 100
                    : null;

            const matchesProfit =
                profitFilter === 'all'
                || (profitFilter === 'profit' && returnPercent > 0)
                || (profitFilter === 'loss' && returnPercent < 0)
                || (profitFilter === 'unknown' && returnPercent === null);

            const matchesPriceFreshness = priceFreshnessFilter === 'all'
                || (priceFreshnessFilter === 'fresh' && skin.freshCount === skin.quantity)
                || (priceFreshnessFilter === 'aging' && skin.agingCount > 0)
                || (priceFreshnessFilter === 'stale' && skin.staleCount > 0)
                || (priceFreshnessFilter === 'missing' && skin.missingCount > 0);

            return (
                matchesSearch &&
                matchesExterior &&
                matchesWeapon &&
                matchesRarity &&
                matchesStatTrak &&
                matchesSouvenir &&
                matchesProfit &&
                matchesPriceFreshness
            );
        });

        if (sort === 'price-high') {
            result.sort((a, b) => b.totalValue - a.totalValue);
        } else if (sort === 'price-low') {
            result.sort((a, b) => a.totalValue - b.totalValue);
        } else if (sort === 'quantity') {
            result.sort((a, b) => b.quantity - a.quantity);
        } else if (sort === 'freshness') {
            result.sort((a, b) => {
                const aCoverage = a.quantity > 0 ? a.freshCount / a.quantity : 0;
                const bCoverage = b.quantity > 0 ? b.freshCount / b.quantity : 0;
                return bCoverage - aCoverage || b.freshCount - a.freshCount;
            });
        } else if (sort === 'profit-high') {
            result.sort((a, b) => b.totalProfit - a.totalProfit);
        } else if (sort === 'profit-low') {
            result.sort((a, b) => a.totalProfit - b.totalProfit);
        } else if (sort === 'float-low') {
            result.sort((a, b) =>
                Number(a.float_value ?? Infinity) -
                Number(b.float_value ?? Infinity)
            );
        } else if (sort === 'acquired-new') {
            result.sort((a, b) =>
                new Date(b.acquired_at || 0) -
                new Date(a.acquired_at || 0)
            );
        } else {
            result.sort((a, b) =>
                (a.market_hash_name || '').localeCompare(b.market_hash_name || '')
            );
        }

        return result;
    }, [
        portfolioSkins,
        search,
        sort,
        exterior,
        profitFilter,
        priceFreshnessFilter,
        weaponFilter,
        rarityFilter,
        stattrakFilter,
        souvenirFilter,
    ]);



 const totalCollectionPages = Math.max(
    1,
    Math.ceil(groupedSkins.length / collectionPageSize)
);

const safeCollectionPage = Math.min(
    collectionPage,
    totalCollectionPages
);

 const visibleGroupedSkins = groupedSkins.slice(
    (safeCollectionPage - 1) * collectionPageSize,
    safeCollectionPage * collectionPageSize
);

    const exteriors = useMemo(() => [...new Set(
        skins.map((skin) => skin.exterior).filter(Boolean)
    )], [skins]);

    const weapons = useMemo(() => [...new Set(
        skins.map((skin) => skin.weapon).filter(Boolean)
    )].sort(), [skins]);

    const rarities = useMemo(() => [...new Set(
        skins.map((skin) => skin.rarity).filter(Boolean)
    )].sort(), [skins]);

    const collectionInsights = useMemo(() => {
        const variants = new Set(
            skins.map((skin) => [
                skin.game || 'cs2',
                skin.market_hash_name,
                skin.float_value ?? '',
                skin.paint_seed ?? '',
                skin.is_stattrak ? 'stattrak' : '',
                skin.is_souvenir ? 'souvenir' : '',
            ].join('|'))
        );

        const countBy = (field) => {
            const counts = {};

            portfolioSkins.forEach((skin) => {
                const value = skin[field] || 'Unknown';
                counts[value] = (counts[value] || 0) + 1;
            });

            return Object.entries(counts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 4);
        };

        return {
            total: skins.length,
            variants: variants.size,
            duplicates: skins.length - variants.size,
            stattrak: skins.filter((skin) => skin.is_stattrak).length,
            souvenir: skins.filter((skin) => skin.is_souvenir).length,
            rarities: countBy('rarity'),
            exteriors: countBy('exterior'),
        };
    }, [skins, portfolioSkins]);

    const allocationData = useMemo(() => {
        if (game === 'steam' && !allocationSource?.[allocationType]?.length) {
            return steamTypeAllocation;
        }

        return allocationSource?.[allocationType] || [];
    }, [allocationSource, allocationType, game, steamTypeAllocation]);
    const allocationTotal = useMemo(
        () => allocationData.reduce((total, item) => total + Number(item.value || 0), 0),
        [allocationData]
    );
    const largestAllocation = useMemo(
        () => allocationData.reduce(
            (largest, item) => Number(item.value || 0) > Number(largest?.value || 0) ? item : largest,
            null
        ),
        [allocationData]
    );
    const topThreeExposure = useMemo(
        () => allocationData.slice(0, 3).reduce(
            (total, item) => total + Number(item.percentage || 0),
            0
        ),
        [allocationData]
    );
    const pricingFreshness = useMemo(() => {
        const counts = { fresh: 0, aging: 0, stale: 0, missing: 0, total: 0 };

        skins.forEach((skin) => {
            const quantity = skin.game === 'steam'
                ? Math.max(1, Number(skin.quantity || 1))
                : 1;
            const status = ['fresh', 'aging', 'stale'].includes(skin.price_freshness)
                ? skin.price_freshness
                : 'missing';

            counts[status] += quantity;
            counts.total += quantity;
        });

        return counts;
    }, [skins]);

    const chartHistory = useMemo(() => {
        const valid = Array.from(
            new Map(history.map((item) => [item.date, item])).values()
        ).sort((a, b) => a.date.localeCompare(b.date));

        if (historyRange === 'daily') {
            const dailyData = [...valid];

            const latestActivityDate = activities
                .map((activity) => activity.date)
                .filter(Boolean)
                .sort()
                .at(-1);

            if (
                latestActivityDate &&
                !dailyData.some((item) => item.date === latestActivityDate) &&
                latestActivityDate > (dailyData[dailyData.length - 1]?.date || '')
            ) {
                dailyData.push({
                    date: latestActivityDate,
                    portfolio_value: null,
                    unrealized_profit: null,
                    owned_items: null,
                    isActivityDate: true,
                });
            }

            return dailyData.map((item) => ({
                ...item,
                label: item.isActivityDate
                    ? ''
                    : new Date(`${item.date}T12:00:00`).toLocaleDateString(
                        'da-DK',
                        { day: 'numeric', month: 'short' }
                    ),
            }));
        }

        const buckets = new Map();

        valid.forEach((item) => {
            const date = new Date(`${item.date}T12:00:00`);
            let key;

            if (historyRange === 'weekly') {
                const monday = new Date(date);
                const day = (monday.getDay() + 6) % 7;
                monday.setDate(monday.getDate() - day);

                key = [
                    monday.getFullYear(),
                    String(monday.getMonth() + 1).padStart(2, '0'),
                    String(monday.getDate()).padStart(2, '0'),
                ].join('-');
            } else {
                key = item.date.slice(0, 7);
            }

            buckets.set(key, item);
        });

        return Array.from(buckets.entries()).map(([key, item]) => ({
            ...item,
            label: historyRange === 'weekly'
                ? new Date(`${key}T12:00:00`).toLocaleDateString(
                    'da-DK',
                    { day: 'numeric', month: 'short' }
                )
                : new Date(`${key}-15T12:00:00`).toLocaleDateString(
                    'da-DK',
                    { month: 'short', year: '2-digit' }
                ),
        }));
    }, [history, historyRange, activities]);

    const hasInvestedCapitalHistory = chartHistory.some((point) =>
        point.invested_capital !== null &&
        point.invested_capital !== undefined &&
        Number.isFinite(Number(point.invested_capital))
    );

    const activityMarkers = useMemo(() => {
        if (!activities.length || !chartHistory.length) return [];

        const groups = new Map();

        const lastValuedPoint = [...chartHistory]
            .reverse()
            .find((point) =>
                point.portfolio_value !== null &&
                point.portfolio_value !== undefined
            );

        activities
            .filter((activity) =>
                ['added', 'removed'].includes(activity.type) &&
                activity.date
            )
            .forEach((activity) => {
                const matchingPoint = chartHistory.find(
                    (point) => point.date >= activity.date
                );

                const markerPoint =
                    matchingPoint || chartHistory[chartHistory.length - 1];

                if (!markerPoint || !lastValuedPoint) return;

                const itemName =
                    activity.market_hash_name || activity.skin_name;

                const key = [
                    activity.date,
                    activity.type,
                    activity.game || 'cs2',
                ].join('|');

                if (!groups.has(key)) {
                    groups.set(key, {
                        x: markerPoint.label,
                        date: activity.date,
                        label: markerPoint.label,
                        portfolio_value: Number(
                            markerPoint.portfolio_value ??
                            lastValuedPoint.portfolio_value
                        ),
                        type: activity.type,
                        game: activity.game || 'cs2',
                        quantity: 0,
                        skin_name: activity.skin_name,
                        market_hash_name: activity.market_hash_name,
                        image_url: activity.image_url,
                        unit_value_dkk: activity.unit_value_dkk,
                        items: [],
                    });
                }

                const group = groups.get(key);
                group.quantity += Number(activity.quantity || 1);
                group.items.push(activity);
            });

        return Array.from(groups.values());
    }, [activities, chartHistory]);

    const bestPerformers = performers?.best || [];
    const worstPerformers = performers?.worst || [];

    const totalProfit = Number(metrics.total_profit || 0);
    const unrealizedProfit = Number(metrics.unrealized_profit || 0);
    const realizedProfit = Number(metrics.realized_profit || 0);
    const totalRoi = Number(metrics.roi || 0);
    const profitTrackingAvailable = metrics.profit_tracking_available !== false;

    const profitPositive = totalProfit >= 0;
    const unrealizedPositive = unrealizedProfit >= 0;
    const realizedPositive = realizedProfit >= 0;

    const pricedCoverage = metrics.total_items
        ? Math.min(
            100,
            (Number(metrics.priced_items || 0) /
                Number(metrics.total_items)) * 100
        )
        : 0;

    const costCoverage = metrics.total_items
        ? Math.min(
            100,
            (Number(metrics.cost_basis_items || 0) /
                Number(metrics.total_items)) * 100
        )
        : 0;

    return (
        <>
            <Head title="My Portfolio" />

            <AppLayout title="My Portfolio">
               <div className="sb-portfolio space-y-6 pb-10">
                    <section className="overflow-hidden rounded-2xl border sv-border sv-surface">
                        <div className="grid gap-6 p-5 sm:p-7 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.72fr)] xl:items-center">
                            <div>
                                <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] sv-accent">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--sv-accent)]" />
                                    {game.toUpperCase()} / Portfolio
                                </div>
                                <h2 className="mt-4 max-w-2xl text-3xl font-semibold leading-[1.08] tracking-[-0.04em] sv-text sm:text-4xl">
                                    {game === 'steam' ? 'Your Steam inventory, in one place.' : 'Your collection, clearly in view.'}
                                </h2>
                                <p className="mt-3 max-w-xl text-sm leading-6 sv-muted">
                                    {game === 'steam'
                                        ? 'Explore your Community items, check available market prices and keep track of what is and is not priced.'
                                        : 'Track market value, invested capital and item performance in one place. Estimated resale value is kept separate from recorded profit and loss.'}
                                </p>
                                {skins.length === 0 && (
                                    <div className="mt-6 rounded-2xl border border-[var(--sv-accent)]/20 bg-[var(--sv-accent-soft)] p-4">
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                            <div>
                                                <p className="text-sm font-semibold sv-text">
                                                    {steamAccount.connected
                                                        ? 'No inventory items have been synced for this workspace yet.'
                                                        : 'Connect your Steam account to load this inventory.'}
                                                </p>
                                                <p className="mt-1 max-w-2xl text-xs leading-5 sv-muted">
                                                    {game === 'steam'
                                                        ? 'This is your Steam Community inventory (app 753, context 6), separate from CS2, Rust and TF2 game inventories.'
                                                        : `This workspace reads your ${game.toUpperCase()} Steam game inventory. Sync it after connecting Steam, and make sure the game inventory is public.`}
                                                </p>
                                            </div>
                                            {steamAccount.connected ? (
                                                <button
                                                    type="button"
                                                    onClick={() => router.post(game === 'steam' ? '/steam/community-sync' : '/steam/sync', game === 'steam' ? {} : { game })}
                                                    className="inline-flex shrink-0 items-center justify-center rounded-xl border sv-border bg-[var(--sv-accent)] px-4 py-2.5 text-xs font-semibold text-white transition hover:brightness-110"
                                                >
                                                    Sync {game === 'steam' ? 'Steam Community' : game.toUpperCase()} inventory
                                                </button>
                                            ) : (
                                                <Link
                                                    href="/steam"
                                                    className="inline-flex shrink-0 items-center justify-center rounded-xl border sv-border bg-[var(--sv-accent)] px-4 py-2.5 text-xs font-semibold text-white transition hover:brightness-110"
                                                >
                                                    Connect Steam
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                )}
                                <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-medium">
                                    <span className="rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 sv-text">{metrics.total_items ?? skins.length} items tracked</span>
                                    <span className="rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 sv-text">{number(pricedCoverage)}% priced coverage</span>
                                    
                                </div>
                            </div>
                            <div className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-5 sm:p-6">
                                <div className="flex items-center justify-between gap-3">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.17em] sv-muted">Estimated collection value</p>
                                    <Wallet size={18} className="sv-accent" />
                                </div>
                                <p className="mt-3 break-words text-3xl font-semibold tracking-tight sv-text sm:text-4xl">{formatMoney(metrics.current_value)}</p>
                                <div className="mt-5 flex items-center justify-between border-t sv-border pt-3">
                                    <span className="text-xs sv-muted">Owned items</span>
                                    <span className="text-sm font-semibold sv-text">{metrics.total_items ?? skins.length}</span>
                                </div>
                                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--sv-surface-hover)]">
                                    <div className="h-full rounded-full bg-[var(--sv-accent-strong)] transition-[width]" style={{ width: `${pricedCoverage}%` }} />
                                </div>
                                <p className="mt-2 text-[10px] sv-muted">Items with available market pricing</p>
                                <div className="mt-4 flex items-center justify-between text-xs">
                                    <span className="sv-muted">Known purchase costs</span>
                                    <span className="font-medium sv-text">{number(costCoverage)}%</span>
                                </div>
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--sv-surface-hover)]">
                                    <div className="h-full rounded-full bg-[var(--sv-chart-2)] transition-[width]" style={{ width: `${costCoverage}%` }} />
                                </div>
                                <p className="mt-2 text-[10px] sv-muted">Items with a complete purchase cost</p>
                            </div>
                        </div>
                    </section>

                    <nav className="sb-portfolio-nav" aria-label="Portfolio sections">
                        <a href="#portfolio-performance">Performance</a>
                        <a href="#portfolio-breakdown">Allocation &amp; movers</a>
                        <a href="#portfolio-holdings">Holdings</a>
                    </nav>

                    {metrics.accounting_complete === false && profitTrackingAvailable && (
                        <div className="relative flex items-start gap-3 overflow-hidden rounded-2xl border border-amber-300/20 bg-gradient-to-r from-amber-400/[0.10] via-amber-400/[0.045] to-transparent px-5 py-4 shadow-[0_12px_35px_rgba(0,0,0,0.16)]">
                            <AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-300" />
                            <div>
                                <p className="text-xs font-semibold text-amber-200">
                                    Portfolio accounting is incomplete
                                </p>
                                <p className="mt-1 text-xs leading-5 text-amber-100/60">
                                    {metrics.incomplete_cost_basis_items || 0} item(s) have incomplete purchase cost data.
                                    {metrics.incomplete_realized_sales
                                        ? ` ${metrics.incomplete_realized_sales} sold item(s) also have incomplete sale data.`
                                        : ''}
                                    These items are excluded from cost-based profit and ROI calculations.
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                        {game === 'steam' && (
                            <div className="col-span-full mb-1 flex items-start gap-3 rounded-2xl border border-sky-300/20 bg-gradient-to-r from-sky-400/[0.10] via-sky-400/[0.045] to-transparent px-5 py-4 text-xs leading-6 text-sky-100/80 shadow-[0_12px_35px_rgba(0,0,0,0.16)]">
                                Steam Community collection value uses current market prices. Profit and return tracking are unavailable until purchase-cost data is recorded.
                            </div>
                        )}

                        <StatCard
                            label="Lifetime invested capital"
                            value={profitTrackingAvailable ? formatMoney(metrics.total_invested) : '—'}
                            detail={`${metrics.cost_basis_items ?? 0} items with complete purchase costs`}
                            icon={Layers3}
                        />
                        <StatCard
                            label="Total profit / loss"
                            value={profitTrackingAvailable ? formatMoney(totalProfit) : '—'}
                            detail="Realised and unrealised combined"
                            icon={totalProfit >= 0 ? TrendingUp : TrendingDown}
                            positive={profitPositive}
                        />
                        <StatCard
                            label="Total portfolio ROI"
                            value={profitTrackingAvailable ? percent(totalRoi) : '—'}
                            detail="Total profit ÷ lifetime invested capital"
                            icon={Activity}
                            positive={profitPositive}
                        />
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="group relative isolate overflow-hidden rounded-[22px] border border-emerald-300/[0.24] bg-[radial-gradient(ellipse_at_100%_0%,rgba(52,211,153,0.16),transparent_42%),linear-gradient(135deg,#173b35_0%,#14242c_48%,#111525_100%)] p-5 shadow-[0_18px_48px_rgba(0,0,0,0.24)] ring-1 ring-emerald-200/[0.04] transition duration-300 hover:-translate-y-0.5 hover:border-emerald-200/30">
                            <div className="flex items-center justify-between">
                                <p className="text-xs text-zinc-500">Unrealised performance</p>
                                <TrendingUp size={17} className="text-zinc-500" />
                            </div>
                            <p className={`mt-3 text-2xl font-bold ${
                                unrealizedPositive ? 'text-emerald-400' : 'text-rose-400'
                            }`}>
                                {profitTrackingAvailable ? formatMoney(unrealizedProfit) : '—'}
                            </p>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs text-zinc-500">
                                    {metrics.unrealized_items || 0} owned items with complete data
                                </span>
                                <ReturnBadge value={metrics.unrealized_roi} />
                            </div>
                            <p className="mt-2 text-[10px] text-zinc-600">
                                Unrealised profit ÷ invested capital in owned items.
                            </p>
                        </div>
<div className="group relative isolate overflow-hidden rounded-[26px] border border-violet-300/[0.20] bg-gradient-to-br from-[#292044] via-[#1b1933] to-[#111525] p-6 shadow-[0_24px_65px_rgba(0,0,0,0.24)] ring-1 ring-violet-200/[0.04] transition duration-300 hover:-translate-y-0.5 hover:border-violet-200/30">
                            <div className="flex items-center justify-between">
                                <p className="text-xs text-zinc-500">Realised performance</p>
                                <TrendingDown size={17} className="text-zinc-500" />
                            </div>
                            <p className={`mt-3 text-2xl font-bold ${
                                realizedPositive ? 'text-emerald-400' : 'text-rose-400'
                            }`}>
                                {profitTrackingAvailable ? formatMoney(realizedProfit) : '—'}
                            </p>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs text-zinc-500">
                                    {metrics.realized_sales || 0} recorded sales
                                </span>
                                <ReturnBadge value={metrics.realized_roi} />
                            </div>
                            <p className="mt-2 text-[10px] text-zinc-600">
                                Realised profit ÷ invested capital in sold items.
                            </p>
                        </div>
                    </div>

                    <div id="portfolio-performance" className="sb-deferred-section">
                    <Panel
                        title="Portfolio performance history"
                        subtitle={`Daily portfolio snapshots. Values displayed in ${currency}. Weekly and monthly views show the latest snapshot in each period.`}
                    >
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex gap-2">
                                {[
                                    ['daily', 'Daily'],
                                    ['weekly', 'Weekly'],
                                    ['monthly', 'Monthly'],
                                ].map(([value, label]) => (
                                    <button
                                        key={value}
                                        onClick={() => setHistoryRange(value)}
                                        className={`rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all duration-200 ${
    historyRange === value
        ? 'border-violet-400/25 bg-violet-400/[0.12] text-violet-200 shadow-lg shadow-violet-950/10'
        : 'border-white/[0.06] bg-white/[0.03] text-zinc-400 hover:border-white/15 hover:bg-white/[0.07]'
}`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {hasInvestedCapitalHistory && (
                                    <button
                                        type="button"
                                        onClick={() => setShowInvestedCapital((visible) => !visible)}
                                        className={`sb-portfolio-chart-toggle ${showInvestedCapital ? 'is-active' : ''}`}
                                        aria-pressed={showInvestedCapital}
                                    >
                                        <span className="sb-portfolio-chart-key" />
                                        Invested capital
                                    </button>
                                )}
                                <span className="text-xs text-zinc-500">
                                    {chartHistory.length} data points
                                </span>
                            </div>
                        </div>

                        {chartHistory.length > 0 ? (
                            <div className="h-80 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart data={chartHistory} margin={{ top: 12, right: 16, left: 4, bottom: 2 }}>
                                        <defs>
                                            <linearGradient id="portfolioValueGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="var(--sv-accent)" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="var(--sv-accent)" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid vertical={false} stroke="var(--sv-chart-grid)" strokeDasharray="3 5" />
                                        <XAxis
                                            dataKey="label"
                                            ticks={chartHistory
                                                .filter((item) => !item.isActivityDate)
                                                .map((item) => item.label)}
                                            stroke="var(--sv-muted)"
                                            tick={{ fontSize: 11 }}
                                            tickLine={false}
                                            axisLine={false}
                                            interval="preserveStartEnd"
                                        />
                                        <YAxis
                                            stroke="var(--sv-muted)"
                                            tick={{ fontSize: 11 }}
                                            tickFormatter={value => formatMoney(value)}
                                            tickLine={false}
                                            axisLine={false}
                                            width={88}
                                        />
                                        <Tooltip
                                            labelFormatter={(label) => {
                                                const date = chartHistory.find((item) => item.label === label)?.date;
                                                return date ? new Date(`${date}T12:00:00`).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric" }) : label;
                                            }}
                                            contentStyle={{
                                                background: 'var(--sv-surface)',
                                                border: '1px solid var(--sv-border-strong)',
                                                borderRadius: 12,
                                                color: 'var(--sv-text)',
                                            }}
                                            cursor={{ stroke: "var(--sv-accent)", strokeDasharray: "4 4", strokeOpacity: 0.35 }}
                                            filterNull
                                            formatter={(value, name) => {
                                                const numericValue = Number(value);

                                                if (
                                                    value === null ||
                                                    value === undefined ||
                                                    value === '' ||
                                                    !Number.isFinite(numericValue)
                                                ) {
                                                    return null;
                                                }

                                                return [
                                                    formatMoney(numericValue),
                                                    name === 'Invested capital' ? 'Invested capital' : 'Portfolio value',
                                                ];
                                            }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="portfolio_value"
                                            stroke="var(--sv-accent)"
                                            strokeWidth={2}
                                            fill="url(#portfolioValueGradient)"
                                            dot={false}
                                            activeDot={{ r: 5, stroke: "var(--sv-surface)", strokeWidth: 2, fill: "var(--sv-accent)" }}
                                        />
                                        {showInvestedCapital && hasInvestedCapitalHistory && (
                                            <Line
                                                type="monotone"
                                                dataKey="invested_capital"
                                                name="Invested capital"
                                                stroke="var(--sv-chart-2)"
                                                strokeWidth={2}
                                                strokeDasharray="5 5"
                                                dot={false}
                                                activeDot={{ r: 4, stroke: 'var(--sv-surface)', strokeWidth: 2 }}
                                            />
                                        )}
                                        <ActivityMarkerOverlay markers={activityMarkers} onSelect={setSelectedActivity} />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <EmptyChart>
                                No portfolio snapshots yet. Your daily snapshot schedule will populate this chart over time.
                            </EmptyChart>
                        )}

                    </Panel>
                    </div>

                    {selectedActivity && (
                        <Panel
                            title="Portfolio activity"
                            subtitle="Details of the selected collection change."
                        >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                {selectedActivity.image_url && (
                                    <img
                                        src={selectedActivity.image_url}
                                        alt={selectedActivity.market_hash_name || 'Skin'}
                                        loading="lazy"
                                        decoding="async"
                                        className="h-16 w-16 rounded-lg object-cover"
                                    />
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-white">
                                        {selectedActivity.market_hash_name ||
                                            selectedActivity.skin_name ||
                                            'Portfolio activity'}
                                    </p>
                                    <p className="mt-1 text-[11px] sv-muted">
                                        {selectedActivity.date || 'Unknown date'} · {selectedActivity.type || 'Activity'}
                                    </p>
                                </div>
                                <div className="text-sm text-zinc-300">
{selectedActivity.items?.length > 0
    ? 'Added skins'
    : `Quantity: ${selectedActivity.quantity || 1}`}
</div>
                                {selectedActivity.unit_value_dkk != null && (
                                    <div className="text-sm font-semibold text-white">
                                        {formatMoney(
                                            selectedActivity.items?.length > 0
                                                ? selectedActivity.items.reduce(
                                                    (total, item) => total + (
                                                        item.unit_value_dkk != null
                                                            ? Number(item.unit_value_dkk) * Number(item.quantity || 1)
                                                            : 0
                                                    ),
                                                    0
                                                )
                                                : Number(selectedActivity.unit_value_dkk) *
                                                    Number(selectedActivity.quantity || 1)
                                        )}
                                    </div>
                                )}
                                <button
                                    onClick={() => setSelectedActivity(null)}
                                    className="rounded-xl border border-violet-300/20 bg-violet-400/[0.08] px-4 py-2.5 text-xs font-bold text-violet-100 shadow-sm shadow-violet-950/20 transition hover:border-violet-200/40 hover:bg-violet-400/[0.15]"
                                >
                                    Close
                                </button>
                            </div>

                            {selectedActivity.items?.length > 0 && (
                                <div className="mt-4 space-y-3">
                                    <p className="text-sm font-semibold text-white">
                                        Added skins
                                    </p>

                                    {selectedActivity.items.map((item, index) => (
                                        <div
                                            key={item.id || index}
                                            className="group flex items-center gap-4 rounded-2xl border border-white/[0.09] bg-gradient-to-r from-white/[0.055] to-transparent p-4 shadow-inner shadow-black/10 transition-all duration-300 hover:border-violet-300/25 hover:bg-violet-400/[0.035]"
                                        >
                                            {item.image_url && (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.market_hash_name || 'Skin'}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="h-16 w-16 shrink-0 rounded-xl border sv-border bg-[var(--sv-surface)] object-contain p-1 transition-transform duration-300 group-hover:scale-[1.03]"
                                                />
                                            )}

                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-medium text-white">
                                                    {item.market_hash_name || item.skin_name}
                                                </p>
                                                <p className="text-xs text-zinc-500">
                                                    {item.date} · Quantity: {item.quantity || 1}
                                                </p>
                                            </div>

                                            {item.unit_value_dkk != null && (
                                                <span className="text-sm text-zinc-300">
                                                    {formatMoney(Number(item.unit_value_dkk) * Number(item.quantity || 1))}
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Panel>
                    )}

                    <div id="portfolio-breakdown" className="sb-deferred-section grid gap-5 xl:grid-cols-2">
                        <Panel
                            title="Portfolio allocation"
                            subtitle={`Distribution of your collection. Monetary values are displayed in ${currency}.`}
                        >
                            <div className="mb-4 flex flex-wrap gap-2">
                                {(game === 'steam'
                                    ? [['weapons', 'Item types']]
                                    : [
                                        ['weapons', 'Weapons'],
                                        ['rarities', 'Rarities'],
                                        ['exteriors', 'Exterior'],
                                    ]
                                ).map(([value, label]) => (
                                    <button
                                        key={value}
                                        onClick={() => setAllocationType(value)}
                                        className={`rounded-lg px-3 py-2 text-xs transition ${
                                            allocationType === value
                                                ? 'bg-violet-400/15 text-violet-300'
                                                : 'bg-white/5 text-zinc-400 hover:bg-white/10'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>

                            {largestAllocation && allocationTotal > 0 && (
                                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2.5">
                                    <span className="text-xs sv-muted">Largest allocation · {largestAllocation.name}</span>
                                    <span className="text-xs font-semibold sv-text">{number((Number(largestAllocation.value) / allocationTotal) * 100)}%</span>
                                </div>
                            )}

                            {allocationData.length > 0 ? (
                                <>
                                    <div className="h-64">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={allocationData}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={62}
                                                    outerRadius={95}
                                                    paddingAngle={3}
                                                >
                                                    {allocationData.map((entry, index) => (
                                                        <Cell
                                                            key={`${entry.name}-${index}`}
                                                            fill={COLORS[index % COLORS.length]}
                                                        />
                                                    ))}
                                                </Pie>
                                                <Tooltip
                                                    contentStyle={{
                                                        background: 'var(--sv-surface)',
                                                        border: '1px solid var(--sv-border-strong)',
                                                        borderRadius: 12,
                                                        color: 'var(--sv-text)',
                                                    }}
                                                    formatter={(value) => formatMoney(value)}
                                                />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>

                                    <div className="mt-4 space-y-3">
                                        {allocationData.map((item, index) => (
                                            <div
                                                key={`${item.name}-${index}`}
                                                className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.085] bg-gradient-to-r from-white/[0.045] to-white/[0.015] px-3 py-2.5 transition hover:border-violet-400/20 hover:bg-white/[0.045]"
                                            >
                                                <div className="flex min-w-0 items-center gap-2">
                                                    <span
                                                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                                                        style={{
                                                            backgroundColor: COLORS[index % COLORS.length],
                                                        }}
                                                    />
                                                    <span className="truncate text-xs text-zinc-400">
                                                        {item.name}
                                                    </span>
                                                </div>
                                                <span className="shrink-0 text-xs font-medium text-white">
                                                    {formatMoney(item.value)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <EmptyChart>
                                    Allocation data is not available yet.
                                </EmptyChart>
                            )}
                        </Panel>

                        <Panel
                            title="Exposure & pricing quality"
                            subtitle="A practical view of where collection value is concentrated and how current the available prices are."
                        >
                            {allocationData.length > 0 ? (
                                <div className="sb-portfolio-exposure-block">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-semibold uppercase tracking-[0.13em] sv-muted">Top three {game === 'steam' ? 'item types' : allocationType === 'weapons' ? 'weapons' : allocationType === 'rarities' ? 'rarity groups' : 'exteriors'}</p>
                                            <p className="mt-2 text-3xl font-semibold tracking-tight sv-text tabular-nums">{number(topThreeExposure)}%</p>
                                        </div>
                                        <span className="sb-portfolio-exposure-mark"><Activity size={18} /></span>
                                    </div>
                                    <div className="sb-portfolio-exposure-track mt-4">
                                        <span style={{ width: `${Math.min(100, topThreeExposure)}%` }} />
                                    </div>
                                    <p className="mt-3 text-xs leading-5 sv-muted">
                                        Share of estimated portfolio value held in the three largest groups. This is a concentration measure, not a prediction of loss.
                                    </p>
                                    {largestAllocation && (
                                        <div className="mt-4 flex items-center justify-between gap-3 border-t sv-border pt-3 text-xs">
                                            <span className="sv-muted">Largest group · {largestAllocation.name}</span>
                                            <strong className="sv-text tabular-nums">{number(largestAllocation.percentage)}%</strong>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <EmptyChart>Exposure will appear when priced holdings are available.</EmptyChart>
                            )}
                            <div className="mt-5 border-t sv-border pt-5">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-semibold sv-text">Price freshness</p>
                                        <p className="mt-1 text-[11px] sv-muted">{pricingFreshness.total.toLocaleString()} item units checked</p>
                                    </div>
                                    <strong className="text-sm sv-text tabular-nums">{pricingFreshness.total ? number((pricingFreshness.fresh / pricingFreshness.total) * 100) : '0'}% fresh</strong>
                                </div>
                                <div className="sb-portfolio-freshness-track mt-4">
                                    {['fresh', 'aging', 'stale', 'missing'].map((status) => (
                                        <span key={status} className={`is-${status}`} style={{ width: pricingFreshness.total ? `${(pricingFreshness[status] / pricingFreshness.total) * 100}%` : '0%' }} />
                                    ))}
                                </div>
                                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {[
                                        ['Fresh', pricingFreshness.fresh, 'is-fresh'],
                                        ['Aging', pricingFreshness.aging, 'is-aging'],
                                        ['Stale', pricingFreshness.stale, 'is-stale'],
                                        ['No price', pricingFreshness.missing, 'is-missing'],
                                    ].map(([label, value, tone]) => (
                                        <div key={label} className="sb-portfolio-freshness-stat">
                                            <span className={tone} />
                                            <div><strong>{Number(value).toLocaleString()}</strong><small>{label}</small></div>
                                        </div>
                                    ))}
                                </div>
                                <p className="mt-4 text-[10px] leading-5 sv-muted">Fresh = updated within 24 hours · Aging = within 72 hours · Stale = older than 72 hours. Missing prices are not treated as zero.</p>
                            </div>
                        </Panel>

                    </div>

                    <div className="grid gap-5 xl:grid-cols-2">
                        <Panel
                            title="Best performers"
                            subtitle={`Top-performing skins based on available DKK cost and price data. Values displayed in ${currency}.`}
                        >
                            {bestPerformers.length > 0 ? (
                                <div className="space-y-3">
                                    {bestPerformers.map((item, index) => (
                                        <div
                                            key={item.id ?? ((item.game || 'cs2') + '|' + (item.market_hash_name || index))}
                                            className="group flex min-h-[104px] min-w-0 items-center gap-3 overflow-hidden rounded-2xl border sv-border bg-[var(--sv-surface-secondary)] p-3 transition-colors hover:border-[var(--sv-accent)]/40"
                                        >
                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.market_hash_name || 'Skin'}
                                                    loading="lazy"
                                                    decoding="async"

                                                    className="h-16 w-16 shrink-0 rounded-xl border sv-border bg-[var(--sv-surface)] object-contain p-1 transition-transform duration-300 group-hover:scale-[1.03]"
                                                />
                                            ) : (
                                                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border sv-border bg-[var(--sv-surface)]">
                                                    <Package size={18} className="text-zinc-500" />
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <p className="line-clamp-2 text-xs font-semibold leading-5 sv-text">
                                                    {item.market_hash_name}
                                                </p>
                                                <p className="mt-1 text-[11px] sv-muted">
                                                    Current value: {formatMoney(item.current_value)}
                                                </p>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <p className="text-sm font-bold sv-positive">
                                                    {formatMoney(item.profit)}
                                                </p>
                                                <ReturnBadge value={item.roi} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <EmptyChart>
                                    Best performers will appear when enough purchase and market price data is available.
                                </EmptyChart>
                            )}
                        </Panel>

                        <Panel
                            title="Worst performers"
                            subtitle={`Lowest-performing skins based on available DKK cost and price data. Values displayed in ${currency}.`}
                        >
                            {worstPerformers.length > 0 ? (
                                <div className="space-y-3">
                                    {worstPerformers.map((item, index) => (
                                        <div
                                            key={item.id ?? ((item.game || 'cs2') + '|' + (item.market_hash_name || index))}
                                            className="group flex min-h-[104px] min-w-0 items-center gap-3 overflow-hidden rounded-2xl border sv-border bg-[var(--sv-surface-secondary)] p-3 transition-colors hover:border-[var(--sv-accent)]/40"
                                        >
                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.market_hash_name || 'Skin'}
                                                    loading="lazy"
                                                    decoding="async"

                                                    className="h-16 w-16 shrink-0 rounded-xl border sv-border bg-[var(--sv-surface)] object-contain p-1 transition-transform duration-300 group-hover:scale-[1.03]"
                                                />
                                            ) : (
                                                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border sv-border bg-[var(--sv-surface)]">
                                                    <Package size={18} className="text-zinc-500" />
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <p className="line-clamp-2 text-xs font-semibold leading-5 sv-text">
                                                    {item.market_hash_name}
                                                </p>
                                                <p className="mt-1 text-[11px] sv-muted">
                                                    Current value: {formatMoney(item.current_value)}
                                                </p>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <p className="text-sm font-bold sv-negative">
                                                    {formatMoney(item.profit)}
                                                </p>
                                                <ReturnBadge value={item.roi} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <EmptyChart>
                                    Worst performers will appear when enough purchase and market price data is available.
                                </EmptyChart>
                            )}
                        </Panel>
                    </div>

                    <details className="sb-portfolio-details">
                        <summary>
                            <span>Profit and loss history</span>
                            <span className="sb-portfolio-details-hint">More performance detail</span>
                        </summary>
                    <Panel
                        title="Profit and loss breakdown"
                        subtitle={`Unrealised profit and loss over time. Values displayed in ${currency}.`}
                    >
                        {chartHistory.some(item =>
                            item.unrealized_profit !== null &&
                            item.unrealized_profit !== undefined
                        ) ? (
                            <div className="relative h-80 overflow-hidden rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-3 sm:p-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart data={chartHistory} margin={{ top: 12, right: 16, left: 4, bottom: 2 }}>
                                        <CartesianGrid vertical={false} stroke="var(--sv-chart-grid)" strokeDasharray="3 5" />
                                        <XAxis
                                            dataKey="label"
                                            stroke="var(--sv-muted)"
                                            tick={{ fontSize: 11 }}
                                            tickLine={false}
                                            axisLine={false}
                                        />
                                        <YAxis
                                            stroke="var(--sv-muted)"
                                            tick={{ fontSize: 11 }}
                                            tickFormatter={value => formatMoney(value)}
                                            tickLine={false}
                                            axisLine={false}
                                            width={88}
                                        />
                                        <ReferenceLine y={0} stroke="var(--sv-chart-grid)" strokeDasharray="4 4" />
                                        <Tooltip
                                            labelFormatter={(label) => {
                                                const date = chartHistory.find((item) => item.label === label)?.date;
                                                return date ? new Date(`${date}T12:00:00`).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric" }) : label;
                                            }}
                                            contentStyle={{
                                                background: 'var(--sv-surface)',
                                                border: '1px solid var(--sv-border-strong)',
                                                borderRadius: 12,
                                                color: 'var(--sv-text)',
                                            }}
                                            cursor={{ stroke: "var(--sv-accent)", strokeDasharray: "4 4", strokeOpacity: 0.35 }}
                                            formatter={(value) => [
                                                formatMoney(value),
                                                'Profit / loss',
                                            ]}
                                        />
                                        <Bar
                                            dataKey="unrealized_profit"
                                            name="Unrealised profit"
                                            radius={[4, 4, 0, 0]}
                                        >
                                            {chartHistory.map((entry, index) => (
                                                <Cell
                                                    key={entry.date || index}
                                                    fill={Number(entry.unrealized_profit) >= 0
                                                        ? 'var(--sv-positive)'
                                                        : 'var(--sv-negative)'}
                                                />
                                            ))}
                                        </Bar>
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <EmptyChart>
                                Profit and loss history will appear as portfolio snapshots are collected.
                            </EmptyChart>
                        )}
                    </Panel>

                    </details>

                    <details className="sb-portfolio-details">
                        <summary>
                            <span>Collection breakdown</span>
                            <span className="sb-portfolio-details-hint">Rarity, exterior and duplicate counts</span>
                        </summary>
                    <Panel
                        title="Collection insights"
                        subtitle="A breakdown of the skins and variants in your collection."
                    >
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <div className="group relative overflow-hidden rounded-2xl border border-violet-300/[0.14] bg-gradient-to-br from-[#24213a] via-[#191b30] to-[#121625] p-5 shadow-[0_16px_40px_rgba(0,0,0,0.20)] transition-all duration-300 hover:-translate-y-1 hover:border-violet-300/35 hover:shadow-xl hover:shadow-violet-950/20">
                                <p className="text-xs text-zinc-500">Total items</p>
                                <p className="mt-2 text-3xl font-black tracking-tight text-white">
                                    {collectionInsights.total}
                                </p>
                            </div>
                            <div className="relative overflow-hidden rounded-2xl border border-cyan-300/[0.13] bg-gradient-to-br from-[#172b38] via-[#171d30] to-[#111625] p-5 shadow-[0_16px_40px_rgba(0,0,0,0.18)]">
                                <p className="text-xs text-zinc-500">Unique variants</p>
                                <p className="mt-2 text-3xl font-black tracking-tight text-white">
                                    {collectionInsights.variants}
                                </p>
                            </div>
                            <div className="relative overflow-hidden rounded-2xl border border-cyan-300/[0.13] bg-gradient-to-br from-[#172b38] via-[#171d30] to-[#111625] p-5 shadow-[0_16px_40px_rgba(0,0,0,0.18)]">
                                <p className="text-xs text-zinc-500">Duplicate variants</p>
                                <p className="mt-2 text-3xl font-black tracking-tight text-white">
                                    {collectionInsights.duplicates}
                                </p>
                            </div>
                            <div className="relative overflow-hidden rounded-2xl border border-cyan-300/[0.13] bg-gradient-to-br from-[#172b38] via-[#171d30] to-[#111625] p-5 shadow-[0_16px_40px_rgba(0,0,0,0.18)]">
                                <p className="text-xs text-zinc-500">StatTrak / Souvenir</p>
                                <p className="mt-2 text-3xl font-black tracking-tight text-white">
                                    {collectionInsights.stattrak} / {collectionInsights.souvenir}
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 grid gap-5 sm:grid-cols-2">
                            <div>
                                <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-violet-300">
                                    Most common rarities
                                </p>
                                <div className="space-y-2">
                                    {collectionInsights.rarities.map(([name, count]) => (
                                        <div
                                            key={name}
                                            className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3 text-xs transition hover:border-violet-300/20 hover:bg-violet-400/[0.04]"
                                        >
                                            <span className="text-zinc-400">{name}</span>
                                            <span className="font-medium text-white">{count}</span>
                                        </div>
                                    ))}
                                    {collectionInsights.rarities.length === 0 && (
                                        <p className="text-xs text-zinc-500">No rarity data available.</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <p className="mb-3 text-xs font-semibold text-zinc-400">
                                    Most common exteriors
                                </p>
                                <div className="space-y-2">
                                    {collectionInsights.exteriors.map(([name, count]) => (
                                        <div
                                            key={name}
                                            className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3 text-xs transition hover:border-violet-300/20 hover:bg-violet-400/[0.04]"
                                        >
                                            <span className="text-zinc-400">{name}</span>
                                            <span className="font-medium text-white">{count}</span>
                                        </div>
                                    ))}
                                    {collectionInsights.exteriors.length === 0 && (
                                        <p className="text-xs text-zinc-500">No exterior data available.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </Panel>

                    </details>

                    <div id="portfolio-holdings" className="sb-deferred-section">
                    <Panel
                        title="Holdings"
                        subtitle={game === 'steam'
                            ? `Your grouped Steam Community inventory with estimated market value, available price coverage and item status. Values displayed in ${currency}.`
                            : `Your grouped inventory with estimated market value, recorded cost basis and item-level return. Unpriced or incomplete records stay clearly marked. Values displayed in ${currency}.`}
                    >
                        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="relative sm:col-span-2">
                                <Search
                                    size={16}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                                />
                                <input
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                    placeholder={game === 'steam' ? 'Search Steam inventory...' : 'Search skins...'}
                                    className="w-full rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#202238] to-[#151827] py-3.5 pl-11 pr-4 text-sm text-white shadow-[inset_0_2px_8px_rgba(0,0,0,0.22)] outline-none transition duration-200 placeholder:text-zinc-500 hover:border-violet-300/25 focus:border-violet-300/55 focus:ring-4 focus:ring-violet-400/[0.09]"
                                />
                            </div>

                            <select
                                value={sort}
                                onChange={event => setSort(event.target.value)}
                                className="w-full rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#202238] to-[#151827] px-3.5 py-3.5 text-sm text-zinc-200 shadow-[inset_0_2px_8px_rgba(0,0,0,0.20)] outline-none transition duration-200 hover:border-violet-300/25 focus:border-violet-300/55 focus:ring-4 focus:ring-violet-400/[0.09]"
                            >
                                <option value="name">Name</option>
                                <option value="price-high">Highest value</option>
                                <option value="price-low">Lowest value</option>
                                <option value="quantity">Quantity</option>
                                <option value="freshness">Best price freshness</option>
                                {game !== 'steam' && (
                                    <>
                                        <option value="profit-high">Highest profit</option>
                                        <option value="profit-low">Lowest profit</option>
                                        <option value="float-low">Lowest float</option>
                                        <option value="acquired-new">Recently acquired</option>
                                    </>
                                )}
                            </select>

                            <select
                                value={priceFreshnessFilter}
                                onChange={event => setPriceFreshnessFilter(event.target.value)}
                                aria-label="Filter by price freshness"
                                className="w-full rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#202238] to-[#151827] px-3.5 py-3.5 text-sm text-zinc-200 shadow-[inset_0_2px_8px_rgba(0,0,0,0.20)] outline-none transition focus:border-[var(--sv-accent)]"
                            >
                                <option value="all">All price statuses</option>
                                <option value="fresh">Fully fresh</option>
                                <option value="aging">Contains aging prices</option>
                                <option value="stale">Contains stale prices</option>
                                <option value="missing">Contains unpriced items</option>
                            </select>

                            {game === 'steam' ? (
                                <select
                                    value={weaponFilter}
                                    onChange={event => setWeaponFilter(event.target.value)}
                                    aria-label="Filter by Steam item type"
                                    className="w-full rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#202238] to-[#151827] px-3.5 py-3.5 text-sm text-zinc-200 shadow-[inset_0_2px_8px_rgba(0,0,0,0.20)] outline-none transition focus:border-[var(--sv-accent)]"
                                >
                                    <option value="all">All item types</option>
                                    {weapons.map(value => (
                                        <option key={value} value={value}>{value}</option>
                                    ))}
                                </select>
                            ) : (
                            <details className="sb-portfolio-filter-details sm:col-span-2 lg:col-span-4">
                                <summary>More filters <span>Exterior, weapon, rarity and item attributes</span></summary>
                                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <select
                                value={exterior}
                                onChange={event => setExterior(event.target.value)}
                                className="w-full rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#202238] to-[#151827] px-3.5 py-3.5 text-sm text-zinc-200 shadow-[inset_0_2px_8px_rgba(0,0,0,0.20)] outline-none transition duration-200 hover:border-violet-300/25 focus:border-violet-300/55 focus:ring-4 focus:ring-violet-400/[0.09]"
                            >
                                <option value="all">All exteriors</option>
                                {exteriors.map(value => (
                                    <option key={value} value={value}>{value}</option>
                                ))}
                            </select>

                            <select
                                value={weaponFilter}
                                onChange={event => setWeaponFilter(event.target.value)}
                                className="w-full rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#202238] to-[#151827] px-3.5 py-3.5 text-sm text-zinc-200 shadow-[inset_0_2px_8px_rgba(0,0,0,0.20)] outline-none transition duration-200 hover:border-violet-300/25 focus:border-violet-300/55 focus:ring-4 focus:ring-violet-400/[0.09]"
                            >
                                <option value="all">All weapons</option>
                                {weapons.map(value => (
                                    <option key={value} value={value}>{value}</option>
                                ))}
                            </select>

                            <select
                                value={rarityFilter}
                                onChange={event => setRarityFilter(event.target.value)}
                                className="w-full rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#202238] to-[#151827] px-3.5 py-3.5 text-sm text-zinc-200 shadow-[inset_0_2px_8px_rgba(0,0,0,0.20)] outline-none transition duration-200 hover:border-violet-300/25 focus:border-violet-300/55 focus:ring-4 focus:ring-violet-400/[0.09]"
                            >
                                <option value="all">All rarities</option>
                                {rarities.map(value => (
                                    <option key={value} value={value}>{value}</option>
                                ))}
                            </select>

                            <select
                                value={stattrakFilter}
                                onChange={event => setStattrakFilter(event.target.value)}
                                className="w-full rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#202238] to-[#151827] px-3.5 py-3.5 text-sm text-zinc-200 shadow-[inset_0_2px_8px_rgba(0,0,0,0.20)] outline-none transition duration-200 hover:border-violet-300/25 focus:border-violet-300/55 focus:ring-4 focus:ring-violet-400/[0.09]"
                            >
                                <option value="all">StatTrak: All</option>
                                <option value="yes">StatTrak only</option>
                                <option value="no">Non-StatTrak</option>
                            </select>

                            <select
                                value={souvenirFilter}
                                onChange={event => setSouvenirFilter(event.target.value)}
                                className="w-full rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#202238] to-[#151827] px-3.5 py-3.5 text-sm text-zinc-200 shadow-[inset_0_2px_8px_rgba(0,0,0,0.20)] outline-none transition duration-200 hover:border-violet-300/25 focus:border-violet-300/55 focus:ring-4 focus:ring-violet-400/[0.09]"
                            >
                                <option value="all">Souvenir: All</option>
                                <option value="yes">Souvenir only</option>
                                <option value="no">Non-Souvenir</option>
                            </select>

                            <select
                                value={profitFilter}
                                onChange={event => setProfitFilter(event.target.value)}
                                className="w-full rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#202238] to-[#151827] px-3.5 py-3.5 text-sm text-zinc-200 shadow-[inset_0_2px_8px_rgba(0,0,0,0.20)] outline-none transition duration-200 hover:border-violet-300/25 focus:border-violet-300/55 focus:ring-4 focus:ring-violet-400/[0.09]"
                            >
                                <option value="all">All profit states</option>
                                <option value="profit">Profitable</option>
                                <option value="loss">At a loss</option>
                                <option value="unknown">Unknown P/L</option>
                            </select>
                                </div>
                            </details>
                            )}
                        </div>

                        {game === 'rust' && (
                            <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
                                <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#1a1c2d] to-[#111321] p-4 shadow-lg shadow-black/10 transition hover:border-violet-400/20">
                                    <p className="text-xs text-zinc-500">Owned Rust assets</p>
                                    <p className="mt-2 text-xl font-bold text-white">{rustSteamCoverage.total}</p>
                                </div>
                                <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#1a1c2d] to-[#111321] p-4 shadow-lg shadow-black/10 transition hover:border-violet-400/20">
                                    <p className="text-xs text-zinc-500">Marketable on Steam</p>
                                    <p className="mt-2 text-xl font-bold text-emerald-400">{rustSteamCoverage.marketable}</p>
                                </div>
                                <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#1a1c2d] to-[#111321] p-4 shadow-lg shadow-black/10 transition hover:border-violet-400/20">
                                    <p className="text-xs text-zinc-500">Not marketable</p>
                                    <p className="mt-2 text-xl font-bold text-white">{rustSteamCoverage.notMarketable}</p>
                                </div>
                                <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#1a1c2d] to-[#111321] p-4 shadow-lg shadow-black/10 transition hover:border-violet-400/20">
                                    <p className="text-xs text-zinc-500">Marketability unknown</p>
                                    <p className="mt-2 text-xl font-bold text-amber-400">{rustSteamCoverage.unknown}</p>
                                </div>
                                <div className="col-span-2 rounded-2xl border border-sky-400/[0.13] bg-gradient-to-br from-[#172431] to-[#111321] p-4 shadow-lg shadow-sky-950/10 lg:col-span-1">
                                    <p className="text-xs text-zinc-500">Steam price coverage</p>
                                    <p className="mt-2 text-xl font-bold text-white">
                                        {rustSteamCoverage.withSteamPrice} / {rustSteamCoverage.marketable}
                                    </p>
                                    <p className="mt-1 text-xs text-zinc-500">
                                        {rustSteamCoverage.coverage}% of marketable assets
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2 text-xs sv-muted">
                                    <span>Showing {visibleGroupedSkins.length} of {groupedSkins.length} holdings</span>
                                    <span>·</span><span>{number(groupedSkins.reduce((sum, item) => sum + item.freshCount, 0))} fresh units</span>
                                    <span>·</span><span>{number(groupedSkins.reduce((sum, item) => sum + item.missingCount, 0))} unpriced units</span>
                                    <span>·</span><span>Page {safeCollectionPage} of {totalCollectionPages}</span>
                                </div>
                                <div className="inline-flex rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-1">
                                    <button type="button" onClick={() => setHoldingsView('table')} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${holdingsView === 'table' ? 'bg-[var(--sv-accent-soft)] sv-accent' : 'sv-muted'}`}>Table</button>
                                    <button type="button" onClick={() => setHoldingsView('cards')} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${holdingsView === 'cards' ? 'bg-[var(--sv-accent-soft)] sv-accent' : 'sv-muted'}`}>Detailed cards</button>
                                </div>
                        </div>

                        {visibleGroupedSkins.length > 0 ? (
                            holdingsView === 'table' ? (
                                <div className="sb-portfolio-table-wrap">
                                    <table className="sb-portfolio-table">
                                        <thead><tr>
                                            <th>Holding</th><th>Qty.</th><th>Estimated value</th>{game === 'steam' ? <><th>Price coverage</th><th>Market status</th></> : <><th>Cost basis</th><th>Profit / loss</th><th>ROI</th></>}<th></th>
                                        </tr></thead>
                                        <tbody>
                                            {visibleGroupedSkins.map((skin) => {
                                                const completeProfit = skin.profitCount === skin.quantity && skin.costCount === skin.quantity;
                                                const returnPercent = completeProfit && skin.totalCostBasis > 0 ? (skin.totalProfit / skin.totalCostBasis) * 100 : null;
                                                return (
                                                    <tr key={skin.id ?? ((skin.game || 'cs2') + '|' + (skin.market_hash_name || 'unknown'))}>
                                                        <td>
                                                            <div className="flex min-w-0 items-center gap-3">
                                                                {skin.image_url ? <img src={skin.image_url} alt="" loading="lazy" decoding="async" className="h-12 w-12 shrink-0 rounded-lg bg-[var(--sv-surface-secondary)] object-contain p-1" /> : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--sv-surface-secondary)]"><Package size={17} /></span>}
                                                                <div className="min-w-0"><p className="max-w-[260px] truncate font-semibold sv-text">{skin.market_hash_name}</p><p className="mt-1 text-[11px] sv-muted">{skin.weapon || skin.weapon_name || skin.category || 'Item'}{skin.exterior ? ' · ' + exteriorLabel(skin.exterior) : ''}{skin.is_stattrak ? ' · StatTrak' : ''}{skin.is_souvenir ? ' · Souvenir' : ''}{game !== 'steam' && skin.marketable === false ? ' · Not marketable' : ''}{game !== 'steam' && skin.tradable === false ? ' · Not tradable' : ''}{' · Priced ' + skin.pricedCount + '/' + skin.quantity}</p></div>
                                                            </div>
                                                        </td>
                                                        <td className="tabular-nums">{skin.quantity}</td>
                                                        <td className="font-semibold tabular-nums sv-text">{skin.pricedCount > 0 ? formatMoney(skin.totalValue) : '—'}</td>
                                                        {game === 'steam' ? (
                                                            <>
                                                                <td className="tabular-nums">{skin.pricedCount} / {skin.quantity}</td>
                                                                <td className="text-xs sv-muted">{skin.marketable ? 'Marketable' : 'Not marketable'}{skin.tradable ? ' · Tradable' : ' · Not tradable'}</td>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <td className="tabular-nums">{skin.costCount > 0 ? formatMoney(skin.totalCostBasis) : '—'}</td>
                                                                <td className={`font-semibold tabular-nums ${completeProfit ? (skin.totalProfit >= 0 ? 'sv-positive' : 'sv-negative') : 'sv-muted'}`}>{completeProfit ? formatMoney(skin.totalProfit) : '—'}</td>
                                                                <td><ReturnBadge value={returnPercent} /></td>
                                                            </>
                                                        )}
                                                        <td><button type="button" onClick={() => setHoldingsView('cards')} className="sb-portfolio-manage">Manage</button></td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                            <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                                {visibleGroupedSkins.map(skin => {
                                    const averageCurrentValue =
                                        skin.pricedCount > 0
                                            ? skin.totalValue / skin.pricedCount
                                            : null;

                                    const averageCostBasis =
                                        skin.costCount > 0
                                            ? skin.totalCostBasis / skin.costCount
                                            : null;

                                    const completeProfit =
                                        skin.profitCount === skin.quantity &&
                                        skin.costCount === skin.quantity;

                                    const returnPercent =
                                        completeProfit && skin.totalCostBasis > 0
                                            ? (skin.totalProfit / skin.totalCostBasis) * 100
                                            : null;

                                    const freshnessLabel =
                                        skin.missingCount === skin.quantity
                                            ? 'No price'
                                            : skin.staleCount > 0
                                                ? 'Stale'
                                                : skin.agingCount > 0
                                                    ? 'Aging'
                                                    : 'Fresh';

                                    const freshnessColor =
                                        freshnessLabel === 'Fresh'
                                            ? 'text-emerald-300 bg-emerald-400/10'
                                            : freshnessLabel === 'Aging'
                                                ? 'text-amber-300 bg-amber-400/10'
                                                : freshnessLabel === 'Stale'
                                                    ? 'text-rose-300 bg-rose-400/10'
                                                    : 'text-zinc-400 bg-white/5';

                                    const rarityStyle = getRarityStyle(skin.rarity);
                                    return (
                                        <div
                                            key={skin.id ?? ((skin.game || 'cs2') + '|' + (skin.market_hash_name || 'unknown'))}
                                            className="group relative isolate overflow-hidden rounded-[1.35rem] border border-white/[0.10] bg-[#101321] shadow-[0_18px_55px_rgba(0,0,0,0.22)] transition-all duration-300 hover:-translate-y-1 hover:border-violet-300/30 hover:shadow-[0_24px_65px_rgba(91,70,190,0.16)]"
                                            style={rarityStyle.border}
                                        >
                                            <div className="absolute inset-x-0 top-0 h-1" style={rarityStyle.accent} />
                                            <div className="relative flex gap-4 border-b border-white/[0.07] bg-gradient-to-br from-white/[0.045] via-transparent to-violet-400/[0.035] p-4 sm:p-5">
                                                {skin.image_url ? (
                                                    <img
                                                        src={skin.image_url}
                                                        style={rarityStyle.glow}
                                                        alt={skin.market_hash_name}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="h-28 w-28 shrink-0 rounded-2xl border border-white/[0.12] bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.16),rgba(255,255,255,0.025)_68%)] object-contain p-2 drop-shadow-2xl transition duration-500 group-hover:scale-110 sm:h-32 sm:w-32"
                                                    />
                                                ) : (
                                                    <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-lg bg-white/5">
                                                        <Package size={22} className="text-zinc-600" />
                                                    </div>
                                                )}

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-start justify-between gap-2">
    <p className="line-clamp-2 text-sm font-semibold text-white">
        {skin.market_hash_name}
    </p>

    {skin.advisor?.signal && (
        <div className="group/advisor relative shrink-0">
            <span
                className={`flex h-6 w-6 cursor-help items-center justify-center rounded-full border text-xs font-bold ${
                    skin.advisor.signal === 'consider_selling'
                        ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                        : 'border-sky-400/40 bg-sky-400/10 text-sky-300'
                }`}
            >
                i
            </span>

            <div className="pointer-events-none absolute right-0 top-full z-50 mt-2 hidden w-64 rounded-lg border border-white/10 bg-zinc-900 p-3 text-left shadow-xl group-hover/advisor:block">
                <p className="text-xs font-semibold text-white">
                    {skin.advisor.signal === 'consider_selling'
                        ? 'Potential selling opportunity'
                        : 'Watch for price recovery'}
                </p>

                <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                    {skin.advisor.reason}
                </p>

                <div className="mt-3 space-y-1 border-t border-white/10 pt-2 text-xs">
                    <div className="flex justify-between gap-2">
                        <span className="text-zinc-400">Current value</span>
                        <span className="text-white">
                            {Number(skin.advisor.current_price).toFixed(2)} DKK
                        </span>
                    </div>

                    <div className="flex justify-between gap-2">
                        <span className="text-zinc-400">30-day median</span>
                        <span className="text-white">
                            {Number(skin.advisor.historical_median_30d).toFixed(2)} DKK
                        </span>
                    </div>

                    <div className="flex justify-between gap-2">
                        <span className="text-zinc-400">Difference</span>
                        <span className="text-white">
                            {skin.advisor.premium_percent > 0 ? '+' : ''}
                            {skin.advisor.premium_percent}%
                        </span>
                    </div>

                    <div className="flex justify-between gap-2">
                        <span className="text-zinc-400">7-day trend</span>
                        <span className="text-white">
                            {skin.advisor.trend_percent > 0 ? '+' : ''}
                            {skin.advisor.trend_percent}%
                        </span>
                    </div>
                </div>

                <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
                    Based on historical Skinport asking prices, not confirmed sales.
                    Informational signal, not a guaranteed recommendation.
                </p>
            </div>
        </div>
    )}
</div>
                                                    <p className="mt-1 text-xs text-zinc-500">
                                                        {skin.game === 'rust' ? (skin.weapon_name || skin.category || 'Rust item') : (skin.weapon || skin.weapon_name || 'Unknown weapon')}
                                                        {skin.exterior ? ` · ${exteriorLabel(skin.exterior)}` : ''}
                                                    </p>
                                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                                        <span className="rounded-md bg-white/5 px-2 py-1 text-[10px] text-zinc-400">
                                                            Qty: {skin.quantity}
                                                        </span>
                                                        <span className={`rounded-md px-2 py-1 text-[10px] ${freshnessColor}`}>
                                                            {freshnessLabel}
                                                        </span>
                                                        {skin.is_stattrak && (
                                                            <span className="rounded-md bg-orange-400/10 px-2 py-1 text-[10px] text-orange-300">
                                                                StatTrak
                                                            </span>
                                                        )}
                                                        {skin.is_souvenir && (
                                                            <span className="rounded-md bg-amber-400/10 px-2 py-1 text-[10px] text-amber-300">
                                                                Souvenir
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2.5 border-b border-white/[0.07] bg-black/[0.10] p-3 sm:p-4">
                                                <div className="rounded-xl border border-white/[0.055] bg-white/[0.025] px-3 py-2.5">
                                                    <p className="text-[10px] font-medium uppercase tracking-[0.10em] text-zinc-500">
                                                        Average market value
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold text-white">
                                                        {averageCurrentValue !== null
                                                            ? formatMoney(averageCurrentValue)
                                                            : '—'}
                                                    </p>
                                                </div>
                                                <div className="rounded-xl border border-white/[0.055] bg-white/[0.025] px-3 py-2.5">
                                                    <p className="text-[10px] font-medium uppercase tracking-[0.10em] text-zinc-500">
                                                        Total market value
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold text-white">
                                                        {skin.pricedCount > 0
                                                            ? formatMoney(skin.totalValue)
                                                            : '—'}
                                                    </p>
                                                </div>
                                                <div className="rounded-xl border border-white/[0.055] bg-white/[0.025] px-3 py-2.5">
                                                    <p className="text-[10px] font-medium uppercase tracking-[0.10em] text-zinc-500">
                                                        Average purchase cost ({currency})
                                                    </p>
                                                    <p className="mt-1 text-sm font-medium text-zinc-300">
                                                        {averageCostBasis !== null
                                                            ? formatMoney(averageCostBasis)
                                                            : '—'}
                                                    </p>
                                                </div>
                                                <div className="rounded-xl border border-white/[0.055] bg-white/[0.025] px-3 py-2.5">
                                                    <p className="text-[10px] font-medium uppercase tracking-[0.10em] text-zinc-500">
                                                        Total cost basis
                                                    </p>
                                                    <p className="mt-1 text-sm font-medium text-zinc-300">
                                                        {skin.costCount > 0
                                                            ? formatMoney(skin.totalCostBasis)
                                                            : '—'}
                                                    </p>
                                                </div>
                                            </div>

                                            {skin.game === 'rust' && (
                                                <div className="border-t border-white/[0.07] bg-sky-300/[0.025] px-4 py-4">
                                                    <p className="text-[10px] text-zinc-500">
                                                        Steam Community Market · Average lowest listing
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold text-white">
                                                        {skin.steamMarketCount > 0
                                                            ? `${(skin.steamMarketTotal / skin.steamMarketCount).toFixed(2)} DKK`
                                                            : (skin.marketable === false
                                                                ? 'Not marketable on Steam'
                                                                : skin.marketable === true
                                                                    ? 'No Steam price recorded yet'
                                                                    : 'Steam marketability unknown')}
                                                    </p>
                                                    <p className="mt-1 text-[10px] text-zinc-500">
                                                        {skin.steamMarketCount} of {skin.quantity} assets
                                                        {skin.latestSteamMarketAt
                                                            ? ` · Latest: ${new Date(skin.latestSteamMarketAt).toLocaleString()}`
                                                            : ''}
                                                    </p>
                                                </div>
                                            )}
                                            {skin.game === 'cs2' && skin.protectedAssets.length > 0 && (
                                                <div className="border-t border-amber-300/20 bg-gradient-to-r from-amber-300/[0.09] via-amber-300/[0.035] to-transparent px-4 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <span className="rounded-md bg-amber-400/10 px-2 py-1 text-[10px] font-semibold text-amber-300">
                                                            Trade protected
                                                        </span>
                                                        <span className="text-[10px] text-zinc-500">
                                                            {skin.protectedAssets.length} of {skin.quantity} assets
                                                        </span>
                                                    </div>

                                                    <div className="mt-2 space-y-2">
                                                        {skin.protectedAssets.map((asset) => (
                                                            <div key={asset.id}>
                                                                <p className="text-[10px] text-zinc-500">
                                                                    Asset ID: {asset.assetId}
                                                                </p>
                                                                <p className="mt-1 text-xs text-amber-200">
                                                                    {asset.protectionText || 'Trade protection active'}
                                                                </p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            <div className="flex items-center justify-between border-t border-white/[0.07] bg-gradient-to-r from-white/[0.025] to-transparent px-4 py-4">
                                                <div>
                                                    <p className="text-[10px] text-zinc-500">
                                                        Total profit / loss
                                                    </p>
                                                    <p className={`mt-1 text-sm font-semibold ${
                                                        skin.totalProfit >= 0
                                                            ? 'text-emerald-400'
                                                            : 'text-rose-400'
                                                    }`}>
                                                        {completeProfit
                                                            ? formatMoney(skin.totalProfit)
                                                            : 'Incomplete data'}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[10px] text-zinc-500">ROI</p>
                                                    <div className="mt-1">
                                                        <ReturnBadge value={returnPercent} />
                                                    </div>
                                                </div>
                                            </div>

                                            {skin.assets.some((asset) =>
                                                asset.receivedAsDrop ||
                                                asset.purchasePrice === null ||
                                                asset.purchasePrice === undefined
                                            ) && (
                                                <div className="border-t border-amber-300/15 bg-gradient-to-r from-amber-300/[0.075] via-amber-300/[0.025] to-transparent px-4 py-4">
                                                    <p className="mb-3 text-[11px] text-amber-200">
                                                        {game === 'steam'
                                                            ? 'Record Steam purchases in the transaction ledger. Purchase costs are not yet included in this portfolio’s profit calculations.'
                                                            : 'Manage purchase details for each asset individually.'}
                                                    </p>

                                                    <div className="space-y-3">
                                                        {skin.assets.filter((asset) => asset.receivedAsDrop || asset.purchasePrice === null || asset.purchasePrice === undefined).filter((asset, index) => expandedAssetGroups.has(skin.id) || index < 5).map((asset, index) => {
                                                            const hasNoBuyPrice =
                                                                asset.purchasePrice === null ||
                                                                asset.purchasePrice === undefined;

                                                            if (!asset.receivedAsDrop && !hasNoBuyPrice) {
                                                                return null;
                                                            }

                                                            return (
                                                                <div
                                                                    key={asset.id}
                                                                    className="flex flex-wrap items-center justify-between gap-2"
                                                                >
                                                                    <span className="text-xs text-gray-400">
                                                                        Asset {index + 1}
                                                                    </span>

                                                                    <div className="flex flex-wrap gap-2">
                                                                        {game !== 'steam' && asset.receivedAsDrop ? (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => undoDrop(
                                                                                    asset.dropTransactionId,
                                                                                    asset.id
                                                                                )}
                                                                                className="rounded-lg border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-xs font-medium text-amber-300 transition hover:bg-amber-400/20"
                                                                            >
                                                                                Undo drop
                                                                            </button>
                                                                        ) : (
                                                                            <>
                                                                                {(!asset.has_paid_purchase) && (
                                                                                    <>
                                                                                        {game !== 'steam' && (
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => postSkinTransaction(
                                                                                                    asset.id,
                                                                                                    'purchase',
                                                                                                    0,
                                                                                                    'Received as drop'
                                                                                                )}
                                                                                                className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-400/20"
                                                                                            >
                                                                                                Received as drop
                                                                                            </button>
                                                                                        )}

                                                                                        {game === 'steam' ? (
                                                                                            <Link
                                                                                                href="/steam-community/transactions"
                                                                                                className="rounded-lg border border-sky-400/20 bg-sky-400/10 px-3 py-2 text-xs font-medium text-sky-300 transition hover:bg-sky-400/20"
                                                                                            >
                                                                                                Open transaction ledger
                                                                                            </Link>
                                                                                        ) : (
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => promptForSkinPrice(
                                                                                                    asset.id,
                                                                                                    'purchase'
                                                                                                )}
                                                                                                className="rounded-lg border border-sky-400/20 bg-sky-400/10 px-3 py-2 text-xs font-medium text-sky-300 transition hover:bg-sky-400/20"
                                                                                            >
                                                                                                Set buy price
                                                                                            </button>
                                                                                        )}
                                                                                    </>
                                                                                )}

                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => promptForSkinPrice(
                                                                                        asset.id,
                                                                                        'sell'
                                                                                    )}
                                                                                    className="rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-400/20"
                                                                                >
                                                                                    Set sell price
                                                                                </button>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                        {skin.assets.filter((asset) =>
                                                            asset.receivedAsDrop ||
                                                            asset.purchasePrice === null ||
                                                            asset.purchasePrice === undefined
                                                        ).length > 5 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setExpandedAssetGroups((current) => {
                                                                    const next = new Set(current);
                                                                    if (next.has(skin.id)) {
                                                                        next.delete(skin.id);
                                                                    } else {
                                                                        next.add(skin.id);
                                                                    }
                                                                    return next;
                                                                })}
                                                                className="mt-2 text-xs font-medium text-sky-300 transition hover:text-sky-200"
                                                            >
                                                                {expandedAssetGroups.has(skin.id)
                                                                    ? 'Show less'
                                                                    : `Show ${skin.assets.filter((asset) =>
                                                                        asset.receivedAsDrop ||
                                                                        asset.purchasePrice === null ||
                                                                        asset.purchasePrice === undefined
                                                                    ).length - 5} more`}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-3">
                                                <div className="text-[10px] text-zinc-500">
                                                    {skin.float_value !== null &&
                                                    skin.float_value !== undefined
                                                        ? `Float: ${Number(skin.float_value).toFixed(6)}`
                                                        : 'Float unavailable'}
                                                    {skin.paint_seed !== null &&
                                                    skin.paint_seed !== undefined
                                                        ? ` · Seed: ${skin.paint_seed}`
                                                        : ''}
                                                </div>
                                                {skin.id && game !== 'steam' && (
                                                    <Link
                                                        href={`/${game}/skins/${skin.id}`}
                                                        className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200"
                                                    >
                                                        Details
                                                        <ExternalLink size={12} />
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            )
                        ) : (
                            <EmptyChart>
                                No skins match your current filters.
                            </EmptyChart>
                        )}

                        {totalCollectionPages > 1 && (
                            <div className="mt-6 flex items-center justify-center gap-3">
                                <button
                                    onClick={() => setCollectionPage(page => Math.max(1, page - 1))}
                                    disabled={collectionPage === 1}
                                    className="rounded-xl border border-violet-300/20 bg-gradient-to-r from-violet-400/[0.12] to-cyan-400/[0.07] px-5 py-3 text-xs font-bold text-violet-100 shadow-lg shadow-violet-950/15 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200/40 hover:from-violet-400/[0.20] hover:to-cyan-400/[0.12] disabled:cursor-not-allowed disabled:opacity-30"
                                >
                                    Previous
                                </button>
                                <span className="text-xs text-zinc-500">
                                    {collectionPage} / {totalCollectionPages}
                                </span>
                                <button
                                    onClick={() => setCollectionPage(page => Math.min(totalCollectionPages, page + 1))}
                                    disabled={collectionPage === totalCollectionPages}
                                    className="rounded-xl border border-violet-300/20 bg-gradient-to-r from-violet-400/[0.12] to-cyan-400/[0.07] px-5 py-3 text-xs font-bold text-violet-100 shadow-lg shadow-violet-950/15 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200/40 hover:from-violet-400/[0.20] hover:to-cyan-400/[0.12] disabled:cursor-not-allowed disabled:opacity-30"
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </Panel>
                    </div>
                </div>
            </AppLayout>
        </>
    );
}

