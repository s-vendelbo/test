import React from 'react';
import { Head, Link } from '@inertiajs/react';

const games = [
    {
        name: 'Counter-Strike 2',
        short: 'CS2',
        description: 'Explore skins, inspect market prices and keep track of your collection.',
        color: 'from-amber-500/20 to-orange-500/5',
        border: 'border-amber-400/20',
        accent: 'text-amber-300',
        image: '/images/games/cs2-artwork.png',
    },
    {
        name: 'Rust',
        short: 'RUST',
        description: 'Follow Rust item values and discover what is happening in the market.',
        color: 'from-orange-500/20 to-red-500/5',
        border: 'border-orange-400/20',
        accent: 'text-orange-300',
        image: '/images/games/rust-artwork.png',
    },
    {
        name: 'Team Fortress 2',
        short: 'TF2',
        description: 'Browse item values and follow your TF2 inventory.',
        color: 'from-red-500/20 to-rose-500/5',
        border: 'border-red-400/20',
        accent: 'text-red-300',
        image: '/images/games/tf2-artwork.png',
    },
    {
        name: 'Steam Community',
        short: 'STEAM',
        description: 'Explore Steam Community Market data and your wider inventory.',
        color: 'from-sky-500/20 to-blue-500/5',
        border: 'border-sky-400/20',
        accent: 'text-sky-300',
        image: '/images/games/steam-artwork.png',
    },
];

const features = [
    {
        number: '01',
        title: 'Inventory tracking',
        description: 'Keep your gaming items organised and get a clearer picture of what your collection contains.',
    },
    {
        number: '02',
        title: 'Market insights',
        description: 'Explore available market prices and follow how item values change over time.',
    },
    {
        number: '03',
        title: 'Portfolio overview',
        description: 'See your collection in one place and understand how its estimated value develops.',
    },
];

export default function Index({ earlyAccess, marketLastUpdated }) {
    const formattedUpdate = marketLastUpdated
        ? new Intl.DateTimeFormat('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Europe/Copenhagen',
        }).format(new Date(marketLastUpdated))
        : 'Update time unavailable';

    return (
        <>
            <Head>
                <title>SkinBuddy – Gaming Inventory & Skin Market Insights</title>
                <meta
                    head-key="description"
                    name="description"
                    content="Track your CS2, Rust and TF2 inventory with SkinBuddy. Explore skin prices, market trends and your gaming portfolio in one place."
                />
                <meta head-key="robots" name="robots" content="index, follow" />
                <link head-key="canonical" rel="canonical" href="https://skinbuddy.org/" />
                <meta property="og:type" content="website" />
                <meta property="og:site_name" content="SkinBuddy" />
                <meta property="og:title" content="SkinBuddy – Your Gaming Inventory" />
                <meta
                    property="og:description"
                    content="Explore gaming inventories, skin prices and market insights for CS2, Rust, TF2 and Steam."
                />
                <meta property="og:url" content="https://skinbuddy.org/" />
                <script type="application/ld+json">
    {JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "SkinBuddy",
        "url": "https://skinbuddy.org/",
        "applicationCategory": "GameApplication",
        "operatingSystem": "Web",
        "description": "Track CS2, Rust and TF2 gaming inventories, explore skin prices and follow market trends with SkinBuddy.",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        }
    })}
</script>
            </Head>

            <div className="sb-landing min-h-screen overflow-hidden bg-[#080d0b] text-white">
                <header className="border-b border-white/[0.07]">
                    <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
                        <a href="/" className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/25 bg-gradient-to-br from-violet-400 via-purple-500 to-indigo-700 text-xl font-black text-white shadow-lg shadow-purple-950/40">
    S
</div>
                            <div>
                                <div className="text-lg font-bold tracking-tight">SkinBuddy</div>
                                <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">Your gaming inventory</div>
                            </div>
                        </a>

                        <nav className="flex items-center gap-3">
                            <a href="/login" className="px-3 py-2 text-sm font-medium text-zinc-300 transition hover:text-white">
                                Log in
                            </a>
                            <a href="/auth/steam/redirect" className="rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-bold text-[#06110c] transition hover:bg-emerald-300">
                                Sign in with Steam
                            </a>
                        </nav>
                    </div>
                </header>

                {earlyAccess?.enabled && (
                    <div className="border-b border-emerald-400/10 bg-emerald-400/[0.045]">
                        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs leading-relaxed text-emerald-100/80">
                                <span className="mr-2 font-bold uppercase tracking-wider text-emerald-300">Early Access</span>
                                {earlyAccess.message}
                            </p>
                            <p className="shrink-0 text-[11px] text-zinc-400">
                                Latest market data: {formattedUpdate} · Copenhagen time
                            </p>
                        </div>
                    </div>
                )}

                <main>
                    <section className="relative">
                        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(16,185,129,0.13),transparent_60%)]" />
                        <div className="relative mx-auto max-w-7xl px-6 pb-24 pt-24 sm:pb-32 sm:pt-32">
                            <div className="max-w-3xl">
                                <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-1.5 text-xs font-semibold text-emerald-300">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                    Built for the gaming community
                                </div>

                                <h1 className="text-5xl font-black leading-[1.05] tracking-tight sm:text-7xl">
                                    Your inventory.
                                    <br />
                                    <span className="bg-gradient-to-r from-emerald-300 to-teal-500 bg-clip-text text-transparent">
                                        Your market.
                                    </span>
                                    <br />
                                    One place.
                                </h1>

                                <p className="mt-7 max-w-2xl text-base leading-8 text-zinc-400 sm:text-lg">
                                    Keep an eye on your gaming collection, explore skin prices and follow market movements.
                                    SkinBuddy brings your CS2, Rust, TF2 and Steam items together.
                                </p>

                                <div className="mt-9 flex flex-wrap gap-3">
    <a href="/auth/steam/redirect" className="rounded-xl bg-violet-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-950/30 transition hover:-translate-y-0.5 hover:bg-violet-400">
        Sign in with Steam →
    </a>
</div>
                            </div>

                            
<div className="mt-20 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
    {games.map((game) => (
        <article
            key={game.short}
            className={`group relative min-h-[280px] overflow-hidden rounded-2xl border ${game.border} bg-gradient-to-br ${game.color} transition duration-300 hover:-translate-y-2 hover:shadow-2xl`}
        >
            <img
                src={game.image}
                alt={`${game.name} artwork`}
                className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-110"
                loading="lazy"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-[#08080f] via-[#08080f]/65 to-black/10" />

            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-40" />

            <div className="relative flex min-h-[280px] flex-col justify-end p-5">
                <span className={`mb-2 text-[10px] font-black tracking-[0.2em] ${game.accent}`}>
                    {game.short}
                </span>

                <h2 className="text-xl font-black text-white">
                    {game.name}
                </h2>

                <p className="mt-2 text-sm leading-6 text-zinc-300">
                    {game.description}
                </p>

                <div className={`mt-4 h-1 w-10 rounded-full ${game.accent.replace('text-', 'bg-')}`} />
            </div>
        </article>
    ))}
</div>

                        </div>
                    </section>

                    <section className="border-y border-white/[0.06] bg-white/[0.015]">
                        <div className="mx-auto max-w-7xl px-6 py-20 sm:py-24">
                            <div className="max-w-2xl">
                                <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">Made to keep things clear</p>
                                <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                                    More than a list of items.
                                </h2>
                                <p className="mt-4 leading-7 text-zinc-400">
                                    Whether you collect, trade or simply like keeping track of your items,
                                    SkinBuddy gives you useful information without getting in the way.
                                </p>
                            </div>

                            <div className="mt-12 grid gap-8 md:grid-cols-3">
                                {features.map((feature) => (
                                    <article key={feature.number} className="border-t border-emerald-400/20 pt-5">
                                        <span className="text-xs font-bold tracking-widest text-emerald-400">{feature.number}</span>
                                        <h3 className="mt-5 text-xl font-bold">{feature.title}</h3>
                                        <p className="mt-3 text-sm leading-7 text-zinc-400">{feature.description}</p>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </section>
<section className="border-t border-white/[0.06] bg-[#0b1018]">
    <div className="mx-auto max-w-7xl px-6 py-20 sm:py-24">
        <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-400">
                Explore the markets
            </p>

            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                One place for your gaming inventory and market insights
            </h2>

            <p className="mt-5 leading-8 text-zinc-400">
                SkinBuddy brings gaming inventory tracking and market information
                together. Whether you collect skins, trade items or simply want
                to understand what your collection contains, you can explore
                supported games from one place.
            </p>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-2">
            <article>
                <h3 className="text-xl font-bold text-white">
                    CS2 skin inventory and price tracking
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                    Explore Counter-Strike 2 skins, follow available market prices
                    and review the estimated value of your inventory. SkinBuddy
                    helps you keep track of your collection and see how item
                    prices change over time.
                </p>
            </article>

            <article>
                <h3 className="text-xl font-bold text-white">
                    Rust item values and market trends
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                    Keep an overview of your Rust items and explore market values.
                    Follow price movements and get a clearer picture of the items
                    in your collection.
                </p>
            </article>

            <article>
                <h3 className="text-xl font-bold text-white">
                    Team Fortress 2 item collection
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                    Browse your TF2 items and follow their estimated market values.
                    Keep your collection organised and explore the information
                    available for supported items.
                </p>
            </article>

            <article>
                <h3 className="text-xl font-bold text-white">
                    Steam inventory overview
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                    Bring your supported Steam inventory information into one
                    convenient overview. SkinBuddy uses Steam sign-in to connect
                    your account and help organise your gaming items.
                </p>
            </article>
        </div>
    </div>
</section>

<section className="border-t border-white/[0.06] bg-[#0b1018]">
    <div className="mx-auto max-w-7xl px-6 py-20 sm:py-24">
        <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-400">
                Frequently asked questions
            </p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                Questions about SkinBuddy
            </h2>
            <p className="mt-4 leading-7 text-zinc-400">
                A few things worth knowing before connecting your Steam account.
            </p>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-2">
            <article>
                <h3 className="text-lg font-bold text-white">
                    What is SkinBuddy?
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                    SkinBuddy is a gaming inventory and market insights platform
                    for players who want a clearer overview of their CS2, Rust,
                    TF2 and supported Steam items.
                </p>
            </article>

            <article>
                <h3 className="text-lg font-bold text-white">
                    Can I track my CS2 inventory?
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                    Yes. SkinBuddy can connect to your Steam account and display
                    supported CS2 inventory items, including available item
                    details and estimated market values.
                </p>
            </article>

            <article>
                <h3 className="text-lg font-bold text-white">
                    Does SkinBuddy support Rust and TF2?
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                    SkinBuddy includes support for Rust and Team Fortress 2
                    inventory and market information. Data coverage can vary
                    between games and items while the platform is in Early Access.
                </p>
            </article>

            <article>
                <h3 className="text-lg font-bold text-white">
                    How does Steam sign-in work?
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                    You sign in through Steam's authentication service.
                    SkinBuddy uses your Steam account to identify your profile
                    and access supported public inventory information.
                </p>
            </article>

            <article>
                <h3 className="text-lg font-bold text-white">
                    Are market values guaranteed selling prices?
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                    No. Displayed values are estimates based on available market
                    data. Actual selling prices can differ due to demand,
                    fees, liquidity and market conditions.
                </p>
            </article>

            <article>
                <h3 className="text-lg font-bold text-white">
                    Is SkinBuddy finished?
                </h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">
                    SkinBuddy is currently in Early Access. We're continuing
                    to collect market data, improve coverage and refine the
                    platform.
                </p>
            </article>
        </div>
    </div>
</section>

                    <section className="mx-auto max-w-7xl px-6 py-20 sm:py-24">
                        <div className="rounded-3xl border border-emerald-400/15 bg-gradient-to-br from-emerald-400/[0.10] to-transparent p-8 sm:p-12">
                            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">Sign in with Steam</p>
                            <h2 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
                                Your collection deserves a better overview.
                            </h2>
                            <p className="mt-4 max-w-xl leading-7 text-zinc-400">
                                Join SkinBuddy and start exploring your gaming inventory and market data.
                                The platform is in Early Access, and we're continuing to improve it.
                            </p>
                            <a href="/auth/steam/redirect" className="mt-8 inline-flex rounded-xl bg-emerald-400 px-6 py-3.5 text-sm font-bold text-[#06110c] transition hover:bg-emerald-300">
                                Connect your Steam account <span className="ml-2" aria-hidden="true">→</span>
                            </a>
                        </div>
                    </section>
                </main>

                <footer className="border-t border-white/[0.07]">
                    <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
                        <p>© {new Date().getFullYear()} SkinBuddy. Built for the gaming community.</p>
        <div className="flex items-center gap-4">
    <Link href="/privacy" className="transition hover:text-white">
        Privacy Policy
    </Link>
    <Link href="/terms" className="transition hover:text-white">
        Terms of Service
    </Link>
    <span>CS2 · Rust · TF2 · Steam</span>
</div>
                    </div>
                </footer>
            </div>
        </>
    );
}