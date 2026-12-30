import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { applyThemePreferences, getThemePreferences } from './lib/theme';
import { applyAppSettings, getAppSettings } from './lib/appSettings';

applyThemePreferences(getThemePreferences());
applyAppSettings(getAppSettings());

createInertiaApp({
    title: (title) => `${title} - SkinBuddy`,

    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx')
        ),

    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
});
