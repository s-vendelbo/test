import React from 'react';
import { Activity, ArrowRight, BarChart3, Boxes, ChartNoAxesCombined, CircleDollarSign, Clock3, Layers3, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { Head, Link } from '@inertiajs/react';

const games = [
    {
        name: 'Counter-Strike 2',
        short: 'CS2',
        description: 'Track your loadout, follow skin prices and understand how your collection moves.',
        image: '/images/games/cs2-artwork.png',
        tone: 'amber',
    },
    {
        name: 'Rust',
        short: 'RUST',
        description: 'Keep tabs on Rust items and explore the market around your inventory.',
        image: '/images/games/rust-artwork.png',
        tone: 'orange',
    },
    {
        name: 'Team Fortress 2',
        short: 'TF2',
        description: 'Bring your TF2 items into one place and follow their available market values.',
        image: '/images/games/tf2-artwork.png',
        tone: 'red',
    },
    {
        name: 'Steam Community',
        short: 'STEAM',
        description: 'Explore supported Steam inventory and Community Market information.',
        image: '/images/games/steam-artwork.png',
        tone: 'blue',
    },
];

const pillars = [
    {
        number: '01',
        title: 'Know what you own',
        description: 'Bring supported inventories together and get a clearer view of the items in your collection.',
        detail: 'Inventory',
    },
    {
        number: '02',
        title: 'Understand the market',
        description: 'Explore available prices, price history and market movement without treating estimates as guarantees.',
        detail: 'Market data',
    },
    {
        number: '03',
        title: 'Follow your performance',
        description: 'Keep track of portfolio value, purchases and sales as your collection changes over time.',
        detail: 'Portfolio',
    },
];

const questions = [
    {
        question: 'Which games does SkinBuddy support?',
        answer: 'SkinBuddy currently brings together supported inventory and market information for Counter-Strike 2, Rust, Team Fortress 2 and the Steam Community Market. Available data varies by game and item.',
    },
    {
        question: 'How do I connect my account?',
        answer: 'Use the Sign in with Steam button. Authentication is handled by Steam, so SkinBuddy does not ask you for your Steam password.',
    },
    {
        question: 'Are the displayed prices guaranteed selling prices?',
        answer: 'No. Values are estimates based on available market data. Actual sale proceeds can differ because of fees, liquidity, demand and market conditions.',
    },
    {
        question: 'Can I use SkinBuddy for free?',
        answer: 'SkinBuddy is currently in Early Access. You can connect your Steam account and explore the features that are available today.',
    },
];

export default function Index({ earlyAccess, marketLastUpdated }) {
    const formattedUpdate = marketLastUpdated
        ? new Intl.DateTimeFormat(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(new Date(marketLastUpdated))
        : null;

    return (
        <>
            <Head>
                <title>SkinBuddy — Your gaming inventory, in perspective</title>
                <meta
                    head-key="description"
                    name="description"
                    content="Bring your CS2, Rust, TF2 and Steam items together. Track your gaming inventory, explore market prices and follow your portfolio with SkinBuddy."
                />
                <meta head-key="robots" name="robots" content="index, follow" />
                <link head-key="canonical" rel="canonical" href="https://skinbuddy.org/" />
                <meta property="og:type" content="website" />
                <meta property="og:site_name" content="SkinBuddy" />
                <meta property="og:title" content="SkinBuddy — Your gaming inventory, in perspective" />
                <meta
                    property="og:description"
                    content="Track your gaming inventory, explore market prices and follow your portfolio across CS2, Rust, TF2 and Steam."
                />
                <meta property="og:url" content="https://skinbuddy.org/" />
                <script type="application/ld+json">
                    {JSON.stringify({
                        '@context': 'https://schema.org',
                        '@type': 'SoftwareApplication',
                        name: 'SkinBuddy',
                        url: 'https://skinbuddy.org/',
                        applicationCategory: 'GameApplication',
                        operatingSystem: 'Web',
                        description: 'Gaming inventory tracking and market insights for CS2, Rust, TF2 and supported Steam items.',
                        offers: {
                            '@type': 'Offer',
                            price: '0',
                            priceCurrency: 'USD',
                        },
                    })}
                </script>
            </Head>

            <div className="sb-landing min-h-screen">
                <header className="sb-landing-header">
                    <div className="sb-landing-shell flex min-h-[76px] items-center justify-between gap-5">
                        <a href="/" className="sb-brand" aria-label="SkinBuddy home">
                            <span className="sb-brand-mark">S</span>
                            <span className="min-w-0">
                                <span className="block text-lg font-semibold tracking-tight">SkinBuddy</span>
                                <span className="block text-[10px] uppercase tracking-[0.2em] sb-landing-muted">Inventory · Market · Insight</span>
                            </span>
                        </a>

                        <nav className="flex items-center gap-3" aria-label="Main navigation">
                            <a href="#games" className="hidden px-3 py-2 text-sm font-medium sb-landing-muted transition hover:text-[var(--sv-text)] sm:inline-flex">
                                Supported games
                            </a>
                            <a href="#platform" className="hidden px-3 py-2 text-sm font-medium sb-landing-muted transition hover:text-[var(--sv-text)] md:inline-flex">
                                Platform
                            </a>
                            <a href="#how-it-works" className="hidden px-3 py-2 text-sm font-medium sb-landing-muted transition hover:text-[var(--sv-text)] md:inline-flex">
                                How it works
                            </a>
                            <a href="/auth/steam/redirect" className="sb-landing-button">
                                <SteamMark />
                                <span>Sign in with Steam</span>
                            </a>
                        </nav>
                    </div>
                </header>

                {earlyAccess?.enabled && (
                    <div className="sb-landing-notice">
                        <div className="sb-landing-shell flex flex-col gap-2 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                            <p className="leading-5">
                                <span className="mr-2 font-semibold uppercase tracking-[0.14em] sb-landing-accent">Early Access</span>
                                {earlyAccess.message}
                            </p>
                            {formattedUpdate && (
                                <p className="shrink-0 sb-landing-muted">
                                    Market data updated {formattedUpdate}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                <main>
                    <section className="sb-landing-hero">
                        <div className="sb-landing-shell sb-landing-hero-grid">
                            <div className="relative z-10 max-w-2xl">
                                <p className="sb-landing-kicker">
                                    <span className="sb-landing-kicker-dot" />
                                    A clearer view of your digital collection
                                </p>

                                <h1 className="sb-landing-title">
                                    Your skins have a story.
                                    <span>See the whole picture.</span>
                                </h1>

                                <p className="sb-landing-lead">
                                    Your gaming inventory, market prices and portfolio activity — brought together in one place.
                                    Less guesswork. A better view of what you own.
                                </p>

                                <div className="mt-8 flex flex-wrap items-center gap-3">
                                    <a href="/auth/steam/redirect" className="sb-landing-button sb-landing-button-large">
                                        <SteamMark />
                                        Sign in with Steam
                                        <span aria-hidden="true">↗</span>
                                    </a>
                                    <a href="#how-it-works" className="sb-landing-secondary-link">
                                        Explore SkinBuddy <span aria-hidden="true">↓</span>
                                    </a>
                                </div>

                                <div className="sb-landing-trustline">
                                    <span><ShieldCheck size={13}/> Steam authentication</span>
                                    <span aria-hidden="true">·</span>
                                    <span><Activity size={13}/> Market estimates, clearly labelled</span>
                                    <span aria-hidden="true">·</span>
                                    <span><Clock3 size={13}/> Early Access</span>
                                </div>
                            </div>

                            <div className="sb-landing-art" role="img" aria-label="Artwork representing supported gaming collections">
                                <div className="sb-landing-art-glow" />
                                <div className="sb-landing-art-label">
                                    <span className="sb-landing-art-dot" />
                                    YOUR COLLECTION, IN FOCUS
                                </div>
                                <div className="sb-landing-art-stack">
                                    <div className="sb-landing-art-card sb-landing-art-card-back">
                                        <img src="/images/games/rust-artwork.png" alt="" loading="lazy" decoding="async" />
                                    </div>
                                    <div className="sb-landing-art-card sb-landing-art-card-mid">
                                        <img src="/images/games/tf2-artwork.png" alt="" loading="lazy" decoding="async" />
                                    </div>
                                    <div className="sb-landing-art-card sb-landing-art-card-front">
                                        <img src="/images/games/cs2-artwork.png" alt="" loading="eager" fetchPriority="high" decoding="async" />
                                        <div className="sb-landing-art-caption">
                                            <span>COUNTER-STRIKE 2</span>
                                            <strong>Inventory meets insight.</strong>
                                        </div>
                                    </div>
                                </div>
                                <div className="sb-landing-art-footnote">CS2 · RUST · TF2 · STEAM</div>
                            </div>
                        </div>
                    </section>

                    <section className="sb-landing-proof-strip" aria-label="SkinBuddy platform principles">
                        <div className="sb-landing-shell sb-landing-proof-grid">
                            <div><span className="sb-landing-proof-icon"><Boxes size={18}/></span><strong>One collection view</strong><small>Supported inventories together</small></div>
                            <div><span className="sb-landing-proof-icon"><ChartNoAxesCombined size={18}/></span><strong>Market context</strong><small>Prices and recorded history</small></div>
                            <div><span className="sb-landing-proof-icon"><Wallet size={18}/></span><strong>Portfolio tracking</strong><small>Purchases, sales and value</small></div>
                            <div><span className="sb-landing-proof-icon"><ShieldCheck size={18}/></span><strong>Clear assumptions</strong><small>Estimates, not promises</small></div>
                        </div>
                    </section>

                    <section id="platform" className="sb-landing-platform">
                        <div className="sb-landing-shell">
                            <div className="sb-landing-section-heading">
                                <p className="sb-landing-eyebrow">A toolkit, not just a price checker</p>
                                <h2>From inventory to informed decisions.</h2>
                                <p>SkinBuddy brings the everyday collection tools together with deeper market and portfolio research.</p>
                            </div>
                            <div className="sb-landing-feature-grid">
                                <article className="sb-landing-feature sb-landing-feature-wide">
                                    <div className="sb-landing-feature-copy">
                                        <span className="sb-landing-feature-icon"><Layers3 size={18}/></span>
                                        <p className="sb-landing-eyebrow">01 · Collection</p>
                                        <h3>See what you actually own.</h3>
                                        <p>Bring supported game inventories into a single view. Browse items, follow changes and understand where your collection is concentrated.</p>
                                    </div>
                                    <div className="sb-landing-mini-portfolio" aria-hidden="true">
                                        <div className="sb-landing-mini-top"><span>COLLECTION OVERVIEW</span><span className="sb-landing-mini-live">SYNCED DATA</span></div>
                                        <div className="sb-landing-mini-bars"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div>
                                        <div className="sb-landing-mini-legend"><span>CS2</span><span>RUST</span><span>TF2</span></div>
                                    </div>
                                </article>
                                <article className="sb-landing-feature">
                                    <span className="sb-landing-feature-icon"><BarChart3 size={18}/></span>
                                    <p className="sb-landing-eyebrow">02 · Market</p>
                                    <h3>Put price moves in context.</h3>
                                    <p>Explore available listings, recorded price history, market signals and data freshness.</p>
                                    <div className="sb-landing-feature-foot"><span>Market explorer</span><ArrowRight size={15}/></div>
                                </article>
                                <article className="sb-landing-feature">
                                    <span className="sb-landing-feature-icon"><CircleDollarSign size={18}/></span>
                                    <p className="sb-landing-eyebrow">03 · Performance</p>
                                    <h3>Follow capital and value.</h3>
                                    <p>Track recorded purchases and sales alongside estimated holdings value and portfolio performance.</p>
                                    <div className="sb-landing-feature-foot"><span>Portfolio analytics</span><ArrowRight size={15}/></div>
                                </article>
                            </div>
                        </div>
                    </section>

                    <section id="how-it-works" className="sb-landing-section">
                        <div className="sb-landing-shell">
                            <div className="sb-landing-section-heading">
                                <p className="sb-landing-eyebrow">Built around your collection</p>
                                <h2>More context. Better decisions.</h2>
                                <p>SkinBuddy connects the pieces that usually live in separate places, so you can spend less time piecing together information.</p>
                            </div>

                            <div className="sb-landing-pillars">
                                {pillars.map((pillar) => (
                                    <article className="sb-landing-pillar" key={pillar.number}>
                                        <div className="flex items-center justify-between gap-4">
                                            <span className="sb-landing-number">{pillar.number}</span>
                                            <span className="sb-landing-pill">{pillar.detail}</span>
                                        </div>
                                        <h3>{pillar.title}</h3>
                                        <p>{pillar.description}</p>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section id="games" className="sb-landing-games-section">
                        <div className="sb-landing-shell">
                            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
                                <div className="sb-landing-section-heading mb-0">
                                    <p className="sb-landing-eyebrow">One home for your items</p>
                                    <h2>Your games. One overview.</h2>
                                    <p>Explore the supported ecosystems and the inventory and market information available for each.</p>
                                </div>
                                <a href="/auth/steam/redirect" className="sb-landing-text-link">
                                    Connect with Steam <span aria-hidden="true">↗</span>
                                </a>
                            </div>

                            <div className="sb-landing-game-grid">
                                {games.map((game) => (
                                    <article className={`sb-landing-game-card sb-game-${game.tone}`} key={game.short}>
                                        <img
                                            src={game.image}
                                            alt={`${game.name} artwork`}
                                            loading="lazy"
                                            decoding="async"
                                        />
                                        <div className="sb-landing-game-overlay" />
                                        <div className="sb-landing-game-copy">
                                            <span>{game.short}</span>
                                            <h3>{game.name}</h3>
                                            <p>{game.description}</p>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="sb-landing-workflow">
                        <div className="sb-landing-shell sb-landing-workflow-inner">
                            <div className="sb-landing-section-heading mb-0">
                                <p className="sb-landing-eyebrow">A straightforward start</p>
                                <h2>Connect. Explore. Keep track.</h2>
                                <p>Start with Steam authentication, then choose the parts of SkinBuddy that are useful to your collection.</p>
                            </div>
                            <div className="sb-landing-steps">
                                <div><span>01</span><h3>Sign in securely</h3><p>Use Steam’s sign-in flow. SkinBuddy never asks you to enter your Steam password into the site.</p></div>
                                <div><span>02</span><h3>Explore your items</h3><p>Review supported inventory data and browse available market information.</p></div>
                                <div><span>03</span><h3>Build your picture</h3><p>Record transactions and follow portfolio value as your collection changes.</p></div>
                            </div>
                        </div>
                    </section>

                    <section className="sb-landing-data-note">
                        <div className="sb-landing-shell sb-landing-data-note-inner">
                            <div>
                                <p className="sb-landing-eyebrow">Clarity over hype</p>
                                <h2>Know what the numbers mean.</h2>
                            </div>
                            <p>
                                Market values are estimates based on available data, not guaranteed sale prices.
                                Fees, demand and liquidity all matter. SkinBuddy keeps that distinction clear so
                                you can use the information with the right context.
                            </p>
                        </div>
                    </section>

                    <section className="sb-landing-faq">
                        <div className="sb-landing-shell">
                            <div className="sb-landing-section-heading">
                                <p className="sb-landing-eyebrow">A few useful details</p>
                                <h2>Before you connect.</h2>
                            </div>
                            <div className="sb-landing-faq-grid">
                                {questions.map((item) => (
                                    <article key={item.question} className="sb-landing-faq-item">
                                        <h3>{item.question}</h3>
                                        <p>{item.answer}</p>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="sb-landing-final">
                        <div className="sb-landing-shell">
                            <div className="sb-landing-final-panel">
                                <div>
                                    <p className="sb-landing-eyebrow">Start with your Steam account</p>
                                    <h2>Bring your collection into focus.</h2>
                                    <p>Connect once and explore the inventory and market tools available in SkinBuddy.</p>
                                </div>
                                <a href="/auth/steam/redirect" className="sb-landing-button sb-landing-button-large">
                                    <SteamMark />
                                    Sign in with Steam
                                    <span aria-hidden="true">↗</span>
                                </a>
                            </div>
                        </div>
                    </section>
                </main>

                <footer className="sb-landing-footer">
                    <div className="sb-landing-shell flex flex-col gap-4 py-7 text-xs sm:flex-row sm:items-center sm:justify-between">
                        <p>© {new Date().getFullYear()} SkinBuddy. Built for people who care about their collections.</p>
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                            <Link href="/privacy">Privacy</Link>
                            <Link href="/terms">Terms</Link>
                            <span>CS2 · Rust · TF2 · Steam</span>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}

function SteamMark() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor">
            <path d="M12.1 0C5.7 0 .5 5 .1 11.3l6.4 2.7a3.7 3.7 0 0 1 2.1-.6l2.9-4.2v-.1a5 5 0 1 1 5 5h-.2l-4.2 3a3.8 3.8 0 0 1-7.5.7L0 15.9C1.8 20.6 6.4 24 11.8 24 18.5 24 24 18.6 24 12S18.7 0 12.1 0ZM8.5 18.2l-1.5-.6a2.8 2.8 0 0 0 5.3-.6c0-.1 0-.3-.1-.4l3.1-2.2h.1a4 4 0 1 0-4-4v.1l-2.1 3.1c-.2 0-.4-.1-.6-.1-.5 0-1 .1-1.4.4l1.5.6a2.1 2.1 0 0 1-.3 4.1Z" />
        </svg>
    );
}
