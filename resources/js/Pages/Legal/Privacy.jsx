import React from 'react';
import { Head, Link } from '@inertiajs/react';

const sections = [
    {
        title: '1. Information we collect',
        content: [
            'When you sign in with Steam, SkinBuddy receives information made available through Steam authentication, such as your Steam account identifier and public profile information.',
            'Depending on the features you use and your Steam privacy settings, we may process information about supported game inventories and associated item details.',
            'We also process technical information needed to operate and secure the website, such as basic request and error logs.',
        ],
    },
    {
        title: '2. How we use information',
        content: [
            'We use account and inventory information to provide your SkinBuddy dashboard, display supported items, calculate portfolio estimates and provide market information.',
            'Technical information may be used to maintain the service, diagnose problems, prevent abuse and improve reliability.',
            'We do not ask for or need your Steam password. Authentication is handled through Steam.',
        ],
    },
    {
        title: '3. Market data and item values',
        content: [
            'SkinBuddy collects and displays market information from supported sources. Prices and portfolio values are estimates and may be delayed, incomplete or different from actual sale prices.',
            'Market information is used to provide price history, item comparisons and other market features.',
        ],
    },
    {
        title: '4. Steam and third-party services',
        content: [
            'Steam is an external service operated by Valve. When you use Steam sign-in, your authentication is subject to Steam and Valve policies.',
            'SkinBuddy may rely on hosting, database, market-data and other technical providers to operate the service. Information is shared with providers only as needed for their services, subject to the arrangements in place.',
        ],
    },
    {
        title: '5. Data storage and security',
        content: [
            'We take reasonable steps to protect information handled by SkinBuddy. No online service can guarantee absolute security.',
            'Information is retained for as long as needed to provide the service, maintain records, meet legal obligations and resolve disputes.',
        ],
    },
    {
        title: '6. Your choices and requests',
        content: [
            'You can manage certain account preferences through SkinBuddy settings.',
            'You may request access to, correction of or deletion of personal information by contacting us. Some information may need to be retained where required by law or for legitimate operational purposes.',
        ],
    },
    {
        title: '7. Cookies and website operation',
        content: [
            'SkinBuddy may use essential cookies or similar technologies to support login sessions, security and normal website functionality.',
            'If optional analytics or advertising technologies are introduced, this policy should be updated to explain them and any choices available to you.',
        ],
    },
    {
        title: '8. Changes to this policy',
        content: [
            'This policy may be updated as SkinBuddy develops. The latest version will be published on this page with an updated date.',
        ],
    },
];

export default function Privacy() {
    return (
        <>
            <Head>
                <title>Privacy Policy – SkinBuddy</title>
                <meta
                    name="description"
                    content="Read how SkinBuddy handles Steam sign-in, gaming inventory information and website data."
                />
                <meta name="robots" content="index, follow" />
                <link rel="canonical" href="https://skinbuddy.org/privacy" />
            </Head>

            <div className="sb-legal min-h-screen bg-[#080d0b] text-white">
                <header className="border-b border-white/[0.07]">
                    <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
                        <Link href="/" className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/25 bg-gradient-to-br from-violet-400 via-purple-500 to-indigo-700 text-xl font-black text-white">
                                S
                            </div>
                            <span className="text-lg font-bold">SkinBuddy</span>
                        </Link>

                        <Link href="/" className="text-sm text-zinc-400 transition hover:text-white">
                            Back to home →
                        </Link>
                    </div>
                </header>

                <main className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-400">
                        Legal information
                    </p>

                    <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
                        Privacy Policy
                    </h1>

                    <p className="mt-5 text-sm text-zinc-500">
                        Last updated: 29 December 2026
                    </p>

                    <p className="mt-8 text-base leading-8 text-zinc-300">
                        Your privacy matters. This policy explains how SkinBuddy
                        handles information when you visit the website or use
                        its gaming inventory and market features.
                    </p>

                    <div className="mt-12 space-y-10">
                        {sections.map((section) => (
                            <section key={section.title} className="border-t border-white/[0.08] pt-7">
                                <h2 className="text-xl font-bold text-white">
                                    {section.title}
                                </h2>

                                <div className="mt-4 space-y-4">
                                    {section.content.map((paragraph, index) => (
                                        <p key={index} className="text-sm leading-7 text-zinc-400">
                                            {paragraph}
                                        </p>
                                    ))}
                                </div>
                            </section>
                        ))}
                    </div>

                    <div className="mt-14 rounded-2xl border border-violet-400/15 bg-violet-400/[0.04] p-6">
                        <h2 className="text-lg font-bold">Privacy questions?</h2>
                       <p className="mt-2 text-sm leading-7 text-zinc-400">
    For privacy questions, data access requests or deletion requests,
    contact us at{' '}
    <a
        href="mailto:support@skinbuddy.org"
        className="text-violet-300 hover:text-violet-200"
    >
        support@skinbuddy.org
    </a>.
</p>
                    </div>
                </main>

                <footer className="border-t border-white/[0.07]">
                    <div className="mx-auto max-w-5xl px-6 py-8 text-xs text-zinc-500">
                        © {new Date().getFullYear()} SkinBuddy. All rights reserved.
                    </div>
                </footer>
            </div>
        </>
    );
}
