import { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { Boxes, Package, Sticker, Trophy, Calculator, ShieldAlert, Search, ArrowUpRight, LockKeyhole } from 'lucide-react';

const sections = [
    { id: 'armory', label: 'Armory', description: 'Armory collections and Star-redeemed offers.', icon: Boxes },
    { id: 'cases', label: 'Cases', description: 'Weapon cases that require a key to open.', icon: Package },
    { id: 'stickers', label: 'Stickers', description: 'Sticker capsules, including legacy key-opened capsules.', icon: Sticker },
    { id: 'souvenir', label: 'Souvenir', description: 'Souvenir packages with no separate opening key.', icon: Trophy },
];

const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value || 0));

export default function Index({ armoryCollections = [], stickerItems = [], costAssumptions = {}, dataStatus = {} }) {
    const [active, setActive] = useState('armory');
    const [search, setSearch] = useState('');
    const [stars, setStars] = useState('5');
    const [passCost, setPassCost] = useState('');
    const [keyCost, setKeyCost] = useState(String(costAssumptions.case_key_usd ?? 2.49));
    const [casePrice, setCasePrice] = useState('0');
    const [capsulePrice, setCapsulePrice] = useState('0');
    const [souvenirPrice, setSouvenirPrice] = useState('0');
    const [capsuleKeyCost, setCapsuleKeyCost] = useState('0');
    const current = sections.find((section) => section.id === active);
    const armoryCost = Number(stars || 0) * Number(costAssumptions.armory_star_usd || 0);
    const passShare = Number(passCost || 0) / 40;
    const effectiveArmoryCost = armoryCost + passShare;

    const visibleArmory = useMemo(() => armoryCollections.filter((item) => item.name.toLowerCase().includes(search.toLowerCase())), [armoryCollections, search]);
    const visibleStickers = useMemo(() => stickerItems.filter((item) => item.name.toLowerCase().includes(search.toLowerCase())), [stickerItems, search]);

    const openingCost = active === 'armory'
        ? effectiveArmoryCost
        : active === 'cases'
            ? Number(keyCost || 0) + Number(casePrice || 0)
            : active === 'stickers'
                ? Number(capsuleKeyCost || 0) + Number(capsulePrice || 0)
                : active === 'souvenir'
                    ? Number(souvenirPrice || 0)
                    : 0;

    return (
        <AppLayout title="Opening">
            <Head title="Opening & Return on Investment - SkinBuddy" />
            <div className="mx-auto max-w-7xl space-y-7">
                <header className="relative overflow-hidden rounded-3xl border sv-border sv-surface p-6 sm:p-9">
                    <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[var(--sv-accent)]/10 blur-3xl" />
                    <div className="relative max-w-3xl">
                        <p className="text-[10px] font-bold uppercase tracking-[0.22em] sv-accent">CS2 / Opening economics</p>
                        <h1 className="mt-3 text-3xl font-semibold tracking-tight sv-text sm:text-4xl">Opening, with the numbers exposed.</h1>
                        <p className="mt-3 max-w-2xl text-sm leading-6 sv-muted">Compare container costs, drop probabilities and market values. Expected returns will only appear once each container has a verified drop table and current item pricing.</p>
                    </div>
                </header>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {sections.map((section) => {
                        const Icon = section.icon;
                        const selected = active === section.id;
                        return <button key={section.id} onClick={() => { setActive(section.id); setSearch(''); }} className={`rounded-2xl border p-4 text-left transition ${selected ? 'border-[var(--sv-accent)] bg-[var(--sv-accent)]/10' : 'sv-border sv-surface hover:border-[var(--sv-accent)]/40'}`}>
                            <div className="flex items-center justify-between"><Icon size={20} className={selected ? 'sv-accent' : 'sv-muted'} />{selected && <span className="text-[10px] font-bold uppercase tracking-wider sv-accent">Selected</span>}</div>
                            <h2 className="mt-4 text-lg font-semibold sv-text">{section.label}</h2>
                            <p className="mt-1 text-xs leading-5 sv-muted">{section.description}</p>
                        </button>;
                    })}
                </div>

                <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
                    <section className="rounded-2xl border sv-border sv-surface p-5 sm:p-6">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] sv-accent">Browse category</p><h2 className="mt-1 text-2xl font-semibold sv-text">{current.label}</h2><p className="mt-1 text-sm sv-muted">{current.description}</p></div>
                            <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 sv-muted"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${current.label.toLowerCase()}...`} className="w-full rounded-xl border sv-border sv-surface py-2.5 pl-9 pr-3 text-sm sv-text outline-none sm:w-64"/></div>
                        </div>
                        {active === 'armory' && <div className="mt-5 grid gap-3 sm:grid-cols-2">
                            {visibleArmory.length ? visibleArmory.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-xl border sv-border p-3">{item.image_url && <img src={item.image_url} alt="" loading="lazy" className="h-14 w-14 rounded-lg object-contain"/>}<div className="min-w-0"><p className="text-sm font-semibold sv-text">{item.name}</p><p className="text-xs sv-muted">Collection reference</p></div></div>) : <EmptyState text="Armory collection data is not connected yet. We will not substitute ordinary drop collections and label them as Armory."/>}
                        </div>}
                        {active === 'stickers' && <div className="mt-5 grid gap-3 sm:grid-cols-2">
                            {visibleStickers.length ? visibleStickers.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-xl border sv-border p-3">{item.image_url && <img src={item.image_url} alt="" loading="lazy" className="h-14 w-14 rounded-lg object-contain"/>}<div className="min-w-0"><p className="text-sm font-semibold sv-text">{item.name}</p><p className="text-xs sv-muted">{item.rarity || 'Sticker'} · {item.price ? money(item.price) : 'Price unavailable'}</p></div></div>) : <EmptyState text="No priced sticker records were found in the current catalogue."/>}
                        </div>}
                        {(active === 'cases' || active === 'souvenir') && <div className="mt-5"><EmptyState text={active === 'cases' ? 'Case container catalogue and item-level drop tables are not connected yet.' : 'Souvenir package catalogue and tournament-specific drop tables are not connected yet.'}/></div>}
                    </section>

                    <aside className="space-y-4">
                        <section className="rounded-2xl border sv-border sv-surface p-5">
                            <div className="flex items-center gap-2"><Calculator size={18} className="sv-accent"/><h2 className="text-lg font-semibold sv-text">Opening cost model</h2></div>
                            {active === 'armory' && <div className="mt-4 space-y-3">
                                <Field label="Stars spent" value={stars} onChange={setStars} />
                                <Field label="Armory Pass price (USD)" value={passCost} onChange={setPassCost} />
                                <p className="text-xs sv-muted">Assumption: one Star = {money(costAssumptions.armory_star_usd)}. Optional pass cost is spread over 40 Stars as a planning estimate. Enter the actual pass price if you want to include it.</p>
                            </div>}
                            {active === 'cases' && <div className="mt-4"><Field label="Case purchase price (USD)" value={casePrice} onChange={setCasePrice}/><Field label="Case key (USD)" value={keyCost} onChange={setKeyCost}/><p className="mt-2 text-xs sv-muted">Default assumption: {money(costAssumptions.case_key_usd)} per key. The case purchase price is additional and must be included separately.</p></div>}
                            {active === 'stickers' && <div className="mt-4"><Field label="Capsule purchase price (USD)" value={capsulePrice} onChange={setCapsulePrice}/><Field label="Capsule key (USD)" value={capsuleKeyCost} onChange={setCapsuleKeyCost}/><p className="mt-2 text-xs sv-muted">Some capsules are free to open; older capsules may require a key. Select zero for a free capsule.</p></div>}
                            {active === 'souvenir' && <p className="mt-4 text-sm sv-muted"><Field label="Souvenir package purchase price (USD)" value={souvenirPrice} onChange={setSouvenirPrice}/><p className="mt-2 text-xs sv-muted">Opening fee: free. The package purchase price is included in the estimate.</p></p>}
                            <div className="mt-5 rounded-xl bg-[var(--sv-accent)]/10 p-4"><p className="text-xs sv-muted">Estimated cost per opening</p><p className="mt-1 text-3xl font-semibold sv-text">{money(openingCost)}</p><p className="mt-2 text-[11px] sv-muted">Cost model only — expected return is withheld until drop odds and prices are verified.</p></div>
                        </section>
                        <section className="rounded-2xl border sv-border sv-surface p-5">
                            <div className="flex items-center gap-2"><ShieldAlert size={18} className="text-amber-400"/><h2 className="text-lg font-semibold sv-text">ROI data quality</h2></div>
                            <p className="mt-3 text-sm leading-6 sv-muted">A reliable ROI needs the complete drop pool, exact probabilities, matching market names, fresh prices and a consistent selling-fee assumption.</p>
                            <div className="mt-4 space-y-2 text-xs"><Status label="Drop probabilities" ready={false}/><Status label="Container catalogue" ready={false}/><Status label="Market prices" ready={dataStatus.market_prices === 'partial'}/></div>
                        </section>
                    </aside>
                </div>
                <p className="text-xs leading-5 sv-muted">Expected value is not a prediction of the next opening. Market prices are estimates, and real sale proceeds may be lower after fees, spread and liquidity.</p>
            </div>
        </AppLayout>
    );
}

function Field({ label, value, onChange }) {
    return <label className="block"><span className="mb-1.5 block text-xs font-medium sv-muted">{label}</span><input type="number" min="0" step="0.01" value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-xl border sv-border sv-surface px-3 py-2.5 text-sm sv-text outline-none"/></label>;
}
function EmptyState({ text }) {
    return <div className="rounded-xl border border-dashed sv-border px-4 py-8 text-center sm:col-span-2"><LockKeyhole size={22} className="mx-auto sv-muted"/><p className="mx-auto mt-3 max-w-lg text-sm leading-6 sv-muted">{text}</p></div>;
}
function Status({ label, ready }) {
    return <div className="flex items-center justify-between"><span className="sv-muted">{label}</span><span className={ready ? 'text-emerald-400' : 'text-amber-400'}>{ready ? 'Partial' : 'Not connected'}</span></div>;
}
