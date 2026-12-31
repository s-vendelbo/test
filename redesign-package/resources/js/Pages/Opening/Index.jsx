import { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
    Boxes, Package, Sticker, Trophy, Search, SlidersHorizontal,
    TrendingUp, ShieldAlert, LockKeyhole, ArrowUpRight, Calculator,
    Sparkles, ChevronRight, RefreshCw,
} from 'lucide-react';

const categories = [
    { id: 'all', label: 'All openings', icon: Sparkles },
    { id: 'armory', label: 'Armory', icon: Boxes },
    { id: 'cases', label: 'Cases', icon: Package },
    { id: 'capsules', label: 'Sticker Capsules', icon: Sticker },
    { id: 'souvenir', label: 'Souvenir', icon: Trophy },
];

const money = (value) => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
}).format(Number(value || 0));

const percent = (value) => `${Number(value || 0).toFixed(2)}%`;

export default function Index({ openingOpportunities = [], costAssumptions = {}, dataStatus = {} }) {
    const [category, setCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('roi');
    const [selectedId, setSelectedId] = useState(null);
    const [detailMode, setDetailMode] = useState('value');
    const [armoryStarValue, setArmoryStarValue] = useState(String(costAssumptions.armory_star_usd ?? 0.40));
    const [caseKeyCost, setCaseKeyCost] = useState(String(costAssumptions.case_key_usd ?? 2.49));
    const [capsuleKeyCost, setCapsuleKeyCost] = useState('0');
    const [sellingFee, setSellingFee] = useState('0');

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        const rows = openingOpportunities.filter((item) => {
            const matchesCategory = category === 'all' || item.type === category;
            const matchesSearch = !query || String(item.name || '').toLowerCase().includes(query);
            return matchesCategory && matchesSearch;
        });
        return [...rows].sort((a, b) => {
            if (sort === 'roi') return Number(b.roi_percent ?? -Infinity) - Number(a.roi_percent ?? -Infinity);
            if (sort === 'profit') return Number(b.profit_chance ?? -Infinity) - Number(a.profit_chance ?? -Infinity);
            if (sort === 'cost') return Number(a.opening_cost ?? Infinity) - Number(b.opening_cost ?? Infinity);
            return String(a.name || '').localeCompare(String(b.name || ''));
        });
    }, [openingOpportunities, category, search, sort]);

    const selected = filtered.find((item) => String(item.id) === String(selectedId)) || filtered[0] || null;
    const completeCount = openingOpportunities.filter((item) => item.roi_status === 'complete').length;

    return (
        <AppLayout title="Opening">
            <Head title="Opening Intelligence - SkinBuddy" />
            <div className="mx-auto max-w-[1600px] space-y-6">
                <header className="relative overflow-hidden rounded-[26px] border sv-border sv-surface p-6 sm:p-8">
                    <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full bg-[var(--sv-accent)]/10 blur-3xl" />
                    <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                        <div className="max-w-3xl">
                            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] sv-accent"><Sparkles size={13}/> CS2 / Opening intelligence</div>
                            <h1 className="mt-3 text-3xl font-semibold tracking-tight sv-text sm:text-4xl">Find the openings worth watching.</h1>
                            <p className="mt-3 max-w-2xl text-sm leading-6 sv-muted">Compare Armory offers, weapon cases, sticker capsules and souvenir packages by opening cost, drop odds and expected market value.</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:min-w-[310px]">
                            <Metric label="Tracked opportunities" value={openingOpportunities.length.toLocaleString()} />
                            <Metric label="Verified ROI models" value={completeCount.toLocaleString()} />
                        </div>
                    </div>
                </header>

                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {categories.map((item) => {
                            const Icon = item.icon;
                            const active = category === item.id;
                            return <button key={item.id} onClick={() => { setCategory(item.id); setSelectedId(null); }} className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition ${active ? 'border-[var(--sv-accent)] bg-[var(--sv-accent)] text-white shadow-lg shadow-[var(--sv-accent)]/15' : 'sv-border sv-surface sv-muted hover:sv-text'}`}>
                                <Icon size={15}/>{item.label}
                            </button>;
                        })}
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="relative">
                            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 sv-muted"/>
                            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search openings..." className="w-full rounded-xl border sv-border sv-surface py-2.5 pl-9 pr-3 text-sm sv-text outline-none sm:w-56"/>
                        </div>
                        <div className="relative">
                            <SlidersHorizontal size={15} className="absolute left-3 top-1/2 -translate-y-1/2 sv-muted"/>
                            <select value={sort} onChange={(event) => setSort(event.target.value)} className="w-full appearance-none rounded-xl border sv-border sv-surface py-2.5 pl-9 pr-8 text-sm sv-text outline-none sm:w-48">
                                <option value="roi">Highest estimated ROI</option>
                                <option value="profit">Highest profit chance</option>
                                <option value="cost">Lowest opening cost</option>
                                <option value="name">Name</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="grid gap-5 2xl:grid-cols-[minmax(0,1.65fr)_minmax(340px,0.75fr)]">
                    <section className="min-w-0 space-y-4">
                        <div className="flex items-center justify-between">
                            <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] sv-accent">Opportunity board</p><h2 className="mt-1 text-xl font-semibold sv-text">{category === 'all' ? 'All opening opportunities' : categories.find((item) => item.id === category)?.label}</h2></div>
                            <span className="text-xs sv-muted">{filtered.length} results</span>
                        </div>

                        {filtered.length > 0 ? (
                            <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                                {filtered.map((item, index) => <OpportunityCard key={item.id} item={item} rank={index + 1} selected={String(selected?.id) === String(item.id)} onClick={() => setSelectedId(item.id)} />)}
                            </div>
                        ) : (
                            <div className="rounded-2xl border sv-border sv-surface px-6 py-14 text-center">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--sv-accent)]/10"><Package size={25} className="sv-accent"/></div>
                                <h3 className="mt-4 text-lg font-semibold sv-text">Opening data is not connected yet</h3>
                                <p className="mx-auto mt-2 max-w-xl text-sm leading-6 sv-muted">This board is ready for verified container data. We still need the actual capsule, case, Armory and souvenir catalogues, their complete drop pools and item-level probabilities before ranking opportunities.</p>
                                <div className="mx-auto mt-5 grid max-w-2xl gap-2 text-left sm:grid-cols-2">
                                    <DataRequirement label="Container catalogue" status={dataStatus.container_catalogue}/>
                                    <DataRequirement label="Complete drop probabilities" status={dataStatus.drop_tables}/>
                                    <DataRequirement label="Matching market prices" status={dataStatus.market_prices}/>
                                    <DataRequirement label="Historical price series" status={dataStatus.price_history}/>
                                </div>
                            </div>
                        )}
                    </section>

                    <aside className="space-y-4">
                        <section className="overflow-hidden rounded-2xl border sv-border sv-surface">
                            <div className="border-b sv-border p-5">
                                <div className="flex items-center gap-2"><TrendingUp size={17} className="sv-accent"/><h2 className="font-semibold sv-text">Opening breakdown</h2></div>
                                {selected ? <><p className="mt-3 text-lg font-semibold sv-text">{selected.name}</p><p className="mt-1 text-xs sv-muted">{typeLabel(selected.type)} · {selected.drop_count ?? '—'} possible drops</p></> : <p className="mt-2 text-sm sv-muted">Select an opportunity to inspect its drop pool and expected value.</p>}
                            </div>
                            {selected ? <div className="p-5">
                                <div className="grid grid-cols-2 gap-2">
                                    <Metric label="Opening cost" value={money(selected.opening_cost)}/>
                                    <Metric label="Expected value" value={selected.expected_value != null ? money(selected.expected_value) : '—'}/>
                                    <Metric label="Estimated ROI" value={selected.roi_percent != null ? percent(selected.roi_percent) : '—'}/>
                                    <Metric label="Profit chance" value={selected.profit_chance != null ? percent(selected.profit_chance) : '—'}/>
                                </div>
                                <div className="mt-5 flex rounded-xl border sv-border p-1">
                                    <button onClick={() => setDetailMode('value')} className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold ${detailMode === 'value' ? 'bg-[var(--sv-accent)] text-white' : 'sv-muted'}`}>Value</button>
                                    <button onClick={() => setDetailMode('odds')} className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold ${detailMode === 'odds' ? 'bg-[var(--sv-accent)] text-white' : 'sv-muted'}`}>Odds</button>
                                </div>
                                <p className="mt-3 text-xs sv-muted">{detailMode === 'value' ? 'Expected market value by rarity tier.' : 'Probability of receiving each rarity tier.'}</p>
                                {Array.isArray(selected.rarity_breakdown) && selected.rarity_breakdown.length ? <div className="mt-3 space-y-3">
                                    {selected.rarity_breakdown.map((tier) => <RarityRow key={tier.name} tier={tier} mode={detailMode}/>)}
                                </div> : <div className="mt-4 rounded-xl border border-dashed sv-border px-4 py-7 text-center"><LockKeyhole size={20} className="mx-auto sv-muted"/><p className="mt-2 text-xs leading-5 sv-muted">Verified rarity odds and tier values will appear here when the complete drop table is available.</p></div>}
                                <div className="mt-5 border-t sv-border pt-4">
                                    <p className="text-xs font-semibold sv-text">Possible drops</p>
                                    {Array.isArray(selected.drops) && selected.drops.length ? <div className="mt-3 grid grid-cols-3 gap-2">{selected.drops.map((drop) => <div key={drop.id} className="rounded-xl sv-panel-soft p-2 text-center">{drop.image_url && <img src={drop.image_url} alt="" loading="lazy" className="mx-auto h-14 w-full object-contain"/>}<p className="mt-1 line-clamp-2 text-[10px] sv-text">{drop.name}</p><p className="mt-1 text-[10px] font-semibold sv-muted">{drop.price != null ? money(drop.price) : 'Price n/a'}</p></div>)}</div> : <p className="mt-2 text-xs leading-5 sv-muted">The item-level drop pool has not been verified for this container.</p>}
                                </div>
                            </div> : <div className="p-5"><div className="rounded-xl bg-[var(--sv-accent)]/5 p-4"><p className="text-sm font-medium sv-text">How the model works</p><p className="mt-2 text-xs leading-5 sv-muted">Expected value is the sum of each possible drop's market value multiplied by its probability. ROI compares that value with the full opening cost. Profit chance counts outcomes whose net sale value exceeds that cost.</p></div></div>}
                        </section>

                        <section className="rounded-2xl border sv-border sv-surface p-5">
                            <div className="flex items-center gap-2"><Calculator size={17} className="sv-accent"/><h2 className="font-semibold sv-text">Cost assumptions</h2></div>
                            <div className="mt-4 space-y-3">
                                <NumberField label="Armory Star value (USD)" value={armoryStarValue} onChange={setArmoryStarValue}/>
                                <NumberField label="Case key (USD)" value={caseKeyCost} onChange={setCaseKeyCost}/>
                                <NumberField label="Capsule key (USD)" value={capsuleKeyCost} onChange={setCapsuleKeyCost}/>
                                <NumberField label="Estimated selling fee (%)" value={sellingFee} onChange={setSellingFee}/>
                            </div>
                            <p className="mt-3 text-[11px] leading-5 sv-muted">These are local planning assumptions for the displayed session. Armory offers can use different Star amounts; souvenir openings have no separate key cost. We will apply the relevant cost to each container once its catalogue data is connected.</p>
                        </section>
                        <div className="flex items-start gap-3 rounded-xl border sv-border p-4"><ShieldAlert size={17} className="mt-0.5 shrink-0 text-amber-400"/><p className="text-xs leading-5 sv-muted">Estimates are not guaranteed sale proceeds. Market spread, fees, liquidity and price movement can change the realised result. Incomplete probability tables will never produce a ranked ROI.</p></div>
                    </aside>
                </div>
            </div>
        </AppLayout>
    );
}

function OpportunityCard({ item, rank, selected, onClick }) {
    const hasRoi = item.roi_percent != null && item.expected_value != null;
    const roi = Number(item.roi_percent || 0);
    const categoryColor = item.type === 'armory' ? 'text-emerald-300 bg-emerald-400/10' : item.type === 'capsules' ? 'text-fuchsia-300 bg-fuchsia-400/10' : item.type === 'souvenir' ? 'text-sky-300 bg-sky-400/10' : 'text-violet-300 bg-violet-400/10';
    return <button onClick={onClick} className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 ${selected ? 'border-[var(--sv-accent)] ring-1 ring-[var(--sv-accent)]/40' : 'sv-border'}`} style={{ background: item.card_background || 'var(--sv-surface)' }}>
        {item.image_url && <div className="pointer-events-none absolute inset-0 opacity-[0.12]"><img src={item.image_url} alt="" loading="lazy" className="h-full w-full object-cover"/></div>}
        <div className="relative">
            <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold sv-text">#{rank}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${categoryColor}`}>{typeLabel(item.type)}</span></div>
            <div className="mt-4 flex min-h-24 items-center gap-3">{item.image_url && <img src={item.image_url} alt="" loading="lazy" className="h-20 w-20 shrink-0 object-contain"/>}<div className="min-w-0 flex-1"><h3 className="line-clamp-2 text-base font-semibold sv-text">{item.name}</h3><p className="mt-1 text-xs sv-muted">{item.opening_cost != null ? `Cost ${money(item.opening_cost)} / opening` : 'Opening cost unavailable'}</p></div></div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t sv-border pt-3">
                <div><p className="text-[10px] sv-muted">Estimated ROI</p><p className={`mt-1 text-xl font-bold ${hasRoi && roi < 0 ? 'text-rose-400' : 'sv-text'}`}>{hasRoi ? percent(roi) : '—'}</p></div>
                <div><p className="text-[10px] sv-muted">Profit chance</p><p className="mt-1 text-xl font-bold sv-text">{item.profit_chance != null ? percent(item.profit_chance) : '—'}</p></div>
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px] sv-muted"><span>{item.price_history_available ? 'Price history available' : 'Price history unavailable'}</span><span className="inline-flex items-center gap-1 font-semibold sv-accent">Details <ChevronRight size={13}/></span></div>
        </div>
    </button>;
}

function RarityRow({ tier, mode }) {
    const value = mode === 'odds' ? tier.probability : tier.expected_value;
    const label = mode === 'odds' ? percent(tier.probability) : money(tier.average_value);
    return <div><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="font-medium sv-text">{tier.name}</span><span className="sv-muted">{label}</span></div><div className="h-2 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full bg-[var(--sv-accent)]" style={{ width: `${Math.max(0, Math.min(100, Number(value || 0)))}%` }}/></div></div>;
}

function Metric({ label, value }) {
    return <div className="rounded-xl sv-panel-soft p-3"><p className="text-[10px] sv-muted">{label}</p><p className="mt-1 text-lg font-semibold sv-text">{value}</p></div>;
}
function NumberField({ label, value, onChange }) {
    return <label className="block"><span className="mb-1.5 block text-xs sv-muted">{label}</span><input type="number" min="0" step="0.01" value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-xl border sv-border sv-surface px-3 py-2 text-sm sv-text outline-none"/></label>;
}
function DataRequirement({ label, status }) {
    const ready = status === 'complete';
    return <div className="flex items-center justify-between gap-3 rounded-lg sv-panel-soft px-3 py-2"><span className="text-xs sv-muted">{label}</span><span className={`text-[10px] font-semibold ${ready ? 'text-emerald-400' : 'text-amber-400'}`}>{ready ? 'Verified' : 'Pending'}</span></div>;
}
function typeLabel(type) {
    return ({ armory: 'Armory', cases: 'Case', capsules: 'Sticker Capsule', souvenir: 'Souvenir' })[type] || 'Opening';
}
