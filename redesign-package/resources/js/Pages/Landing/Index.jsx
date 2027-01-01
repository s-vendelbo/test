import React from 'react';
import { Activity, ArrowRight, BarChart3, Bell, Boxes, ChartNoAxesCombined, CircleDollarSign, Clock3, Layers3, PackageOpen, ShieldCheck, Wallet } from 'lucide-react';
import { Head, Link } from '@inertiajs/react';

const games = [
    {
        name: 'Counter-Strike 2',
        short: 'CS2',
        description: 'Manage your CS2 inventory, browse the skin market and use CS2-specific research tools.',
        image: '/images/games/cs2-artwork.png',
        tone: 'amber',
    },
    {
        name: 'Rust',
        short: 'RUST',
        description: 'Sync your Rust inventory, browse items and check available market prices.',
        image: '/images/games/rust-artwork.png',
        tone: 'orange',
    },
    {
        name: 'Team Fortress 2',
        short: 'TF2',
        description: 'Sync your TF2 inventory and browse available item prices and portfolio tools.',
        image: '/images/games/tf2-artwork.png',
        tone: 'red',
    },
    {
        name: 'Steam Community',
        short: 'STEAM',
        description: 'A separate workspace for supported Steam Community inventory, market data and transactions.',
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
        answer: 'SkinBuddy has game workspaces for CS2, Rust and TF2, plus a separate Steam Community workspace. Inventory availability, price coverage and research tools differ between games.',
    },
    {
        question: 'How do I connect my account?',
        answer: 'Use the Sign in with Steam button. Authentication is handled by Steam, so SkinBuddy does not ask you for your Steam password.',
    },
    {
        question: 'Are the displayed prices guaranteed sale prices?',
        answer: 'No. Values are estimates based on available market data. Actual sale proceeds can differ because of fees, liquidity, demand and market conditions.',
    },
    {
        question: 'Can I use SkinBuddy for free?',
        answer: 'Availability and features can change as SkinBuddy develops. Sign in to see the tools currently available to your account.',
    },
];

export default function Index() {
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
                    content="Browse CS2, Rust and TF2 inventories, track market prices, manage watchlists and record portfolio transactions with SkinBuddy."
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
                        description: 'Track supported CS2, Rust, TF2 and Steam Community inventories, market prices, watchlists and portfolio transactions.',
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



                <main>
                    <section className="sb-landing-hero">
                        <div className="sb-landing-shell sb-landing-hero-grid">
                            <div className="relative z-10 max-w-2xl">
                                <p className="sb-landing-kicker">
                                    <span className="sb-landing-kicker-dot" />
                                    For the skins you keep, trade and follow
                                </p>

                                <h1 className="sb-landing-title">
                                    Keep track of your skins.
                                    <span>Know where you stand.</span>
                                </h1>

                                <p className="sb-landing-lead">
                                    Keep an eye on your CS2, Rust and TF2 items, check available market prices, and keep a record of what you buy and sell.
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

                    <section className="sb-landing-proof-strip" aria-label="SkinBuddy features">
                        <div className="sb-landing-shell sb-landing-proof-grid">
                            <div><span className="sb-landing-proof-icon"><Boxes size={18}/></span><strong>Game inventories</strong><small>CS2, Rust and TF2</small></div>
                            <div><span className="sb-landing-proof-icon"><BarChart3 size={18}/></span><strong>Market explorer</strong><small>Listings and price history</small></div>
                            <div><span className="sb-landing-proof-icon"><Bell size={18}/></span><strong>Watchlists & alerts</strong><small>Follow items you care about</small></div>
                            <div><span className="sb-landing-proof-icon"><Wallet size={18}/></span><strong>Portfolio records</strong><small>Purchases, sales and value</small></div>
                        </div>
                    </section>

                    <section id="platform" className="sb-landing-platform">
                        <div className="sb-landing-shell">
                            <div className="sb-landing-section-heading">
                                <p className="sb-landing-eyebrow">What you can do</p>
                                <h2>The tools you need to manage your collection.</h2>
                                <p>SkinBuddy is built around the everyday jobs of owning and trading game items.</p>
                            </div>
                            <div className="sb-landing-feature-grid">
                                <article className="sb-landing-feature sb-landing-feature-wide">
                                    <div className="sb-landing-feature-copy">
                                        <span className="sb-landing-feature-icon"><Layers3 size={18}/></span>
                                        <p className="sb-landing-eyebrow">Inventory & portfolio</p>
                                        <h3>See your items and keep the numbers straight.</h3>
                                        <p>Sync supported game inventories, browse your items, and record purchases and sales. Portfolio views use the transaction details you have entered alongside available market estimates.</p>
                                    </div>
                                    <div className="sb-landing-feature-list">
                                        <div><Boxes size={16}/><span>Game-specific inventories</span></div>
                                        <div><Wallet size={16}/><span>Purchase and sale records</span></div>
                                        <div><ChartNoAxesCombined size={16}/><span>Estimated value and performance</span></div>
                                    </div>
                                </article>
                                <article className="sb-landing-feature">
                                    <span className="sb-landing-feature-icon"><BarChart3 size={18}/></span>
                                    <p className="sb-landing-eyebrow">Market tools</p>
                                    <h3>Research an item before you make a move.</h3>
                                    <p>Browse available listings, inspect recorded price history and compare supported marketplace quotes. Market Discovery highlights changes in price and supply where enough history is available.</p>
                                    <div className="sb-landing-feature-foot"><span>Market · Discovery · Analytics</span><ArrowRight size={15}/></div>
                                </article>
                                <article className="sb-landing-feature">
                                    <span className="sb-landing-feature-icon"><Bell size={18}/></span>
                                    <p className="sb-landing-eyebrow">Watchlist & alerts</p>
                                    <h3>Keep an eye on the items that matter.</h3>
                                    <p>Save items to your watchlist and set price alerts, so you can follow selected skins without searching for them every time.</p>
                                    <div className="sb-landing-feature-foot"><span>Watchlist · Price alerts</span><ArrowRight size={15}/></div>
                                </article>
                                <article className="sb-landing-feature">
                                    <span className="sb-landing-feature-icon"><PackageOpen size={18}/></span>
                                    <p className="sb-landing-eyebrow">CS2 opening research</p>
                                    <h3>Check the maths before opening.</h3>
                                    <p>Compare CS2 cases, Armory collections, sticker capsules and souvenir packages. Expected returns are only shown when the odds and price coverage meet the model's requirements.</p>
                                    <div className="sb-landing-feature-foot"><span>Opening calculator · CS2</span><ArrowRight size={15}/></div>
                                </article>
                                <article className="sb-landing-feature">
                                    <span className="sb-landing-feature-icon"><Activity size={18}/></span>
                                    <p className="sb-landing-eyebrow">Steam Community</p>
                                    <h3>A separate view for your Steam items.</h3>
                                    <p>Connect your Steam account to browse supported Community inventory, check market information and keep a separate transaction history.</p>
                                    <div className="sb-landing-feature-foot"><span>Steam inventory · Market · Transactions</span><ArrowRight size={15}/></div>
                                </article>
                            </div>
                        </div>
                    </section>

                    <section id="games" className="sb-landing-games-section">
                        <div className="sb-landing-shell">
                            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
                                <div className="sb-landing-section-heading mb-0">
                                    <p className="sb-landing-eyebrow">Supported games and workspaces</p>
                                    <h2>Choose your game workspace.</h2>
                                    <p>Choose a game workspace to browse its supported inventory and market data. Steam Community inventory is available in its own section.</p>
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
                                <p className="sb-landing-eyebrow">Getting started</p>
                                <h2>Start with Steam. Then make it yours.</h2>
                                <p>There is no complicated setup. Connect your account, choose a game and start with the tools you actually need.</p>
                            </div>
                            <div className="sb-landing-steps">
                                <div><span>01</span><h3>Sign in through Steam</h3><p>SkinBuddy uses Steam’s sign-in flow. Your Steam password is entered on Steam, not on SkinBuddy.</p></div>
                                <div><span>02</span><h3>Make your inventory visible</h3><p>For inventory imports, the relevant Steam game inventory needs to be public. Then sync the games you want to use.</p></div>
                                <div><span>03</span><h3>Record and follow</h3><p>Add your buy and sell details, save items to your watchlist and check the market tools for the games you follow.</p></div>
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
                                Prices shown in SkinBuddy come from available marketplace data and may be incomplete or out of date. A lowest listing is not the same as a completed sale or the amount you will receive after fees. Some research views are hidden when price or probability data is missing.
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
                                    <p>Start with the inventory and market tools that are available for your games.</p>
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
                        <p>© {new Date().getFullYear()} SkinBuddy. Tools for people who care about their collections.</p>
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
