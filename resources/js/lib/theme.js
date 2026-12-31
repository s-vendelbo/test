const THEME_KEY = 'skinvault-theme';
const ACCENT_KEY = 'skinvault-accent';

export const themeOptions = [
    { value: 'dark', label: 'Dark', description: 'A focused, low-glare workspace for long sessions.' },
    { value: 'light', label: 'Light', description: 'A crisp, layered workspace with softer contrast.' },
];

export const accentOptions = [
    { value: 'emerald', label: 'Emerald', mood: 'Balanced · classic SkinBuddy', color: '#10b981', soft: '#d1fae5', darkSurface: '#15231f', lightSurface: '#f1f6f3', chart: '#60a5fa' },
    { value: 'violet', label: 'Violet', mood: 'Editorial · distinctive', color: '#9675f5', soft: '#ede9fe', darkSurface: '#211d30', lightSurface: '#f4f2f8', chart: '#67d6c1' },
    { value: 'blue', label: 'Blue', mood: 'Analytical · calm', color: '#4d8df0', soft: '#dbeafe', darkSurface: '#172437', lightSurface: '#f0f4f9', chart: '#07866f' },
    { value: 'amber', label: 'Amber', mood: 'Warm · market focused', color: '#d97706', soft: '#fef3c7', darkSurface: '#292419', lightSurface: '#f7f4ed', chart: '#60a5fa' },
    { value: 'rose', label: 'Rose', mood: 'Expressive · refined', color: '#e11d48', soft: '#ffe4e6', darkSurface: '#2a1c24', lightSurface: '#f8f1f3', chart: '#60a5fa' },
    { value: 'cyan', label: 'Cyan', mood: 'Cool · technical', color: '#0891b2', soft: '#cffafe', darkSurface: '#17272d', lightSurface: '#eef5f7', chart: '#a78bfa' },
];

export function getThemePreferences() {
    if (typeof window === 'undefined') return { theme: 'dark', accent: 'emerald' };

    const savedTheme = window.localStorage.getItem(THEME_KEY);
    const savedAccent = window.localStorage.getItem(ACCENT_KEY);

    return {
        theme: themeOptions.some(option => option.value === savedTheme) ? savedTheme : 'dark',
        accent: accentOptions.some(option => option.value === savedAccent) ? savedAccent : 'emerald',
    };
}

export function applyThemePreferences(preferences = getThemePreferences()) {
    if (typeof document === 'undefined') return;

    const theme = preferences.theme === 'light' ? 'light' : 'dark';
    const accent = accentOptions.some(option => option.value === preferences.accent)
        ? preferences.accent
        : 'emerald';

    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.accent = accent;

    if (typeof window !== 'undefined') {
        window.localStorage.setItem(THEME_KEY, theme);
        window.localStorage.setItem(ACCENT_KEY, accent);
        window.dispatchEvent(new CustomEvent('skinvault:theme-change', {
            detail: { theme, accent },
        }));
    }
}
