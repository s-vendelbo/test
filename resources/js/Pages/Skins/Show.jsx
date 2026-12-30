import React, { useEffect, useState } from 'react';
import useCurrency from '@/hooks/useCurrency';
import { getAppSettings } from '@/lib/appSettings';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft, Package, ShieldCheck, Activity, Receipt,
    Gem, ChartNoAxesCombined, Sparkles, Tag
} from 'lucide-react';
import {
    ResponsiveContainer, AreaChart, Area,
    XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';


const money = (value, currency = 'DKK') => {
    if (value === null || value === undefined || value === '') return '—';

    const precision = getAppSettings().decimals === '0' ? 0 : 2;

    try {
        return new Intl.NumberFormat('da-DK', {
            style: 'currency',
            currency,
            minimumFractionDigits: precision,
            maximumFractionDigits: precision,
        }).format(Number(value));
    } catch {
        return `${Number(value).toFixed(precision)} ${currency}`;
    }
};
