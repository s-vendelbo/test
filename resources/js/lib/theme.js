const THEME_KEY = 'skinvault-theme';
const ACCENT_KEY = 'skinvault-accent';

export const themeOptions = [
    { value: 'dark', label: 'Dark', description: 'The original low-light SkinBuddy look.' },
    { value: 'light', label: 'Light', description: 'A brighter interface for daytime use.' },
];

export const accentOptions = [
    { value: 'emerald', label: 'Emerald', color: '#34d399' },
    { value: 'violet', label: 'Violet', color: '#a78bfa' },
    { value: 'blue', label: 'Blue', color: '#60a5fa' },
    { value: 'amber', label: 'Amber', color: '#fbbf24' },
];

export function getThemePreferences() {
    if (typeof window === 'undefined') return { theme: 'dark', accent: 'emerald' };
    return {
        theme: window.localStorage.getItem(THEME_KEY) || 'dark',
        accent: window.localStorage.getItem(ACCENT_KEY) || 'emerald',
    };
}

export function applyThemePreferences(preferences) {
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
