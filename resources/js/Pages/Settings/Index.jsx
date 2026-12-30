import React, { useEffect, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import {
    Check, Moon, Sun, Palette, Monitor, Coins,
    Languages, ArrowDownUp, SlidersHorizontal, RotateCcw,
    ShieldCheck, TrendingUp,
} from 'lucide-react';

import {
    accentOptions,
    applyThemePreferences,
    getThemePreferences,
    themeOptions,
} from '@/lib/theme';

const currencies = [
    { value: 'DKK', label: 'Danish kroner', symbol: 'kr.' },
    { value: 'EUR', label: 'Euro', symbol: '€' },
    { value: 'USD', label: 'US dollars', symbol: '$' },
    { value: 'GBP', label: 'British pounds', symbol: '£' },
    { value: 'SEK', label: 'Swedish kronor', symbol: 'kr' },
    { value: 'NOK', label: 'Norwegian kroner', symbol: 'kr' },
    { value: 'PLN', label: 'Polish zloty', symbol: 'zł' },
];

const defaultSettings = {
    currency: 'EUR',
    language: 'en',
    decimals: '2',
    sorting: 'name',
    priceChanges: true,
    compactMode: false,
    confirmActions: true,
};

const readSettings = () => {
    try {
        const saved = JSON.parse(localStorage.getItem('skinvault:settings') || '{}');
        return { ...defaultSettings, ...saved };
    } catch {
        return defaultSettings;
    }
};

function SettingSection({ icon: Icon, title, description, children }) {
    return (
        <section className="group relative overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#1b1d30] via-[#141626] to-[#10121e] p-5 shadow-xl shadow-black/10 transition-all duration-300 hover:border-violet-400/20 sm:p-6">
            <div className="flex items-center gap-3">
                <div className="rounded-xl border border-violet-400/20 bg-violet-400/[0.09] p-2.5 text-violet-300 shadow-lg shadow-violet-950/20">
                    <Icon size={19} />
                </div>
                <div>
                    <h3 className="text-sm font-bold tracking-wide text-white">{title}</h3>
                    <p className="mt-1 text-xs leading-5 text-zinc-400">{description}</p>
                </div>
            </div>
            <div className="mt-5">{children}</div>
        </section>
    );
}

function SelectSetting({ label, value, onChange, options }) {
    return (
        <label className="block">
            <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-400">{label}</span>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="w-full rounded-xl border border-white/[0.09] bg-[#171827] px-3 py-3 text-sm text-zinc-200 outline-none transition hover:border-white/20 focus:border-violet-400/50 focus:ring-2 focus:ring-violet-400/10"
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </label>
    );
}

function ToggleSetting({ title, description, checked, onChange }) {
    return (
        <div className="flex items-center justify-between gap-4 py-3">
            <div>
                <p className="text-sm font-semibold text-white">{title}</p>
                <p className="mt-1 text-xs leading-5 text-zinc-400">{description}</p>
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative h-6 w-11 shrink-0 rounded-full border border-white/10 transition-all duration-200 ${
                    checked ? 'bg-violet-500 shadow-lg shadow-violet-950/30' : 'bg-zinc-700'
                }`}
            >
                <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-md transition-all duration-200 ${
                        checked ? 'left-6' : 'left-1'
                    }`}
                />
            </button>
        </div>
    );
}

export default function SettingsIndex() {
    const [preferences, setPreferences] = useState(getThemePreferences);
    const [settings, setSettings] = useState(readSettings);

const { auth } = usePage().props;

const [hideUntradables, setHideUntradables] = useState(
    Boolean(auth.user?.hide_untradables)
);

const updateHideUntradables = (value) => {
    const previous = hideUntradables;
    setHideUntradables(value);

    router.patch('/settings/preferences', {
        hide_untradables: value,
    }, {
        preserveScroll: true,
        onError: () => setHideUntradables(previous),
    });
};


    useEffect(() => {
        const sync = (event) => setPreferences(event.detail || getThemePreferences());
        window.addEventListener('skinvault:theme-change', sync);
        return () => window.removeEventListener('skinvault:theme-change', sync);
    }, []);

    const updateTheme = (changes) => {
        const next = { ...preferences, ...changes };
        setPreferences(next);
        applyThemePreferences(next);
    };

    const updateSetting = (key, value) => {
        const next = { ...settings, [key]: value };
        setSettings(next);
        localStorage.setItem('skinvault:settings', JSON.stringify(next));

        if (key === 'currency') {
            window.dispatchEvent(new CustomEvent('skinvault:currency-change', {
                detail: value,
            }));
        }

        window.dispatchEvent(new CustomEvent('skinvault:settings-change', {
            detail: next,
        }));
    };

    const resetSettings = () => {
        if (!window.confirm('Are you sure you want to reset your settings?')) return;

        setSettings(defaultSettings);
        localStorage.setItem('skinvault:settings', JSON.stringify(defaultSettings));

        const defaultTheme = { theme: 'dark', accent: accentOptions[0]?.value };
        applyThemePreferences(defaultTheme);
        setPreferences(getThemePreferences());

        window.dispatchEvent(new CustomEvent('skinvault:settings-change', {
            detail: defaultSettings,
        }));
        window.dispatchEvent(new CustomEvent('skinvault:currency-change', {
            detail: 'EUR',
        }));
    };

    return (
        <AppLayout title="Settings">
            <Head title="Settings" />

            <div className="relative isolate mx-auto max-w-5xl space-y-7 overflow-hidden px-1 pb-10">
                <div className="pointer-events-none absolute -left-40 top-0 -z-10 h-96 w-96 rounded-full bg-violet-500/[0.07] blur-[120px]" />
                <div className="pointer-events-none absolute -right-40 top-[600px] -z-10 h-96 w-96 rounded-full bg-indigo-500/[0.06] blur-[120px]" />
                <div className="relative overflow-hidden rounded-3xl border border-violet-400/[0.14] bg-gradient-to-br from-[#211b38] via-[#151729] to-[#111321] p-6 shadow-xl shadow-violet-950/10 sm:p-8">
                    <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-violet-500/[0.10] blur-[80px]" />
                    <div className="relative">
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-violet-300">
                        Personalise
                    </p>
                    <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
                        Settings
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-zinc-400">
                        Customise your SkinBuddy experience.
                    </p>
                    </div>
                </div>

                <SettingSection
                    icon={Coins}
                    title="Currency"
                    description="Choose the currency used to display prices."
                >
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {currencies.map((option) => {
                            const selected = settings.currency === option.value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => updateSetting('currency', option.value)}
                                    className={`group flex items-center justify-between rounded-xl border p-3.5 text-left shadow-sm transition-all duration-200 ${
                                        selected
                                            ? 'border-violet-400/40 bg-violet-400/[0.09] shadow-lg shadow-violet-950/10'
                                            : 'border-white/[0.07] bg-white/[0.02] hover:border-violet-400/25 hover:bg-white/[0.045]'
                                    }`}
                                >
                                    <span>
                                        <span className="block text-sm font-semibold text-white">
                                            {option.value}
                                        </span>
                                        <span className="mt-1 block text-xs text-zinc-400">
                                            {option.label}
                                        </span>
                                    </span>
                                    <span className="text-sm text-zinc-300">{option.symbol}</span>
                                    {selected && <Check size={16} className="text-emerald-400" />}
                                </button>
                            );
                        })}
                    </div>
                </SettingSection>

                <SettingSection
                    icon={Languages}
                    title="Language"
                    description="Choose your preferred interface language."
                >
                    <SelectSetting
                        label="Display language"
                        value={settings.language}
                        onChange={(value) => updateSetting('language', value)}
                        options={[
                            { value: 'en', label: 'English' },
                            { value: 'da', label: 'Dansk' },
                        ]}
                    />
                </SettingSection>

                <SettingSection
                    icon={Monitor}
                    title="Interface theme"
                    description="Switch between dark and light mode."
                >
                    <div className="grid gap-3 sm:grid-cols-2">
                        {themeOptions.map((option) => {
                            const selected = preferences.theme === option.value;
                            const Icon = option.value === 'dark' ? Moon : Sun;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => updateTheme({ theme: option.value })}
                                    aria-pressed={selected}
                                    className={`group rounded-xl border p-4 text-left shadow-sm transition-all duration-200 ${
                                        selected
                                            ? 'border-violet-400/40 bg-violet-400/[0.09] shadow-lg shadow-violet-950/10'
                                            : 'border-white/[0.07] bg-white/[0.02] hover:border-violet-400/25 hover:bg-white/[0.045]'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-sm font-semibold text-white">
                                            <Icon size={17} />
                                            {option.label}
                                        </span>
                                        {selected && <Check size={17} className="text-emerald-400" />}
                                    </div>
                                    <p className="mt-2 text-xs text-zinc-400">
                                        {option.description}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </SettingSection>

                <SettingSection
                    icon={Palette}
                    title="Accent colour"
                    description="Choose the highlight colour used throughout SkinBuddy."
                >
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {accentOptions.map((option) => {
                            const selected = preferences.accent === option.value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => updateTheme({ accent: option.value })}
                                    aria-pressed={selected}
                                    className={`group flex items-center gap-3 rounded-xl border p-3.5 text-left shadow-sm transition-all duration-200 ${
                                        selected
                                            ? 'border-violet-400/35 bg-violet-400/[0.08] shadow-lg shadow-violet-950/10'
                                            : 'border-white/[0.07] bg-white/[0.02] hover:border-violet-400/25 hover:bg-white/[0.045]'
                                    }`}
                                >
                                    <span
                                        className="flex h-8 w-8 items-center justify-center rounded-full"
                                        style={{ backgroundColor: option.color }}
                                    >
                                        {selected && <Check size={17} className="text-slate-950" />}
                                    </span>
                                    <span className="text-xs font-semibold text-white">
                                        {option.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </SettingSection>

                <SettingSection
                    icon={SlidersHorizontal}
                    title="Price display"
                    description="Control how prices are displayed."
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <SelectSetting
                            label="Decimal places"
                            value={settings.decimals}
                            onChange={(value) => updateSetting('decimals', value)}
                            options={[
                                { value: '0', label: 'No decimals (100 kr.)' },
                                { value: '2', label: 'Two decimals (100.00 kr.)' },
                            ]}
                        />
                        <SelectSetting
                            label="Default skin sorting"
                            value={settings.sorting}
                            onChange={(value) => updateSetting('sorting', value)}
                            options={[
                                { value: 'name', label: 'Name' },
                                { value: 'price_asc', label: 'Price: low to high' },
                                { value: 'price_desc', label: 'Price: high to low' },
                                { value: 'newest', label: 'Newest first' },
                            ]}
                        />
                    </div>
                </SettingSection>

                <SettingSection
                    icon={TrendingUp}
                    title="Display preferences"
                    description="Choose how market information and items appear."
                >
                    <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-white/[0.015] px-4">
<ToggleSetting
    title="Hide untradable items"
    description="Hide items that cannot currently be traded from your inventory and portfolio."
    checked={hideUntradables}
    onChange={updateHideUntradables}
/>
                        <ToggleSetting
                            title="Price change colours"
                            description="Use green and red to highlight price movements."
                            checked={settings.priceChanges}
                            onChange={(value) => updateSetting('priceChanges', value)}
                        />
                        <ToggleSetting
                            title="Compact mode"
                            description="Use a more compact layout for skin cards."
                            checked={settings.compactMode}
                            onChange={(value) => updateSetting('compactMode', value)}
                        />
                    </div>
                </SettingSection>

                <SettingSection
                    icon={ShieldCheck}
                    title="Safety"
                    description="Control confirmations for important actions."
                >
                    <ToggleSetting
                        title="Confirm important actions"
                        description="Ask before deleting or performing important actions."
                        checked={settings.confirmActions}
                        onChange={(value) => updateSetting('confirmActions', value)}
                    />
                </SettingSection>

                <section className="relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-rose-400/[0.13] bg-gradient-to-br from-[#251a27] via-[#171522] to-[#111321] p-5 shadow-xl shadow-rose-950/10 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div>
                        <h3 className="text-sm font-semibold text-white">Reset settings</h3>
                        <p className="mt-1 text-xs text-zinc-500">
                            Restore the default SkinBuddy preferences.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={resetSettings}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-2.5 text-sm font-semibold text-rose-200 transition-all duration-200 hover:border-rose-400/40 hover:bg-rose-400/[0.12] hover:text-rose-100"
                    >
                        <RotateCcw size={16} />
                        Reset preferences
                    </button>
                </section>

                <p className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-xs leading-5 text-zinc-500">
                    Preferences are currently stored in this browser. Account-wide syncing can be added later.
                </p>
            </div>
        </AppLayout>
    );
}
