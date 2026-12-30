import { useEffect, useState } from 'react';
import { getAppSettings } from '@/lib/appSettings';

const readCurrency = () => {
    try {
        const settings = JSON.parse(
            localStorage.getItem('skinvault:settings') || '{}'
        );

        return settings.currency || 'EUR';
    } catch {
        return 'EUR';
    }
};

const formatCurrency = (value, currency, decimals = '2') => {
    const precision = decimals === '0' ? 0 : 2;
    const code = String(currency || '').toUpperCase();

    try {
        return new Intl.NumberFormat('da-DK', {
            style: 'currency',
            currency: code,
            minimumFractionDigits: precision,
            maximumFractionDigits: precision,
        }).format(value);
    } catch {
        const amount = new Intl.NumberFormat('da-DK', {
            minimumFractionDigits: precision,
            maximumFractionDigits: precision,
        }).format(value);

        return `${amount} ${code}`.trim();
    }
};

export default function useCurrency(sourceCurrency = 'DKK') {
    const [currency, setCurrency] = useState(readCurrency);
    const [rates, setRates] = useState(null);
    const [decimals, setDecimals] = useState(() => getAppSettings().decimals);

    useEffect(() => {
        const syncCurrency = () => {
            setCurrency(readCurrency());
            setDecimals(getAppSettings().decimals);
        };

        window.addEventListener('skinvault:currency-change', syncCurrency);
        window.addEventListener('skinvault:settings-change', syncCurrency);
        window.addEventListener('storage', syncCurrency);
        window.addEventListener('focus', syncCurrency);

        return () => {
            window.removeEventListener('skinvault:currency-change', syncCurrency);
            window.removeEventListener('skinvault:settings-change', syncCurrency);
            window.removeEventListener('storage', syncCurrency);
            window.removeEventListener('focus', syncCurrency);
        };
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        const loadRates = async () => {
            try {
                const response = await fetch(
                    'https://api.frankfurter.dev/v2/rates?base=eur',
                    { signal: controller.signal }
                );

                if (!response.ok) {
                    throw new Error('Exchange rates unavailable');
                }

                const data = await response.json();

                if (!Array.isArray(data)) {
                    throw new Error('Unexpected exchange-rate response');
                }

                const nextRates = { EUR: 1 };

                data.forEach((entry) => {
                    const quote = String(entry.quote || '').toUpperCase();
                    const rate = Number(entry.rate);

                    if (
                        entry.base?.toUpperCase() === 'EUR' &&
                        quote &&
                        Number.isFinite(rate) &&
                        rate > 0
                    ) {
                        nextRates[quote] = rate;
                    }
                });

                setRates(nextRates);
            } catch (error) {
                if (error.name !== 'AbortError') {
                    console.error('Currency conversion failed:', error);
                    setRates(null);
                }
            }
        };

        loadRates();

        return () => controller.abort();
    }, []);

    const sourceCode = String(sourceCurrency || 'DKK').toUpperCase();
    const targetCode = String(currency || 'EUR').toUpperCase();

    const exchangeRate =
        sourceCode === targetCode
            ? 1
            : rates?.[sourceCode] && rates?.[targetCode]
                ? rates[targetCode] / rates[sourceCode]
                : null;

    const formatMoney = (value, valueCurrency = sourceCurrency) => {
        if (value === null || value === undefined || value === '') {
            return '—';
        }

        const amount = Number(value);

        if (!Number.isFinite(amount)) {
            return '—';
        }

        const fromCode = String(valueCurrency || sourceCurrency).toUpperCase();

        if (fromCode === targetCode) {
            return formatCurrency(amount, targetCode, decimals);
        }

        const sourceRate = rates?.[fromCode];
        const targetRate = rates?.[targetCode];

        if (
            Number.isFinite(sourceRate) &&
            Number.isFinite(targetRate)
        ) {
            return formatCurrency(
                (amount / sourceRate) * targetRate,
                targetCode,
                decimals
            );
        }

        return formatCurrency(amount, fromCode, decimals);
    };

    return {
        currency,
        exchangeRate,
        formatMoney,
        formatPrice: formatMoney,
        formatConverted: (value) => formatMoney(value, sourceCurrency),
        formatConvertedMoney: (value) => formatMoney(value, sourceCurrency),
    };
}