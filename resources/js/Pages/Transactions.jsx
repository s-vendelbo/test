import React, { useEffect, useMemo, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowDownLeft,
    ArrowUpRight,
    Receipt,
    Wallet,
    Coins,
    Package,
    Plus,
    TrendingUp,
    AlertCircle,
    Search,
    CalendarDays,
    X,
} from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import { confirmAction, getAppSettings } from '@/lib/appSettings';

const currencies = ['DKK', 'EUR', 'USD', 'GBP'];

const money = (value, currency = 'DKK') =>
    new Intl.NumberFormat('da-DK', {
        style: 'currency',
        currency,
    }).format(Number(value || 0));


const localDate = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
};

const formatDate = (value) => {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    const parts = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(date);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${values.day} ${values.month} ${values.year}`;
};

function PurchaseForm({ skins = [], steamItems = [], defaultCurrency, game }) {
    const isSteam = game === 'steam';
    const availableItems = isSteam ? steamItems : skins;

    const { data, setData, post, processing, errors, reset } = useForm({
        skin_id: '',
        quantity: '1',
        amount: '',
        fee: '0',
        currency: defaultCurrency || 'EUR',
        occurred_at: localDate(),
        notes: '',
    });

    const selectedItem = availableItems.find(
        item => String(item.id) === String(data.skin_id)
    );

    const amount = Number(data.amount || 0);
    const fee = Number(data.fee || 0);
    const totalCost = amount + fee;

    function submit(event) {
        event.preventDefault();
        if (!selectedItem) return;

        const url = isSteam
            ? '/steam-community/items/' + selectedItem.id + '/purchase'
            : '/' + game + '/skins/' + selectedItem.id + '/purchase';

        post(url, { onSuccess: () => reset() });
    }

    const inputClass =
        'w-full rounded-xl border sv-border bg-[var(--sv-page)] px-3 py-3 text-sm sv-text outline-none focus:border-[var(--sv-accent)]';

    return (
        <form onSubmit={submit} className="sb-transaction-form rounded-2xl border sv-border sv-surface p-5">
            <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-blue-400/10 p-2.5 text-blue-300">
                    <ArrowDownLeft size={18} />
                </div>
                <div>
                    <h2 className="text-sm font-semibold">Record a purchase</h2>
                    <p className="mt-1 text-[11px] text-zinc-500">
                        {isSteam
                            ? 'Record the original cost of Community inventory items.'
                            : 'Add the original cost of an owned skin.'}
                    </p>
                </div>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="mb-2 block text-xs text-zinc-400">
                        {isSteam ? 'Community item' : 'Skin purchased'}
                    </label>
                    <select
                        required
                        value={data.skin_id}
                        onChange={e => setData('skin_id', e.target.value)}
                        className={inputClass}
                    >
                        <option value="">Choose an owned item</option>
                        {availableItems.map(item => (
                            <option key={item.id} value={item.id}>
                                {isSteam
                                    ? (item.market_hash_name || item.name) + ' ? Owned: ' + item.quantity
                                    : item.market_hash_name}
                            </option>
                        ))}
                    </select>
                    {errors.skin && <p className="mt-1 text-xs text-red-400">{errors.skin}</p>}
                    {errors.item && <p className="mt-1 text-xs text-red-400">{errors.item}</p>}
                </div>

                {selectedItem && (
                    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                            {isSteam ? 'Selected Community item' : 'Selected skin'}
                        </div>
                        <div className="mt-1 text-xs font-semibold text-zinc-200">
                            {isSteam
                                ? (selectedItem.market_hash_name || selectedItem.name)
                                : selectedItem.market_hash_name}
                        </div>
                        {isSteam ? (
                            <p className="mt-2 text-[10px] text-amber-400">
                                Existing inventory cost basis is unknown. This records the cost you enter; it does not add more items to your Steam inventory.
                            </p>
                        ) : selectedItem.purchase_price !== null && selectedItem.purchase_price !== undefined ? (
                            <p className="mt-2 text-[10px] text-amber-400">
                                Existing purchase price: {money(selectedItem.purchase_price, selectedItem.purchase_currency || 'DKK')}
                            </p>
                        ) : null}
                    </div>
                )}

                {isSteam && (
                    <div>
                        <label className="mb-2 block text-xs text-zinc-400">Quantity purchased</label>
                        <input
                            required
                            type="number"
                            min="1"
                            step="1"
                            value={data.quantity}
                            onChange={e => setData('quantity', e.target.value)}
                            className={inputClass}
                        />
                        {errors.quantity && <p className="mt-1 text-xs text-red-400">{errors.quantity}</p>}
                    </div>
                )}

                <div>
                    <label className="mb-2 block text-xs text-zinc-400">Purchase currency</label>
                    <select
                        value={data.currency}
                        onChange={e => setData('currency', e.target.value)}
                        className={inputClass}
                    >
                        {currencies.map(currency => (
                            <option key={currency} value={currency}>{currency}</option>
                        ))}
                    </select>
                    {errors.currency && <p className="mt-1 text-xs text-red-400">{errors.currency}</p>}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-xs text-zinc-400">Purchase amount</label>
                        <input
                            required
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={data.amount}
                            onChange={e => setData('amount', e.target.value)}
                            placeholder="0.00"
                            className={inputClass}
                        />
                        {errors.amount && <p className="mt-1 text-xs text-red-400">{errors.amount}</p>}
                    </div>
                    <div>
                        <label className="mb-2 block text-xs text-zinc-400">Purchase fees</label>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={data.fee}
                            onChange={e => setData('fee', e.target.value)}
                            className={inputClass}
                        />
                        {errors.fee && <p className="mt-1 text-xs text-red-400">{errors.fee}</p>}
                    </div>
                    <div className="sm:col-span-2">
                        <label className="mb-2 block text-xs text-zinc-400">Purchase date</label>
                        <input
                            required
                            type="date" lang="en-GB"
                            value={data.occurred_at}
                            onChange={e => setData('occurred_at', e.target.value)}
                            className={inputClass}
                        />
                        {errors.occurred_at && <p className="mt-1 text-xs text-red-400">{errors.occurred_at}</p>}
                    </div>
                    <div className="sm:col-span-2">
                        <label className="mb-2 block text-xs text-zinc-400">Notes</label>
                        <textarea
                            rows="2"
                            value={data.notes}
                            onChange={e => setData('notes', e.target.value)}
                            placeholder="Optional purchase details..."
                            className={inputClass}
                        />
                        {errors.notes && <p className="mt-1 text-xs text-red-400">{errors.notes}</p>}
                    </div>
                </div>

                <div className="rounded-xl border border-blue-400/10 bg-blue-400/[0.04] p-4">
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">Total purchase cost</div>
                    <div className="mt-1 text-xl font-semibold text-blue-300">{money(totalCost, data.currency)}</div>
                    <p className="mt-1 text-[10px] text-zinc-500">Purchase amount plus fees, before currency conversion.</p>
                </div>

                <button
                    disabled={processing || availableItems.length === 0}
                    className="w-full rounded-xl bg-blue-400 py-3 text-xs font-bold text-black hover:bg-blue-300 disabled:opacity-40"
                >
                    {processing ? 'Recording purchase...' : 'Confirm purchase'}
                </button>

                {availableItems.length === 0 && (
                    <p className="text-center text-xs text-zinc-500">
                        {isSteam ? 'No Steam Community inventory items are available.' : 'No owned skins are available.'}
                    </p>
                )}
            </div>
        </form>
    );
}

function SaleForm({ skins = [], steamItems = [], defaultCurrency, game }) {
    const isSteam = game === 'steam';
    const availableItems = isSteam
        ? steamItems.filter(item => Number(item.quantity) > 0)
        : skins;

    const { data, setData, post, processing, errors, reset } = useForm({
        skin_id: '',
        quantity: '1',
        amount: '',
        fee: '0',
        currency: defaultCurrency || 'EUR',
        occurred_at: localDate(),
        notes: '',
    });

    const selectedItem = availableItems.find(
        item => String(item.id) === String(data.skin_id)
    );

    useEffect(() => {
        if (!isSteam && selectedItem) {
            setData('currency', selectedItem.purchase_currency || 'DKK');
        }
    }, [selectedItem?.id, isSteam]);

    const amount = Number(data.amount || 0);
    const fee = Number(data.fee || 0);
    const netProceeds = Math.max(0, amount - fee);

    function submit(event) {
        event.preventDefault();
        if (!selectedItem) return;

        const url = isSteam
            ? '/steam-community/items/' + selectedItem.id + '/sell'
            : '/' + game + '/skins/' + selectedItem.id + '/sell';

        post(url, { onSuccess: () => reset() });
    }

    const inputClass =
        'w-full rounded-xl border sv-border bg-[var(--sv-page)] px-3 py-3 text-sm sv-text outline-none focus:border-[var(--sv-accent)]';

    return (
        <form onSubmit={submit} className="sb-transaction-metric rounded-2xl border sv-border sv-surface p-5">
            <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-400/10 p-2.5 text-emerald-400">
                    <Plus size={18} />
                </div>
                <div>
                    <h2 className="text-sm font-semibold">Record a sale</h2>
                    <p className="mt-1 text-[11px] text-zinc-500">Record proceeds and selling fees.</p>
                </div>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="mb-2 block text-xs text-zinc-400">
                        {isSteam ? 'Community item to sell' : 'Skin to sell'}
                    </label>
                    <select
                        required
                        value={data.skin_id}
                        onChange={e => setData('skin_id', e.target.value)}
                        className={inputClass}
                    >
                        <option value="">Choose an owned item</option>
                        {availableItems.map(item => (
                            <option key={item.id} value={item.id}>
                                {isSteam
                                    ? (item.market_hash_name || item.name) + ' ? Available: ' + item.quantity
                                    : (item.game || 'cs2').toUpperCase() + ' ? ' + item.market_hash_name}
                            </option>
                        ))}
                    </select>
                    {errors.skin && <p className="mt-1 text-xs text-red-400">{errors.skin}</p>}
                    {errors.item && <p className="mt-1 text-xs text-red-400">{errors.item}</p>}
                </div>

                {selectedItem && (
                    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                            {isSteam ? 'Inventory and cost basis' : 'Recorded purchase price'}
                        </div>
                        <div className="mt-1 text-sm font-semibold text-zinc-200">
                            {isSteam
                                ? 'Quantity owned: ' + selectedItem.quantity
                                : selectedItem.purchase_price !== null && selectedItem.purchase_price !== undefined
                                    ? money(selectedItem.purchase_price, selectedItem.purchase_currency || 'DKK')
                                    : 'No purchase price recorded'}
                        </div>
                        {isSteam && (
                            <p className="mt-1 text-[10px] text-amber-400">
                                Existing purchase cost is unknown, so profit will not be estimated from the current market price.
                            </p>
                        )}
                    </div>
                )}

                {isSteam && selectedItem && (
                    <div>
                        <label className="mb-2 block text-xs text-zinc-400">Quantity to sell</label>
                        <input
                            required
                            type="number"
                            min="1"
                            max={selectedItem.quantity}
                            step="1"
                            value={data.quantity}
                            onChange={e => setData('quantity', e.target.value)}
                            className={inputClass}
                        />
                        {errors.quantity && <p className="mt-1 text-xs text-red-400">{errors.quantity}</p>}
                    </div>
                )}

                <div>
                    <label className="mb-2 block text-xs text-zinc-400">Sale currency</label>
                    <select
                        value={data.currency}
                        onChange={e => setData('currency', e.target.value)}
                        className={inputClass}
                    >
                        {currencies.map(currency => (
                            <option key={currency} value={currency}>{currency}</option>
                        ))}
                    </select>
                    {errors.currency && <p className="mt-1 text-xs text-red-400">{errors.currency}</p>}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-xs text-zinc-400">Sale amount</label>
                        <input
                            required
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={data.amount}
                            onChange={e => setData('amount', e.target.value)}
                            placeholder="0.00"
                            className={inputClass}
                        />
                        {errors.amount && <p className="mt-1 text-xs text-red-400">{errors.amount}</p>}
                    </div>
                    <div>
                        <label className="mb-2 block text-xs text-zinc-400">Selling fees</label>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={data.fee}
                            onChange={e => setData('fee', e.target.value)}
                            className={inputClass}
                        />
                        {errors.fee && <p className="mt-1 text-xs text-red-400">{errors.fee}</p>}
                    </div>
                    <div className="sm:col-span-2">
                        <label className="mb-2 block text-xs text-zinc-400">Sale date</label>
                        <input
                            required
                            type="date" lang="en-GB"
                            value={data.occurred_at}
                            onChange={e => setData('occurred_at', e.target.value)}
                            className={inputClass}
                        />
                        {errors.occurred_at && <p className="mt-1 text-xs text-red-400">{errors.occurred_at}</p>}
                    </div>
                    <div className="sm:col-span-2">
                        <label className="mb-2 block text-xs text-zinc-400">Notes</label>
                        <textarea
                            rows="2"
                            value={data.notes}
                            onChange={e => setData('notes', e.target.value)}
                            placeholder="Optional sale details..."
                            className={inputClass}
                        />
                        {errors.notes && <p className="mt-1 text-xs text-red-400">{errors.notes}</p>}
                    </div>
                </div>

                <div className="rounded-xl border border-emerald-400/10 bg-emerald-400/[0.04] p-4">
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">Estimated net proceeds</div>
                    <div className="mt-1 text-xl font-semibold text-emerald-400">{money(netProceeds, data.currency)}</div>
                    <p className="mt-1 text-[10px] text-zinc-500">Sale amount minus selling fees, before currency conversion.</p>
                </div>

                <button
                    disabled={processing || availableItems.length === 0}
                    className="w-full rounded-xl bg-emerald-400 py-3 text-xs font-bold text-black hover:bg-emerald-300 disabled:opacity-40"
                >
                    {processing ? 'Recording sale...' : 'Confirm sale'}
                </button>

                {availableItems.length === 0 && (
                    <p className="text-center text-xs text-zinc-500">
                        {isSteam ? 'No Steam Community items with available quantity can be sold.' : "You don't have any owned skins available to sell."}
                    </p>
                )}
            </div>
        </form>
    );
}

export default function Transactions({
    game = 'cs2',
    transactions = [],
    skins = [],
    steamItems = [],
    summary = {},
}) {
    const { currency, formatConvertedMoney } = useCurrency();
    const basePath = game === 'steam' ? '/steam-community' : '/' + game;

    const [editingTransaction, setEditingTransaction] = useState(null);

    const {
        data: editData,
        setData: setEditData,
        patch,
        processing: editProcessing,
        errors: editErrors,
        reset: resetEdit,
    } = useForm({
        amount: '',
        fee: '0',
        currency: 'DKK',
        occurred_at: '',
        notes: '',
    });

    function deleteTransaction(transaction) {
        const confirmed = confirmAction(
            `Are you sure you want to delete this ${transaction.type} transaction for ${transaction.skin_name}?`
        );

        if (!confirmed) return;

        router.delete(`${basePath}/transactions/${transaction.id}`);
    }

    function openEdit(transaction) {
        setEditingTransaction(transaction);

        setEditData({
            amount: transaction.amount ?? '',
            fee: transaction.fee ?? '0',
            currency: transaction.currency || 'DKK',
            occurred_at: transaction.occurred_at
                ? String(transaction.occurred_at).slice(0, 10)
                : '',
            notes: transaction.notes || '',
        });
    }

    function closeEdit() {
        setEditingTransaction(null);
        resetEdit();
    }

    function submitEdit(event) {
        event.preventDefault();

        if (!editingTransaction) return;

        patch(`${basePath}/transactions/${editingTransaction.id}`, {
            onSuccess: () => closeEdit(),
        });
    }

    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const metrics = [
        {
            label: 'Purchases recorded',
            value: summary.purchases || 0,
            icon: Package,
        },
        {
            label: 'Sales recorded',
            value: summary.sales || 0,
            icon: Receipt,
        },
        {
            label: `Gross sales (${currency})`,
            value: formatConvertedMoney(summary.total_sales_dkk),
            icon: Wallet,
        },
        {
            label: `Net sales (${currency})`,
            value: formatConvertedMoney(summary.net_sales_dkk),
            icon: TrendingUp,
        },
        {
            label: `Recorded fees (${currency})`,
            value: formatConvertedMoney(summary.total_fees_dkk),
            icon: Coins,
        },
        {
            label: game === 'steam' && (summary.incomplete_realized_sales || 0) > 0
                ? `Known realized P/L (${currency})`
                : `Realized profit (${currency})`,
            value: summary.realized_profit_dkk === null || summary.realized_profit_dkk === undefined
                ? '—'
                : formatConvertedMoney(summary.realized_profit_dkk),
            icon: TrendingUp,
            description: game === 'steam' && (summary.incomplete_realized_sales || 0) > 0
                ? 'Only sales with fully recorded purchase costs are included.'
                : null,
        },
    ];

    const filteredTransactions = useMemo(() => {
        const query = search.trim().toLowerCase();

        return transactions.filter(transaction => {
            const matchesType =
                typeFilter === 'all' || transaction.type === typeFilter;

            const matchesSearch = !query || [
                transaction.skin_name,
                transaction.type,
                transaction.notes,
                transaction.currency,
            ].some(value =>
                String(value || '').toLowerCase().includes(query)
            );

            const transactionDate = transaction.occurred_at
                ? String(transaction.occurred_at).slice(0, 10)
                : '';

            const matchesFrom =
                !dateFrom || transactionDate >= dateFrom;

            const matchesTo =
                !dateTo || transactionDate <= dateTo;

            return (
                matchesType
                && matchesSearch
                && matchesFrom
                && matchesTo
            );
        });
    }, [transactions, search, typeFilter, dateFrom, dateTo]);

    function clearFilters() {
        setSearch('');
        setTypeFilter('all');
        setDateFrom('');
        setDateTo('');
    }

    const hasFilters =
        search || typeFilter !== 'all' || dateFrom || dateTo;

    return (
        <AppLayout>
            <Head title="Transactions" />

            <div className="sb-transactions min-h-screen sv-page sv-text px-5 py-8 sm:px-8">
                <div className="mx-auto max-w-7xl">
                    <Link
                        href={game === 'steam' ? '/steam-community/dashboard' : `/${game}/dashboard`}
                        className="mb-7 inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-emerald-400"
                    >
                        <ArrowLeft size={15} />
                        Back to dashboard
                    </Link>

                    <div className="mb-8">
                        <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                            Portfolio management
                        </div>

                        <h1 className="text-3xl font-semibold">
                            Transactions<span className="text-emerald-400">.</span>
                        </h1>

                        <p className="mt-2 text-sm text-zinc-500">
                            Track purchases, sales, fees and realized profit in {currency}.
                        </p>
                    </div>

                    <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
                        {metrics.map(item => (
                            <div
                                key={item.label}
                                className="sb-transaction-form rounded-2xl border sv-border sv-surface p-5"
                            >
                                <item.icon
                                    size={18}
                                    className="mb-4 text-emerald-400"
                                />

                                <div className="text-lg font-semibold">
                                    {item.value}
                                </div>

                                <div className="mt-1 text-xs text-zinc-500">
                                    {item.label}
                                </div>
                                {item.description && (
                                    <p className="mt-2 text-[10px] leading-4 text-amber-400">
                                        {item.description}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className={`mb-6 grid gap-3 ${game === 'steam' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                        <div className="sb-transaction-secondary rounded-2xl border sv-border sv-surface p-4">
                            <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                                Total purchases ({currency})
                            </div>

                            <div className="mt-2 text-xl font-semibold text-zinc-200">
                                {formatConvertedMoney(summary.total_purchases_dkk)}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-white/[0.07] bg-[var(--sv-surface)] p-4">
                            <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-zinc-500">
                                <AlertCircle size={13} className="text-amber-400" />
                                Pending currency conversions
                            </div>

                            <div className="mt-2 text-xl font-semibold text-amber-400">
                                {summary.pending_conversions || 0}
                            </div>

                            <p className="mt-1 text-[10px] text-zinc-600">
                                Transactions missing a DKK amount or fee conversion.
                            </p>
                        </div>

                        {game === 'steam' && (
                            <div className="rounded-2xl border border-white/[0.07] bg-[var(--sv-surface)] p-4">
                                <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                                    Sale cost-basis coverage
                                </div>
                                <div className="mt-2 text-xl font-semibold text-zinc-200">
                                    {summary.realized_sales || 0} / {(summary.realized_sales || 0) + (summary.incomplete_realized_sales || 0)}
                                </div>
                                <p className="mt-1 text-[10px] text-zinc-500">
                                    {summary.incomplete_realized_sales
                                        ? 'Some sales are missing a complete purchase-cost match.'
                                        : summary.realized_sales
                                            ? 'All recorded sales have matched purchase costs and converted proceeds.'
                                            : 'Record purchase costs before selling to track realised profit.'}
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="grid items-start gap-6 xl:grid-cols-[1fr_380px]">
                        <section className="sb-transaction-history overflow-hidden rounded-2xl border sv-border sv-surface">
                            <div className="border-b border-white/[0.06] px-5 py-5">
                                <h2 className="text-sm font-semibold">
                                    Transaction history
                                </h2>

                                <p className="mt-1 text-[11px] text-zinc-500">
                                    Showing {filteredTransactions.length} of {transactions.length} transactions
                                </p>
                            </div>

                            <div className="space-y-4 border-b border-white/[0.06] p-4">
                                <div className="relative">
                                    <Search
                                        size={15}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                                    />

                                    <input
                                        type="text"
                                        value={search}
                                        onChange={e => setSearch(e.target.value)}
                                        placeholder="Search items, notes or currency..."
                                        className="w-full rounded-xl border border-white/10 bg-[var(--sv-page)] py-3 pl-9 pr-3 text-xs text-white outline-none focus:border-emerald-400/50"
                                    />
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {[
                                        ['all', 'All'],
                                        ['purchase', 'Purchases'],
                                        ['sale', 'Sales'],
                                    ].map(([value, label]) => (
                                        <button
                                            key={value}
                                            type="button"
                                            onClick={() => setTypeFilter(value)}
                                            className={`rounded-lg px-3 py-2 text-[11px] font-medium transition ${
                                                typeFilter === value
                                                    ? 'bg-emerald-400 text-black'
                                                    : 'border border-white/10 bg-white/[0.02] text-zinc-400 hover:text-white'
                                            }`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-1.5 flex items-center gap-2 text-[10px] text-zinc-500">
                                            <CalendarDays size={12} />
                                            From date
                                        </label>

                                        <input
                                            type="date" lang="en-GB"
                                            value={dateFrom}
                                            onChange={e => setDateFrom(e.target.value)}
                                            className="w-full rounded-xl border border-white/10 bg-[var(--sv-page)] px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400/50"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1.5 flex items-center gap-2 text-[10px] text-zinc-500">
                                            <CalendarDays size={12} />
                                            To date
                                        </label>

                                        <input
                                            type="date" lang="en-GB"
                                            min={dateFrom || undefined}
                                            value={dateTo}
                                            onChange={e => setDateTo(e.target.value)}
                                            className="w-full rounded-xl border border-white/10 bg-[var(--sv-page)] px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400/50"
                                        />
                                    </div>
                                </div>

                                {hasFilters && (
                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="inline-flex items-center gap-2 text-[11px] text-zinc-500 hover:text-emerald-400"
                                    >
                                        <X size={13} />
                                        Clear filters
                                    </button>
                                )}
                            </div>

                            <div className="overflow-x-auto">
                                <table className="sb-transaction-table w-full min-w-[720px] text-left">
                                    <thead className="bg-white/[0.02] text-[9px] uppercase tracking-wider text-zinc-600">
                                        <tr>
                                            <th className="px-5 py-3">Transaction</th>
                                            <th className="px-4 py-3">Date</th>
                                            <th className="px-4 py-3 text-right">Original amount</th>
                                            <th className="px-4 py-3 text-right">Amount ({currency})</th>
                                            <th className="px-5 py-3 text-right">Fee ({currency})</th>
                                            {game === 'steam' && <th className="px-5 py-3 text-right">Realized P/L</th>}
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {filteredTransactions.map(transaction => {
                                            const sale = transaction.type === 'sale';

                                            const converted =
                                                transaction.amount_dkk !== null
                                                && transaction.amount_dkk !== undefined;

                                            const feeConverted =
                                                transaction.fee_dkk !== null
                                                && transaction.fee_dkk !== undefined;

                                            return (
                                                <tr
                                                    key={transaction.id}
                                                    className="border-t border-white/[0.045] align-top"
                                                >
                                                    <td className="px-5 py-4">
                                                        <div className="flex items-start gap-3">
                                                            <div className={`rounded-lg p-2 ${
                                                                sale
                                                                    ? 'bg-emerald-400/10 text-emerald-400'
                                                                    : 'bg-blue-400/10 text-blue-300'
                                                            }`}>
                                                                {sale
                                                                    ? <ArrowUpRight size={16} />
                                                                    : <ArrowDownLeft size={16} />
                                                                }
                                                            </div>

                                                            <div>
                                                                <div className="text-xs font-semibold text-zinc-200">
                                                                    {transaction.skin_name}
                                                                <div className="mt-1 text-[10px] uppercase tracking-wider text-zinc-500">{transaction.game === 'steam' ? 'STEAM COMMUNITY' : (transaction.game || 'cs2').toUpperCase()}</div>
                                                                </div>

                                                                <div className="mt-1 text-[10px] capitalize text-zinc-500">
                                                                    {transaction.type}
                                                                </div>

                                                                {transaction.notes && (
                                                                    <div className="mt-2 max-w-[240px] text-[10px] leading-4 text-zinc-500">
                                                                        {transaction.notes}
                                                                    </div>
                                                                )}

                                                                <button
                                                                    type="button"
                                                                    onClick={() => openEdit(transaction)}
                                                                    className="mt-2 text-[10px] font-semibold text-emerald-400 hover:text-emerald-300"
                                                                >
                                                                    Edit transaction
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => deleteTransaction(transaction)}
                                                                    className="ml-3 mt-2 text-[10px] font-semibold text-red-400 hover:text-red-300"
                                                                >
                                                                    Delete
                                                                </button>

                                                                {transaction.exchange_rate_to_dkk && (
                                                                    <div className="mt-1 text-[9px] text-zinc-600">
                                                                        FX rate: {Number(transaction.exchange_rate_to_dkk).toFixed(4)}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="px-4 py-4 text-xs text-zinc-500">
                                                        {formatDate(transaction.occurred_at)}
                                                    </td>

                                                    <td className={`px-4 py-4 text-right text-xs font-semibold ${
                                                        sale ? 'text-emerald-400' : 'text-zinc-300'
                                                    }`}>
                                                        {money(transaction.amount, transaction.currency)}

                                                        <div className="mt-1 text-[9px] font-normal text-zinc-600">
                                                            Fee: {money(transaction.fee, transaction.currency)}
                                                        </div>
                                                    </td>

                                                    <td className="px-4 py-4 text-right text-xs font-semibold text-zinc-200">
                                                        {converted
                                                            ? formatConvertedMoney(transaction.amount_dkk)
                                                            : (
                                                                <span className="inline-flex items-center gap-1 text-amber-400">
                                                                    <AlertCircle size={12} />
                                                                    Pending
                                                                </span>
                                                            )}
                                                    </td>

                                                    <td className="px-5 py-4 text-right text-xs text-zinc-500">
                                                        {feeConverted
                                                            ? formatConvertedMoney(transaction.fee_dkk)
                                                            : '—'}
                                                    </td>
                                                    {game === 'steam' && (
                                                        <td className={`px-5 py-4 text-right text-xs font-semibold ${transaction.realized_profit_dkk === null || transaction.realized_profit_dkk === undefined ? 'text-zinc-600' : Number(transaction.realized_profit_dkk) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                            {sale && transaction.realized_profit_dkk !== null && transaction.realized_profit_dkk !== undefined
                                                                ? formatConvertedMoney(transaction.realized_profit_dkk)
                                                                : '—'}
                                                        </td>
                                                    )}
                                                </tr>
                                            );
                                        })}

                                        {filteredTransactions.length === 0 && (
                                            <tr>
                                                <td
                                                    colSpan={game === 'steam' ? 6 : 5}
                                                    className="px-5 py-16 text-center"
                                                >
                                                    <div className="text-sm text-zinc-400">
                                                        {transactions.length === 0
                                                            ? 'No transactions recorded yet.'
                                                            : 'No transactions match your filters.'}
                                                    </div>

                                                    <p className="mt-2 text-xs text-zinc-600">
                                                        {transactions.length === 0
                                                            ? game === 'steam' ? 'Record a purchase cost for an existing item or record a sale.' : 'Add a skin with a purchase price or record a sale.'
                                                            : 'Try changing your search or clearing the filters.'}
                                                    </p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>

                        <div className="space-y-3">
                            <details className="sb-transaction-disclosure rounded-2xl border sv-border sv-surface">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
                                    <span><span className="block text-sm font-semibold sv-text">Record a purchase</span><span className="mt-1 block text-[11px] sv-muted">Add or correct the cost basis for an owned item.</span></span>
                                    <span className="rounded-lg border sv-border px-3 py-2 text-[11px] font-semibold sv-accent">Open form</span>
                                </summary>
                                <div className="border-t sv-border p-3 sm:p-4"><PurchaseForm skins={skins} steamItems={steamItems} game={game} /></div>
                            </details>
                            <details className="sb-transaction-disclosure rounded-2xl border sv-border sv-surface">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
                                    <span><span className="block text-sm font-semibold sv-text">Record a sale</span><span className="mt-1 block text-[11px] sv-muted">Record proceeds and fees when an item is sold.</span></span>
                                    <span className="rounded-lg border sv-border px-3 py-2 text-[11px] font-semibold sv-accent">Open form</span>
                                </summary>
                                <div className="border-t sv-border p-3 sm:p-4"><SaleForm skins={skins} steamItems={steamItems} game={game} /></div>
                            </details>
                        </div>
                    </div>

                    <p className="mt-6 text-[10px] leading-5 text-zinc-600">
                        Gross sales show the converted sale amount before fees.
                        Net sales subtract converted selling fees. Steam realised profit
                        matches sales to recorded purchase lots in date order and includes
                        purchase and selling fees. Sales without a complete cost basis or
                        currency conversion are excluded from the known profit figure.
                        Display currency: {currency}.
                    </p>
                </div>
            </div>

            {editingTransaction && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
                    <form
                        onSubmit={submitEdit}
                        className="sb-transaction-modal w-full max-w-lg rounded-2xl border sv-border sv-surface p-6 shadow-2xl"
                    >
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold">
                                    Edit transaction
                                </h2>
                                <p className="mt-1 text-xs text-zinc-500">
                                    {editingTransaction.skin_name}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeEdit}
                                className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="mb-2 block text-xs text-zinc-400">
                                    Currency
                                </label>
                                <select
                                    value={editData.currency}
                                    onChange={e => setEditData('currency', e.target.value)}
                                    className="sb-transaction-edit-input w-full rounded-xl border sv-border bg-[var(--sv-page)] px-3 py-3 text-sm sv-text"
                                >
                                    {currencies.map(currency => (
                                        <option key={currency} value={currency}>
                                            {currency}
                                        </option>
                                    ))}
                                </select>
                                {editErrors.currency && (
                                    <p className="mt-1 text-xs text-red-400">
                                        {editErrors.currency}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-2 block text-xs text-zinc-400">
                                        Amount
                                    </label>
                                    <input
                                        required
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={editData.amount}
                                        onChange={e => setEditData('amount', e.target.value)}
                                        className="w-full rounded-xl border border-white/10 bg-[var(--sv-page)] px-3 py-3 text-sm text-white"
                                    />
                                    {editErrors.amount && (
                                        <p className="mt-1 text-xs text-red-400">
                                            {editErrors.amount}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-2 block text-xs text-zinc-400">
                                        Fee
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={editData.fee}
                                        onChange={e => setEditData('fee', e.target.value)}
                                        className="w-full rounded-xl border border-white/10 bg-[var(--sv-page)] px-3 py-3 text-sm text-white"
                                    />
                                    {editErrors.fee && (
                                        <p className="mt-1 text-xs text-red-400">
                                            {editErrors.fee}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="mb-2 block text-xs text-zinc-400">
                                    Transaction date
                                </label>
                                <input
                                    required
                                    type="date" lang="en-GB"
                                    value={editData.occurred_at}
                                    onChange={e => setEditData('occurred_at', e.target.value)}
                                    className="w-full rounded-xl border border-white/10 bg-[var(--sv-page)] px-3 py-3 text-sm text-white"
                                />
                                {editErrors.occurred_at && (
                                    <p className="mt-1 text-xs text-red-400">
                                        {editErrors.occurred_at}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-2 block text-xs text-zinc-400">
                                    Notes
                                </label>
                                <textarea
                                    rows="3"
                                    value={editData.notes}
                                    onChange={e => setEditData('notes', e.target.value)}
                                    className="w-full rounded-xl border border-white/10 bg-[var(--sv-page)] px-3 py-3 text-sm text-white"
                                />
                                {editErrors.notes && (
                                    <p className="mt-1 text-xs text-red-400">
                                        {editErrors.notes}
                                    </p>
                                )}
                            </div>
                        </div>

                        {editErrors.transaction && (
                            <p className="mt-3 text-xs text-red-400">
                                {editErrors.transaction}
                            </p>
                        )}

                        <div className="mt-6 flex gap-3">
                            <button
                                type="button"
                                onClick={closeEdit}
                                className="sb-transaction-cancel flex-1 rounded-xl border py-3 text-xs"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={editProcessing}
                                className="sb-transaction-save flex-1 rounded-xl py-3 text-xs font-bold disabled:opacity-50"
                            >
                                {editProcessing ? 'Saving...' : 'Save changes'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </AppLayout>
    );
}
