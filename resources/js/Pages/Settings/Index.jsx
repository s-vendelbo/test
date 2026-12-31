import React, { useEffect, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
    Check, Moon, Sun, Palette, Monitor, Coins,
    SlidersHorizontal, RotateCcw, ShieldCheck, LayoutGrid,
    BriefcaseBusiness, EyeOff,
} from 'lucide-react';
import {
    accentOptions,
    applyThemePreferences,
    getThemePreferences,
    themeOptions,
} from '@/lib/theme';
import {
    getAppSettings,
    saveAppSettings,
    resetAppSettings,
} from '@/lib/appSettings';

const currencies = [
    { value: 'DKK', label: 'Danish kroner', symbol: 'kr.' },
    { value: 'EUR', label: 'Euro', symbol: '€' },
    { value: 'USD', label: 'US dollars', symbol: '$' },
    { value: 'GBP', label: 'British pounds', symbol: '£' },
    { value: 'SEK', label: 'Swedish kronor', symbol: 'kr' },
    { value: 'NOK', label: 'Norwegian kroner', symbol: 'kr' },
    { value: 'PLN', label: 'Polish zloty', symbol: 'zł' },
];

const portfolioSortOptions = [
    { value: 'name', label: 'Name' },
    { value: 'price-high', label: 'Highest value first' },
    { value: 'price-low', label: 'Lowest value first' },
    { value: 'quantity', label: 'Largest quantity first' },
    { value: 'profit-high', label: 'Highest profit first' },
    { value: 'profit-low', label: 'Lowest profit first' },
    { value: 'float-low', label: 'Lowest float first' },
    { value: 'acquired-new', label: 'Recently acquired' },
];

function SettingSection({ icon: Icon, title, description, children }) {
    return (
        <section className="rounded-2xl border sv-border sv-surface p-5 sm:p-6">
            <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border sv-border bg-[var(--sv-accent-soft)] sv-accent">
                    <Icon size={18} />
                </span>
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold sv-text">{title}</h2>
                    <p className="mt-1 text-xs leading-5 sv-muted">{description}</p>
                </div>
            </div>
            <div className="mt-5">{children}</div>
        </section>
    );
}

function SelectSetting({ label, value, onChange, options }) {
    return (
        <label className="block">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] sv-muted">{label}</span>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="w-full rounded-xl border sv-border bg-[var(--sv-surface-secondary)] px-3 py-3 text-sm sv-text outline-none transition focus:border-[var(--sv-accent)] focus:ring-2 focus:ring-[var(--sv-accent-soft)]"
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                ))}
            </select>
        </label>
    );
}

function ToggleSetting({ title, description, checked, onChange }) {
    return (
        <div className="flex items-center justify-between gap-5 py-3">
            <div className="min-w-0">
                <p className="text-sm font-medium sv-text">{title}</p>
                <p className="mt-1 text-xs leading-5 sv-muted">{description}</p>
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sv-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sv-page)] ${checked ? 'border-transparent bg-[var(--sv-accent-strong)]' : 'border-[var(--sv-border-strong)] bg-[var(--sv-surface-hover)]'}`}
            >
                <span className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-white shadow-md transition-[left] duration-200 ${checked ? 'left-6' : 'left-1'}`} />
            </button>
        </div>
    );
}

export default function SettingsIndex() {
    const { auth } = usePage().props;
    const [theme, setTheme] = useState(getThemePreferences);
    const [settings, setSettings] = useState(getAppSettings);
    const [hideUntradables, setHideUntradables] = useState(Boolean(auth.user?.hide_untradables));
    const [savingAccountSetting, setSavingAccountSetting] = useState(false);

    useEffect(() => {
        const syncTheme = (event) => setTheme(event.detail || getThemePreferences());
        const syncSettings = (event) => setSettings(event.detail || getAppSettings());
        window.addEventListener('skinvault:theme-change', syncTheme);
        window.addEventListener('skinvault:settings-change', syncSettings);
        return () => {
            window.removeEventListener('skinvault:theme-change', syncTheme);
            window.removeEventListener('skinvault:settings-change', syncSettings);
        };
    }, []);

    const updateSetting = (key, value) => {
        setSettings(saveAppSettings({ [key]: value }));
    };

    const updateTheme = (changes) => {
        const next = { ...theme, ...changes };
        setTheme(next);
        applyThemePreferences(next);
    };

    const updateHideUntradables = (value) => {
        const previous = hideUntradables;
        setHideUntradables(value);
        setSavingAccountSetting(true);

        router.patch('/settings/preferences', { hide_untradables: value }, {
            preserveScroll: true,
            onError: () => setHideUntradables(previous),
            onFinish: () => setSavingAccountSetting(false),
        });
    };

    const resetSettings = () => {
        if (!window.confirm('Reset your SkinBuddy preferences to their defaults?')) return;

        setSettings(resetAppSettings());
        const defaultTheme = { theme: 'dark', accent: 'emerald' };
        setTheme(defaultTheme);
        applyThemePreferences(defaultTheme);
        updateHideUntradables(false);
    };

    return (
        <AppLayout title="Settings">
            <Head title="Settings" />
            <div className="mx-auto w-full max-w-7xl space-y-6 pb-10">
                <header className="border-b sv-border pb-6">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] sv-accent">Your workspace</p>
                    <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-semibold tracking-tight sv-text sm:text-4xl">Settings</h1>
                            <p className="mt-2 max-w-xl text-sm leading-6 sv-muted">Tune how SkinBuddy presents your portfolio and market data.</p>
                        </div>
                        <span className="rounded-full border sv-border px-3 py-1.5 text-[11px] sv-muted">Changes apply across the workspace</span>
                    </div>
                </header>

                <div className="grid gap-5 lg:grid-cols-2">
                    <SettingSection icon={Coins} title="Display currency" description="Convert supported market values into the currency you prefer.">
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {currencies.map((option) => {
                                const selected = settings.currency === option.value;
                                return (
                                    <button key={option.value} type="button" onClick={() => updateSetting('currency', option.value)} aria-pressed={selected}
                                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-3 text-left transition ${selected ? 'border-[var(--sv-accent)] bg-[var(--sv-accent-soft)]' : 'sv-border bg-[var(--sv-surface-secondary)] hover:border-[var(--sv-border-strong)]'}`}>
                                        <span><span className="block text-sm font-semibold sv-text">{option.value}</span><span className="mt-0.5 block text-[10px] sv-muted">{option.label}</span></span>
                                        <span className="text-xs sv-muted">{option.symbol}</span>
                                        {selected && <Check size={15} className="sv-accent" />}
                                    </button>
                                );
                            })}
                        </div>
                    </SettingSection>

                    <SettingSection icon={SlidersHorizontal} title="Number formatting" description="Choose the level of precision used for displayed prices.">
                        <SelectSetting label="Decimal places" value={settings.decimals} onChange={(value) => updateSetting('decimals', value)} options={[
                            { value: '0', label: 'Whole numbers' },
                            { value: '2', label: 'Two decimal places' },
                        ]} />
                        <p className="mt-3 text-xs sv-muted">This changes display formatting only. It never rounds stored transaction or market values.</p>
                    </SettingSection>

                    <SettingSection icon={Monitor} title="Appearance" description="Dark or light mode is applied across the entire workspace.">
                        <div className="grid grid-cols-2 gap-2">
                            {themeOptions.map((option) => {
                                const selected = theme.theme === option.value;
                                const Icon = option.value === 'dark' ? Moon : Sun;
                                return <button key={option.value} type="button" onClick={() => updateTheme({ theme: option.value })} aria-pressed={selected}
                                    className={`rounded-xl border p-3 text-left transition ${selected ? 'border-[var(--sv-accent)] bg-[var(--sv-accent-soft)]' : 'sv-border bg-[var(--sv-surface-secondary)]'}`}>
                                    <span className="flex items-center gap-2 text-sm font-medium sv-text"><Icon size={16} />{option.label}</span>
                                    <span className="mt-1 block text-[11px] sv-muted">{option.description}</span>
                                </button>;
                            })}
                        </div>
                    </SettingSection>

                    <SettingSection icon={Palette} title="Color theme" description="Choose a complete palette for surfaces, cards, charts, navigation and active controls.">
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {accentOptions.map((option) => {
                                const selected = theme.accent === option.value;
                                return <button key={option.value} type="button" onClick={() => updateTheme({ accent: option.value })} aria-pressed={selected}
                                    className={`rounded-xl border p-3 text-left transition ${selected ? 'border-[var(--sv-accent)] bg-[var(--sv-accent-soft)] shadow-sm' : 'sv-border bg-[var(--sv-surface-secondary)] hover:border-[var(--sv-border-strong)]'}`}>
                                    <span className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-semibold sv-text">{option.label}</span>
                                        {selected && <Check size={15} className="sv-accent" />}
                                    </span>
                                    <span className="mt-1 block text-[10px] sv-muted">{option.mood}</span>
                                    <span className="mt-3 flex h-9 overflow-hidden rounded-lg border sv-border" aria-label={`${option.label} palette preview`}>
                                        <span className="flex-1" style={{ backgroundColor: theme.theme === 'dark' ? option.darkSurface : option.lightSurface }} />
                                        <span className="flex-1" style={{ backgroundColor: theme.theme === 'dark' ? '#0b1115' : '#ffffff' }} />
                                        <span className="flex-1" style={{ backgroundColor: option.color }} />
                                        <span className="flex-1" style={{ backgroundColor: option.chart }} />
                                    </span>
                                    <span className="mt-2 flex items-center justify-between text-[9px] sv-muted">
                                        <span>{theme.theme === 'dark' ? 'Deep surfaces' : 'Soft surfaces'}</span>
                                        <span>Accent + chart</span>
                                    </span>
                                </button>;
                            })}
                        </div>
                    </SettingSection>
                </div>

                <SettingSection icon={BriefcaseBusiness} title="Portfolio defaults" description="Choose the initial order used when opening your inventory.">
                    <SelectSetting label="Default portfolio sorting" value={settings.portfolioSort} onChange={(value) => updateSetting('portfolioSort', value)} options={portfolioSortOptions} />
                </SettingSection>

                <SettingSection icon={LayoutGrid} title="Interface behaviour" description="Adjust the density and motion of the workspace.">
                    <div className="divide-y sv-border">
                        <ToggleSetting title="Compact layout" description="Tighten spacing across supported panels and lists to fit more data on screen." checked={settings.compactMode} onChange={(value) => updateSetting('compactMode', value)} />
                        <ToggleSetting title="Reduce motion" description="Limit decorative transitions and animations throughout the interface." checked={settings.reduceMotion} onChange={(value) => updateSetting('reduceMotion', value)} />
                    </div>
                </SettingSection>

                <SettingSection icon={ShieldCheck} title="Action safety" description="Choose whether SkinBuddy asks before destructive actions.">
                    <ToggleSetting title="Confirm important actions" description="Ask before deleting transactions or removing saved items." checked={settings.confirmActions} onChange={(value) => updateSetting('confirmActions', value)} />
                </SettingSection>

                <SettingSection icon={EyeOff} title="Inventory visibility" description="This preference is saved to your account and follows you between browsers.">
                    <ToggleSetting title="Hide untradable items" description="Hide non-tradable skins from supported game portfolios." checked={hideUntradables} onChange={updateHideUntradables} />
                    {savingAccountSetting && <p className="mt-2 text-[11px] sv-muted">Saving account preference…</p>}
                </SettingSection>

                <div className="flex flex-col gap-3 rounded-2xl border sv-border bg-[var(--sv-surface-secondary)] p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div><p className="text-sm font-medium sv-text">Reset preferences</p><p className="mt-1 text-xs sv-muted">Restore local display preferences and the account inventory filter.</p></div>
                    <button type="button" onClick={resetSettings} className="inline-flex items-center justify-center gap-2 rounded-xl border sv-border px-4 py-2.5 text-sm font-medium sv-text transition hover:bg-[var(--sv-surface-hover)]"><RotateCcw size={15} />Reset to defaults</button>
                </div>
                <p className="text-[11px] leading-5 sv-muted">Display preferences are stored in this browser. Inventory visibility is stored on your account. Currency conversion uses available exchange-rate data; when a rate is unavailable, the source currency is retained.</p>
            </div>
        </AppLayout>
    );
}
