const THEME_KEY = 'skinvault-theme';
const ACCENT_KEY = 'skinvault-accent';

export const themeOptions = [
    { value: 'dark', label: 'Dark', description: 'A focused, low-glare workspace for long sessions.' },
    { value: 'light', label: 'Light', description: 'A crisp, layered workspace with softer contrast.' },
];

export const accentOptions = [
    { value: 'emerald', label: 'Emerald', mood: 'Balanced · classic SkinBuddy', color: '#10b981', soft: '#d1fae5' },
    { value: 'violet', label: 'Violet', mood: 'Editorial · distinctive', color: '#8b5cf6', soft: '#ede9fe' },
    { value: 'blue', label: 'Blue', mood: 'Analytical · calm', color: '#3b82f6', soft: '#dbeafe' },
    { value: 'amber', label: 'Amber', mood: 'Warm · market focused', color: '#d97706', soft: '#fef3c7' },
    { value: 'rose', label: 'Rose', mood: 'Expressive · refined', color: '#e11d48', soft: '#ffe4e6' },
    { value: 'cyan', label: 'Cyan', mood: 'Cool · technical', color: '#0891b2', soft: '#cffafe' },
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
