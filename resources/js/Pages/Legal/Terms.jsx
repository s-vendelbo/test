import React from 'react';
import { Head, Link } from '@inertiajs/react';

const sections = [
    {
        title: '1. About SkinBuddy',
        content: [
            'SkinBuddy is a gaming inventory and market information platform covering supported games and Steam Community Market data.',
            'The platform is currently in Early Access. Features, data coverage and availability may change as development continues.',
        ],
    },
    {
        title: '2. Steam accounts and access',
        content: [
            'You may use Steam authentication to connect your account to SkinBuddy. Authentication is handled through Steam, and you remain responsible for keeping your Steam account secure.',
            'You must use the service lawfully and must not attempt to access another person’s account or information without permission.',
            'SkinBuddy is not affiliated with, endorsed by or operated by Valve Corporation.',
        ],
    },
    {
        title: '3. Market information and estimates',
        content: [
            'SkinBuddy displays market information, price history and estimated inventory values using available data sources.',
            'Prices may be delayed, incomplete or inaccurate. Estimated values are not guaranteed sale prices, offers to buy or sell, or financial advice.',
            'You are responsible for checking current market conditions before making any trading or purchasing decision.',
        ],
    },
    {
        title: '4. Acceptable use',
        content: [
            'You must not misuse the platform, interfere with its operation, attempt unauthorised access, distribute malicious code or use automated methods in ways that damage the service.',
            'You must not use SkinBuddy for unlawful activity, fraud, harassment or infringement of another person’s rights.',
        ],
    },
    {
        title: '5. User data and privacy',
        content: [
            'Your use of SkinBuddy is also subject to our Privacy Policy, which explains how information is handled.',
            'You should only connect accounts and access inventory information that you are authorised to use.',
        ],
    },
    {
        title: '6. Availability and Early Access',
        content: [
            'SkinBuddy is provided in Early Access and may contain errors, incomplete information or unavailable features.',
            'We may update, suspend or discontinue parts of the service as development and maintenance require.',
            'We do not guarantee uninterrupted access, complete market coverage or continuous data updates.',
        ],
    },
    {
        title: '7. Intellectual property',
        content: [
            'The SkinBuddy name, website design, original content and platform software are protected by applicable intellectual property laws.',
            'Game names, trademarks and third-party materials belong to their respective owners. Their appearance on SkinBuddy does not imply endorsement.',
        ],
    },
    {
        title: '8. Disclaimer and liability',
        content: [
            'To the extent permitted by applicable law, SkinBuddy is provided without guarantees that the service will always be accurate, available or error-free.',
            'Nothing in these terms excludes or limits liability where such exclusion or limitation is not permitted by law. Your mandatory rights under applicable consumer protection laws remain unaffected.',
        ],
    },
    {
        title: '9. Changes and termination',
        content: [
            'We may update these terms as SkinBuddy develops. Continued use after updated terms are published means you acknowledge the revised terms, to the extent permitted by applicable law.',
            'We may restrict or suspend access where necessary to protect the service, users or comply with legal obligations.',
        ],
    },
    {
        title: '10. Governing law',
        content: [
            'These terms are subject to applicable laws. Nothing in this section removes mandatory protections or rights you may have under the laws that apply to you.',
        ],
    },
];

export default function Terms() {
    return (
        <>
            <Head>
                <title>Terms of Service – SkinBuddy</title>
                <meta
                    name="description"
                    content="Read the terms and conditions for using SkinBuddy gaming inventory and market insights."
                />
                <meta name="robots" content="index, follow" />
                <link rel="canonical" href="https://skinbuddy.org/terms" />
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
                        Terms of Service
                    </h1>

                    <p className="mt-5 text-sm text-zinc-500">
                        Last updated: 29 December 2026
                    </p>

                    <p className="mt-8 text-base leading-8 text-zinc-300">
                        Welcome to SkinBuddy. These terms explain the basic
                        conditions for accessing and using our website and services.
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
                        <h2 className="text-lg font-bold">Questions?</h2>
                        <p className="mt-2 text-sm leading-7 text-zinc-400">
    For questions about these terms or the SkinBuddy service,
    contact us at{' '}
    <a
        href="mailto:support@skinbuddy.org"
        className="text-violet-300 hover:text-violet-200"
    >
        support@skinbuddy.org
    </a>.
</p>
                    </div>

                    <p className="mt-8 text-sm text-zinc-500">
                        Also read our{' '}
                        <Link href="/privacy" className="text-violet-300 hover:text-violet-200">
                            Privacy Policy
                        </Link>.
                    </p>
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
