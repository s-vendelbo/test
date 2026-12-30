export const DEFAULT_APP_SETTINGS = {
    currency: 'EUR',
    decimals: '2',
    portfolioSort: 'name',
    compactMode: false,
    reduceMotion: false,
    confirmActions: true,
};

const SETTINGS_KEY = 'skinvault:settings';

export function getAppSettings() {
    if (typeof window === 'undefined') return { ...DEFAULT_APP_SETTINGS };

    try {
        const saved = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || '{}');
        return { ...DEFAULT_APP_SETTINGS, ...saved };
    } catch {
        return { ...DEFAULT_APP_SETTINGS };
    }
}

export function applyAppSettings(settings = getAppSettings()) {
    if (typeof document === 'undefined') return;

    document.documentElement.dataset.compact = String(Boolean(settings.compactMode));
    document.documentElement.dataset.reduceMotion = String(Boolean(settings.reduceMotion));
}

export function saveAppSettings(changes) {
    const next = { ...getAppSettings(), ...changes };

    if (typeof window !== 'undefined') {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
        applyAppSettings(next);

        window.dispatchEvent(new CustomEvent('skinvault:settings-change', {
            detail: next,
        }));

        if (Object.prototype.hasOwnProperty.call(changes, 'currency')) {
            window.dispatchEvent(new CustomEvent('skinvault:currency-change', {
                detail: next.currency,
            }));
        }
    }

    return next;
}

export function confirmAction(message) {
    if (typeof window === 'undefined') return true;

    const settings = getAppSettings();
    return settings.confirmActions ? window.confirm(message) : true;
}

export function resetAppSettings() {
    const next = { ...DEFAULT_APP_SETTINGS };

    if (typeof window !== 'undefined') {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
        applyAppSettings(next);
        window.dispatchEvent(new CustomEvent('skinvault:settings-change', {
            detail: next,
        }));
        window.dispatchEvent(new CustomEvent('skinvault:currency-change', {
            detail: next.currency,
        }));
    }

    return next;
}
