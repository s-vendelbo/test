import React, { useMemo } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';
import { Activity, BarChart3, CandlestickChart, Clock3, Gauge, Info, Layers3, Search, TrendingDown } from 'lucide-react';

const periods = [
    { value: '1d', label: '1D' },
    { value: '7d', label: '7D' },
    { value: '30d', label: '30D' },
    { value: '90d', label: '90D' },
    { value: '1y', label: '1Y' },
];

function CandleChart({ candles, formatMoney }) {
    const chart = useMemo(() => {
        if (!candles.length) return null;
        const width = 1100;
        const height = 430;
        const left = 24;
        const right = 90;
        const top = 24;
        const bottom = 54;
        const plotWidth = width - left - right;
        const plotHeight = height - top - bottom;
        const values = candles.flatMap(candle => [Number(candle.high), Number(candle.low)]);
        const min = Math.min(...values);
        const max = Math.max(...values);
        const padding = Math.max((max - min) * 0.08, max * 0.005, 0.01);
        const floor = min - padding;
        const ceiling = max + padding;
        const y = value => top + ((ceiling - value) / (ceiling - floor)) * plotHeight;
        const slot = plotWidth / candles.length;
        const bodyWidth = Math.max(2, Math.min(16, slot * 0.62));
        const sma = key => candles.map((candle, index) => candle[key] == null ? null : {
            x: left + slot * (index + 0.5),
            y: y(Number(candle[key])),
        }).filter(Boolean);
        return {
            width, height, left, right, top, bottom, plotWidth, plotHeight, slot, bodyWidth, y, floor, ceiling,
            candles: candles.map((candle, index) => ({
                ...candle,
                x: left + slot * (index + 0.5),
                openY: y(Number(candle.open)),
                closeY: y(Number(candle.close)),
                highY: y(Number(candle.high)),
                lowY: y(Number(candle.low)),
                up: Number(candle.close) >= Number(candle.open),
            })),
            sma7: sma('sma_7'),
            sma20: sma('sma_20'),
        };
    }, [candles]);

    if (!chart) {
        return <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed sv-border px-6 text-center"><CandlestickChart size={28} className="sv-muted" /><p className="mt-3 text-sm font-semibold sv-text">No historical candles available</p><p className="mt-1 max-w-md text-xs leading-5 sv-muted">This item does not have enough recorded, valid Skinport price observations for the selected period. Try another item or a longer timeframe.</p></div>;
    }

    const gridLines = Array.from({ length: 5 }, (_, index) => chart.floor + ((chart.ceiling - chart.floor) * index / 4));
    const makePath = points => points.map((point, index) => (index ? 'L' : 'M') + point.x + ',' + point.y).join(' ');

    return (
        <div className="w-full overflow-x-auto">
            <svg viewBox={'0 0 ' + chart.width + ' ' + chart.height} role="img" aria-label="Candlestick chart built from recorded Skinport price observations" className="min-w-[680px] w-full">
                {gridLines.map((value, index) => (
                    <g key={index}>
                        <line x1={chart.left} x2={chart.width - chart.right} y1={chart.y(value)} y2={chart.y(value)} stroke="var(--sv-border)" strokeDasharray="4 6" />
                        <text x={chart.width - chart.right + 12} y={chart.y(value) + 4} fill="var(--sv-muted)" fontSize="12">{formatMoney(value)}</text>
                    </g>
                ))}
                {chart.candles.map((candle, index) => {
                    const colour = candle.up ? '#22c55e' : '#ef4444';
                    const bodyTop = Math.min(candle.openY, candle.closeY);
                    const bodyHeight = Math.max(2, Math.abs(candle.closeY - candle.openY));
                    return <g key={candle.timestamp || index}>
                        <line x1={candle.x} x2={candle.x} y1={candle.highY} y2={candle.lowY} stroke={colour} strokeWidth="1.5" />
                        <rect x={candle.x - chart.bodyWidth / 2} y={bodyTop} width={chart.bodyWidth} height={bodyHeight} rx="1" fill={colour} opacity="0.88">
                            <title>{new Date(candle.timestamp * 1000).toLocaleString()} · O {formatMoney(candle.open)} · H {formatMoney(candle.high)} · L {formatMoney(candle.low)} · C {formatMoney(candle.close)} · {candle.observations} observations</title>
                        </rect>
                    </g>;
                })}
                {chart.sma7.length > 1 && <path d={makePath(chart.sma7)} fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinejoin="round" />}
                {chart.sma20.length > 1 && <path d={makePath(chart.sma20)} fill="none" stroke="#c084fc" strokeWidth="2" strokeLinejoin="round" />}
                <text x={chart.left} y={chart.height - 16} fill="var(--sv-muted)" fontSize="12">{new Date(candles[0].timestamp * 1000).toLocaleDateString()}</text>
                <text x={chart.width - chart.right} y={chart.height - 16} textAnchor="end" fill="var(--sv-muted)" fontSize="12">{new Date(candles[candles.length - 1].timestamp * 1000).toLocaleDateString()}</text>
            </svg>
        </div>
    );
}

function Metric({ label, value, detail, icon: Icon }) {
    return <div className="sv-surface min-w-0 rounded-2xl p-4"><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-semibold uppercase tracking-wider sv-muted">{label}</span><Icon size={16} className="sv-accent" /></div><p className="mt-3 truncate text-xl font-semibold tabular-nums sv-text">{value}</p><p className="mt-1 text-[11px] leading-5 sv-muted">{detail}</p></div>;
}

export default function Index({ game = 'cs2', items = [], selectedItem, period = '30d', candles = [], dataQuality = {} }) {
    const { currency, formatMoney } = useCurrency(selectedItem?.currency || 'DKK');
    const first = candles[0];
    const last = candles[candles.length - 1];
    const change = first && last && Number(first.open) > 0 ? ((Number(last.close) - Number(first.open)) / Number(first.open)) * 100 : null;
    const latestRsi = [...candles].reverse().find(candle => candle.rsi_14 != null)?.rsi_14;
    const sma7 = last?.sma_7;
    const sma20 = last?.sma_20;
    const riskStats = useMemo(() => {
        if (!candles.length) return { volatility: null, maxDrawdown: null, rangeLow: null, rangeHigh: null };

        const closes = candles.map(candle => Number(candle.close)).filter(value => Number.isFinite(value) && value > 0);
        const returns = closes.slice(1).map((value, index) => ((value / closes[index]) - 1) * 100);
        const average = returns.length ? returns.reduce((sum, value) => sum + value, 0) / returns.length : null;
        const volatility = returns.length > 1
            ? Math.sqrt(returns.reduce((sum, value) => sum + Math.pow(value - average, 2), 0) / (returns.length - 1))
            : null;

        let peak = 0;
        let maxDrawdown = 0;
        closes.forEach(value => {
            peak = Math.max(peak, value);
            if (peak > 0) maxDrawdown = Math.max(maxDrawdown, ((peak - value) / peak) * 100);
        });

        const lows = candles.map(candle => Number(candle.low)).filter(Number.isFinite);
        const highs = candles.map(candle => Number(candle.high)).filter(Number.isFinite);

        return {
            volatility,
            maxDrawdown: closes.length > 1 ? maxDrawdown : null,
            rangeLow: lows.length ? Math.min(...lows) : null,
            rangeHigh: highs.length ? Math.max(...highs) : null,
        };
    }, [candles]);
    const lastUpdated = selectedItem?.last_updated ? new Date(selectedItem.last_updated).toLocaleString() : 'Unavailable';

    const selectItem = event => {
        router.get('/' + game + '/advanced', { item: event.target.value, period }, { preserveState: true, preserveScroll: true, replace: true });
    };
    const selectPeriod = value => router.get('/' + game + '/advanced', { item: selectedItem?.id, period: value }, { preserveState: true, preserveScroll: true, replace: true });

    return (
        <AppLayout title="Advanced">
            <Head title="Advanced Market Terminal - SkinBuddy" />
            <div className="mx-auto max-w-[1600px] space-y-6 pb-10">
                <header className="flex flex-col justify-between gap-5 border-b sv-border pb-6 xl:flex-row xl:items-end">
                    <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] sv-accent">{game.toUpperCase()} / ADVANCED ANALYTICS</p>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight sv-text sm:text-4xl">Advanced terminal</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 sv-muted">A deeper view of price structure, momentum and market behaviour, built from recorded market observations.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2.5 text-xs sv-muted">Market source <strong className="sv-text">Skinport</strong></span>
                        <span className="rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2.5 text-xs sv-muted">Display currency <strong className="sv-text">{currency}</strong></span>
                    </div>
                </header>

                <section className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="sv-surface flex min-w-0 flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                            {selectedItem?.image_url && <img src={selectedItem.image_url} alt="" className="h-12 w-16 shrink-0 object-contain" />}
                            <div className="min-w-0 flex-1">
                                <label htmlFor="advanced-market-item" className="mb-1 block text-[10px] font-semibold uppercase tracking-wider sv-muted">Instrument</label>
                                <select id="advanced-market-item" value={selectedItem?.id || ''} onChange={selectItem} className="w-full rounded-lg border sv-border bg-[var(--sv-surface-secondary)] px-3 py-2 text-sm sv-text">
                                    {items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-1 rounded-xl bg-[var(--sv-surface-secondary)] p-1">
                            {periods.map(option => <button key={option.value} type="button" onClick={() => selectPeriod(option.value)} className={'rounded-lg px-3 py-2 text-xs font-semibold transition ' + (period === option.value ? 'bg-[var(--sv-accent-strong)] text-white' : 'sv-muted hover:text-[var(--sv-text)]')}>{option.label}</button>)}
                        </div>
                    </div>
                    {selectedItem && <div className="sv-surface flex flex-col justify-center rounded-2xl p-4 sm:min-w-[190px]"><p className="text-[10px] font-semibold uppercase tracking-wider sv-muted">Current lowest ask</p><p className="mt-2 text-2xl font-semibold tabular-nums sv-text">{formatMoney(selectedItem.price)}</p><p className="mt-1 text-[10px] sv-muted">Updated {lastUpdated}</p></div>}
                </section>

                {!selectedItem ? (
                    <div className="sv-surface rounded-2xl p-10 text-center"><Search size={25} className="mx-auto sv-muted" /><h2 className="mt-3 text-lg font-semibold sv-text">No market instruments available</h2><p className="mt-2 text-sm sv-muted">The selected game has no priced Skinport market entries with recorded history yet.</p></div>
                ) : (
                    <>
                        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <Metric label="Period change" value={change == null ? '—' : (change > 0 ? '+' : '') + change.toFixed(2) + '%'} detail="First candle open to latest candle close" icon={Activity} />
                            <Metric label="Latest RSI (14)" value={latestRsi == null ? '—' : latestRsi.toFixed(1)} detail="Momentum gauge · common watch levels are below 30 / above 70" icon={Gauge} />
                            <Metric label="SMA (7)" value={sma7 == null ? '—' : formatMoney(sma7)} detail="Seven-candle simple moving average" icon={BarChart3} />
                            <Metric label="SMA (20)" value={sma20 == null ? '—' : formatMoney(sma20)} detail="Twenty-candle simple moving average" icon={Layers3} />
                            <Metric label="Return volatility" value={riskStats.volatility == null ? '—' : riskStats.volatility.toFixed(2) + '%'} detail="Sample standard deviation of candle-to-candle returns; not annualised" icon={Activity} />
                            <Metric label="Maximum drawdown" value={riskStats.maxDrawdown == null ? '—' : riskStats.maxDrawdown.toFixed(2) + '%'} detail="Largest peak-to-trough decline in observed candle closes" icon={TrendingDown} />
                            <Metric label="Observed price range" value={riskStats.rangeLow == null || riskStats.rangeHigh == null ? '—' : formatMoney(riskStats.rangeLow) + ' – ' + formatMoney(riskStats.rangeHigh)} detail="Lowest recorded low to highest recorded high in this period" icon={BarChart3} />
                            <Metric label="Recorded candles" value={candles.length.toLocaleString()} detail="Aggregated historical observation buckets" icon={CandlestickChart} />
                        </section>

                        <section className="sv-surface min-w-0 rounded-2xl p-4 sm:p-6">
                            <div className="flex flex-col justify-between gap-3 border-b sv-border pb-4 sm:flex-row sm:items-center">
                                <div><h2 className="text-base font-semibold sv-text">Price action</h2><p className="mt-1 text-xs sv-muted">{selectedItem.name} · OHLC candles aggregated from recorded observations</p></div>
                                <div className="flex flex-wrap gap-3 text-[10px] font-medium sv-muted"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-green-500" />Up candle</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-red-500" />Down candle</span><span className="text-sky-400">SMA 7</span><span className="text-purple-400">SMA 20</span></div>
                            </div>
                            <div className="pt-4"><CandleChart candles={candles} formatMoney={formatMoney} /></div>
                        </section>

                        <section className="grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
                            <div className="sv-surface rounded-2xl p-5">
                                <div className="flex items-center gap-2"><Activity size={17} className="sv-accent" /><h2 className="text-sm font-semibold sv-text">Technical readout</h2></div>
                                <div className="mt-4 divide-y sv-border">
                                    <div className="flex items-center justify-between gap-4 py-3"><span className="text-xs sv-muted">Price vs SMA 7</span><strong className="text-xs sv-text">{sma7 == null ? 'Insufficient candles' : Number(last.close) > Number(sma7) ? 'Above average' : 'Below average'}</strong></div>
                                    <div className="flex items-center justify-between gap-4 py-3"><span className="text-xs sv-muted">Price vs SMA 20</span><strong className="text-xs sv-text">{sma20 == null ? 'Insufficient candles' : Number(last.close) > Number(sma20) ? 'Above average' : 'Below average'}</strong></div>
                                    <div className="flex items-center justify-between gap-4 py-3"><span className="text-xs sv-muted">RSI 14</span><strong className="text-xs sv-text">{latestRsi == null ? 'Insufficient candles' : latestRsi >= 70 ? 'Elevated momentum' : latestRsi <= 30 ? 'Weak momentum' : 'Neutral range'}</strong></div>
                                    <div className="flex items-center justify-between gap-4 py-3"><span className="text-xs sv-muted">Candle count</span><strong className="text-xs sv-text">{candles.length}</strong></div>
                                </div>
                            </div>
                            <div className="sv-surface rounded-2xl p-5">
                                <div className="flex items-center gap-2"><Clock3 size={17} className="sv-accent" /><h2 className="text-sm font-semibold sv-text">Data coverage</h2></div>
                                <div className="mt-4 space-y-3">
                                    <div><p className="text-2xl font-semibold tabular-nums sv-text">{Number(dataQuality.observations || 0).toLocaleString()}</p><p className="text-xs sv-muted">Valid historical observations in this period</p></div>
                                    <div className="text-xs leading-5 sv-muted">First: {dataQuality.first_observation ? new Date(dataQuality.first_observation).toLocaleString() : '—'}<br />Latest: {dataQuality.last_observation ? new Date(dataQuality.last_observation).toLocaleString() : '—'}</div>
                                    <p className="text-xs leading-5 sv-muted">Current quote source: {selectedItem.source}. Current quote last updated: {lastUpdated}.</p>
                                </div>
                            </div>
                        </section>
                    </>
                )}

                <footer className="flex items-start gap-3 rounded-xl border sv-border bg-[var(--sv-surface-secondary)] p-4"><Info size={16} className="mt-0.5 shrink-0 sv-muted" /><p className="text-xs leading-5 sv-muted">Candles are aggregated from historical Skinport price snapshots; they are not exchange-traded OHLC bars. High and low represent the highest and lowest recorded snapshot within each bucket. SMA and RSI are descriptive technical indicators, not forecasts or buy/sell instructions. No traded volume is inferred from listing supply.</p></footer>
            </div>
        </AppLayout>
    );
}
