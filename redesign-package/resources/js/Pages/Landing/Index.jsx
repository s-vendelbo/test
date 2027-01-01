import React from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    Activity, ArrowRight, Boxes, Check, ChevronRight, PackageOpen, ShieldCheck,
} from 'lucide-react';

const features = [
    {
        id: 'portfolio',
        eyebrow: '01 / Portfolio',
        title: 'Your collection, with the full picture.',
        copy: 'See what you own, what you paid and how your recorded positions compare with current market estimates. Keep realised and unrealised performance separate.',
        tags: ['Inventory', 'Transactions', 'Performance'],
        preview: 'portfolio',
    },
    {
        id: 'market',
        eyebrow: '02 / Market research',
        title: 'Look beyond the lowest listing.',
        copy: 'Browse the catalogue, follow price history and compare available marketplace quotes. Discovery helps surface changes in price and supply, with data quality kept in view.',
        tags: ['Market Explorer', 'Price history', 'Discovery'],
        preview: 'market',
    },
    {
        id: 'opening',
        eyebrow: '03 / Opening research',
        title: 'Check the odds before you open.',
        copy: 'Explore CS2 cases, Armory collections, sticker capsules and souvenir packages. Expected returns only appear when the underlying odds and price coverage are good enough.',
        tags: ['Cases', 'Armory', 'Capsules', 'Souvenir'],
        preview: 'opening',
    },
    {
        id: 'steam',
        eyebrow: '04 / Steam Community',
        title: 'A separate workspace for Steam items.',
        copy: 'Keep supported Steam Community inventory, market information and transaction history together, without mixing it into your game-specific CS2 portfolio.',
        tags: ['Inventory', 'Market', 'Transactions'],
        preview: 'steam',
    },
];

const games = [
    { name: 'Counter-Strike 2', short: 'CS2', image: '/images/games/cs2-artwork.png', description: 'Inventory, market tools and opening research.' },
    { name: 'Rust', short: 'RUST', image: '/images/games/rust-artwork.png', description: 'Inventory and available market pricing.' },
    { name: 'Team Fortress 2', short: 'TF2', image: '/images/games/tf2-artwork.png', description: 'Inventory and available item prices.' },
    { name: 'Steam Community', short: 'STEAM', image: '/images/games/steam-artwork.png', description: 'A dedicated workspace for supported items.' },
];

const faqs = [
    ['How do I connect?', 'Sign in using Steam. Your password is entered on Steam, not on SkinBuddy.'],
    ['Do I need a public inventory?', 'Yes. The relevant Steam game inventory needs to be public for SkinBuddy to import it.'],
    ['Are portfolio values guaranteed sale prices?', 'No. They are estimates based on available market data. Actual proceeds depend on fees, liquidity, demand and the price you can sell at.'],
    ['Does every item have complete price history?', 'No. Coverage varies by item and marketplace. SkinBuddy labels incomplete or older data and withholds some research when the inputs are not reliable enough.'],
];

export default function Index() {
    return (
        <>
            <Head>
                <title>SkinBuddy — Track your skins, portfolio and markets</title>
                <meta head-key="description" name="description" content="Manage supported CS2, Rust and TF2 inventories, track portfolio transactions, research market prices and compare CS2 opening returns with SkinBuddy." />
                <meta head-key="robots" name="robots" content="index, follow" />
                <link head-key="canonical" rel="canonical" href="https://skinbuddy.org/" />
                <meta property="og:type" content="website" />
                <meta property="og:site_name" content="SkinBuddy" />
                <meta property="og:title" content="SkinBuddy — Track your skins, portfolio and markets" />
                <meta property="og:description" content="Your gaming inventory, transactions and market research in one place." />
                <meta property="og:url" content="https://skinbuddy.org/" />
                <script type="application/ld+json">
                    {JSON.stringify({
                        '@context': 'https://schema.org',
                        '@type': 'SoftwareApplication',
                        name: 'SkinBuddy',
                        url: 'https://skinbuddy.org/',
                        applicationCategory: 'GameApplication',
                        operatingSystem: 'Web',
                        description: 'Manage supported gaming inventories, market information, watchlists and portfolio transactions.',
                    })}
                </script>
            </Head>

            <div className="sb-landing sb-landing-v2 min-h-screen">
                <header className="sb-landing-header">
                    <div className="sb-landing-shell sb-landing-nav">
                        <a href="/" className="sb-brand" aria-label="SkinBuddy home">
                            <span className="sb-brand-mark">S</span>
                            <span>
                                <span className="block text-lg font-semibold tracking-tight">SkinBuddy</span>
                                <span className="block text-[10px] uppercase tracking-[.2em] sb-landing-muted">Inventory · Market · Insight</span>
                            </span>
                        </a>
                        <nav className="sb-landing-nav-links" aria-label="Main navigation">
                            <a href="#features">Features</a>
                            <a href="#games">Games</a>
                            <a href="#how-it-works">How it works</a>
                            <a href="#faq">FAQ</a>
                        </nav>
                        <a href="/auth/steam/redirect" className="sb-landing-button">
                            <SteamMark /> Sign in with Steam <ArrowRight size={15} />
                        </a>
                    </div>
                </header>

                <main>
                    <section className="sb-landing-v2-hero">
                        <div className="sb-landing-shell sb-landing-v2-hero-grid">
                            <div className="sb-landing-v2-hero-copy">
                                <p className="sb-landing-kicker"><span className="sb-landing-kicker-dot" /> A better view of your game items</p>
                                <h1>Your skins.<br /><span>Your numbers.</span><br />All in one place.</h1>
                                <p className="sb-landing-lead">Keep track of your CS2, Rust and TF2 inventory, follow market prices and record what you buy and sell. No hype — just useful tools for your collection.</p>
                                <div className="sb-landing-v2-actions">
                                    <a href="/auth/steam/redirect" className="sb-landing-button sb-landing-button-large"><SteamMark /> Sign in with Steam <ArrowRight size={16} /></a>
                                    <a href="#features" className="sb-landing-v2-text-link">Take a look around <ChevronRight size={16} /></a>
                                </div>
                                <div className="sb-landing-v2-assurances">
                                    <span><ShieldCheck size={14} /> Steam sign-in</span>
                                    <span><Activity size={14} /> Market estimates labelled</span>
                                    <span><Boxes size={14} /> Multiple game workspaces</span>
                                </div>
                            </div>
                            <div className="sb-landing-hero-preview">
                                <div className="sb-landing-preview-caption"><span className="sb-landing-preview-dot" /> A LOOK INSIDE SKINBUDDY</div>
                                <ProductPreview variant="portfolio" hero />
                                <div className="sb-landing-preview-note">Interface preview · Values and holdings are not live account data</div>
                            </div>
                        </div>
                        <div className="sb-landing-shell sb-landing-v2-gamebar">
                            {games.map((game) => (
                                <div key={game.short}><span>{game.short}</span><strong>{game.name}</strong></div>
                            ))}
                        </div>
                    </section>

                    <section id="features" className="sb-landing-v2-features">
                        <div className="sb-landing-shell">
                            <div className="sb-landing-v2-section-intro">
                                <p className="sb-landing-eyebrow">Built around the way you use your items</p>
                                <h2>Less tab-hopping.<br /><span>More useful context.</span></h2>
                                <p>From checking one skin to keeping an eye on an entire collection, the tools are connected — but each has a clear job.</p>
                            </div>
                            <div className="sb-landing-v2-feature-list">
                                {features.map((feature, index) => (
                                    <article className={`sb-landing-showcase ${index % 2 ? 'is-reversed' : ''}`} key={feature.id}>
                                        <div className="sb-landing-showcase-copy">
                                            <p className="sb-landing-eyebrow">{feature.eyebrow}</p>
                                            <h3>{feature.title}</h3>
                                            <p>{feature.copy}</p>
                                            <div className="sb-landing-showcase-tags">{feature.tags.map((tag) => <span key={tag}><Check size={12} />{tag}</span>)}</div>
                                        </div>
                                        <div className="sb-landing-showcase-visual">
                                            <div className="sb-landing-showcase-window">
                                                <div className="sb-landing-window-bar"><span /><span /><span /><small>{feature.id === 'steam' ? 'Steam Community' : feature.id === 'opening' ? 'CS2 Opening' : feature.id === 'market' ? 'Market Explorer' : 'Portfolio'}</small></div>
                                                <ProductPreview variant={feature.preview} />
                                            </div>
                                            <span className="sb-landing-showcase-index">SKINBUDDY / {String(index + 1).padStart(2, '0')}</span>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section id="games" className="sb-landing-v2-games">
                        <div className="sb-landing-shell">
                            <div className="sb-landing-v2-section-intro">
                                <p className="sb-landing-eyebrow">Supported workspaces</p>
                                <h2>Pick your game.<br /><span>Get to what matters.</span></h2>
                                <p>Each workspace focuses on the inventory and market information available for that game. Steam Community has its own separate area.</p>
                            </div>
                            <div className="sb-landing-v2-game-grid">
                                {games.map((game) => (
                                    <article className="sb-landing-v2-game-card" key={game.short}>
                                        <img src={game.image} alt="" loading="lazy" decoding="async" />
                                        <div className="sb-landing-v2-game-overlay" />
                                        <div className="sb-landing-v2-game-copy"><span>{game.short}</span><h3>{game.name}</h3><p>{game.description}</p></div>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="sb-landing-v2-how" id="how-it-works">
                        <div className="sb-landing-shell sb-landing-v2-how-grid">
                            <div className="sb-landing-v2-section-intro">
                                <p className="sb-landing-eyebrow">Getting started</p>
                                <h2>Up and running<br /><span>in a few steps.</span></h2>
                                <p>Start with your Steam account, then choose which parts of SkinBuddy are useful to you.</p>
                            </div>
                            <div className="sb-landing-v2-steps">
                                <div><b>01</b><section><h3>Sign in with Steam</h3><p>Authentication happens through Steam. SkinBuddy never asks you to enter your Steam password on this site.</p></section></div>
                                <div><b>02</b><section><h3>Make your inventory public</h3><p>Set the relevant game inventory to public so SkinBuddy can import the items you want to track.</p></section></div>
                                <div><b>03</b><section><h3>Sync, record and follow</h3><p>Sync your games, add purchase and sale details, then use watchlists and market tools to follow items.</p></section></div>
                            </div>
                        </div>
                    </section>

                    <section className="sb-landing-v2-trust">
                        <div className="sb-landing-shell sb-landing-v2-trust-inner">
                            <div><p className="sb-landing-eyebrow">A note on the numbers</p><h2>Useful estimates.<br /><span>Not promises.</span></h2></div>
                            <p>Market prices can be incomplete or out of date. A lowest listing is not a completed sale, and it is not necessarily what you will receive after fees. Portfolio values are estimates; opening research is withheld when key price or probability data is missing.</p>
                        </div>
                    </section>

                    <section id="faq" className="sb-landing-v2-faq">
                        <div className="sb-landing-shell">
                            <div className="sb-landing-v2-section-intro"><p className="sb-landing-eyebrow">Good to know</p><h2>Before you <span>connect.</span></h2></div>
                            <div className="sb-landing-v2-faq-grid">{faqs.map(([question, answer]) => <article key={question}><h3>{question}</h3><p>{answer}</p></article>)}</div>
                        </div>
                    </section>

                    <section className="sb-landing-v2-cta">
                        <div className="sb-landing-shell"><div className="sb-landing-v2-cta-panel"><div><p className="sb-landing-eyebrow">Your collection starts here</p><h2>Bring it all into focus.</h2><p>Connect your Steam account and explore the tools available for your games.</p></div><a href="/auth/steam/redirect" className="sb-landing-button sb-landing-button-large"><SteamMark /> Sign in with Steam <ArrowRight size={16} /></a></div></div>
                    </section>
                </main>

                <footer className="sb-landing-footer"><div className="sb-landing-shell sb-landing-v2-footer"><p>© {new Date().getFullYear()} SkinBuddy. Made for people who care about their collections.</p><div><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><span>CS2 · Rust · TF2 · Steam</span></div></div></footer>
            </div>
        </>
    );
}

function ProductPreview({ variant, hero = false }) {
    const titles = {
        portfolio: ['Portfolio overview', 'Holdings and performance'],
        market: ['Market Explorer', 'Browse items and compare quotes'],
        opening: ['Opening research', 'Odds, costs and expected returns'],
        steam: ['Steam inventory', 'Your supported Community items'],
    };

    return (
        <div className={`sb-landing-product-preview is-${variant} ${hero ? 'is-hero' : ''}`}>
            <div className="sb-landing-product-head">
                <div>
                    <small>SKINBUDDY / {variant.toUpperCase()}</small>
                    <strong>{titles[variant][0]}</strong>
                    <span>{titles[variant][1]}</span>
                </div>
                <span className="sb-landing-demo-badge">SAMPLE DATA</span>
            </div>

            {variant === 'portfolio' && <>
                <div className="sb-landing-preview-metrics">
                    <div><small>ESTIMATED VALUE</small><b>€4,286.70</b><span>Current market estimate</span></div>
                    <div><small>INVESTED</small><b>€3,740.00</b><span>Recorded purchase cost</span></div>
                    <div><small>TOTAL RETURN</small><b className="demo-positive">+€546.70 <em>(+14.6%)</em></b><span>Realised + unrealised</span></div>
                </div>
                <div className="sb-landing-preview-chart">
                    <div className="sb-landing-preview-chart-label"><span>Portfolio performance</span><span>Last 30 days · EUR</span></div>
                    <svg viewBox="0 0 640 150" preserveAspectRatio="none" aria-hidden="true">
                        <path className="chart-grid" d="M0 30H640M0 75H640M0 120H640" />
                        <path className="chart-line-secondary" d="M0 118 C70 105 85 111 140 90 S225 99 275 75 S355 85 410 62 S500 72 550 44 S600 48 640 32" />
                        <path className="chart-line" d="M0 132 C60 128 90 114 140 116 S220 96 275 100 S350 78 410 82 S485 60 550 65 S600 42 640 36" />
                    </svg>
                    <div className="sb-landing-chart-axis"><span>1 Dec</span><span>8 Dec</span><span>15 Dec</span><span>22 Dec</span><span>Today</span></div>
                </div>
                <div className="sb-landing-preview-foot"><span><i /> Market value</span><span><i /> Invested capital</span><span>Example portfolio · not live data</span></div>
            </>}

            {variant === 'market' && <>
                <div className="sb-landing-preview-toolbar"><span>⌕ &nbsp; Search skins...</span><span>CS2 <b>⌄</b></span><span>Filters <b>＋</b></span></div>
                <div className="sb-landing-preview-table">
                    <div className="table-head"><span>ITEM</span><span>LOWEST ASK</span><span>24H</span><span>HISTORY</span></div>
                    {[
                        ['AK-47 | Redline', '€14.20', '+2.4%', 'View'],
                        ['AWP | Neo-Noir', '€26.85', '−1.2%', 'View'],
                        ['USP-S | Printstream', '€48.10', '+4.8%', 'View'],
                        ['M4A1-S | Decimator', '€9.64', '−0.6%', 'View'],
                    ].map(([name, price, change, history], i) => <div className="table-row" key={name}>
                        <i className={`item-swatch swatch-${i}`} />
                        <span>{name}<small>{['Field-Tested', 'Minimal Wear', 'Field-Tested', 'Minimal Wear'][i]}</small></span>
                        <b>{price}</b>
                        <em className={change.startsWith('+') ? 'demo-positive' : 'demo-negative'}>{change}</em>
                    </div>)}
                </div>
                <div className="sb-landing-preview-foot"><span>Example listings · prices are illustrative</span><span>Not completed sale prices</span></div>
            </>}

            {variant === 'opening' && <>
                <div className="sb-landing-preview-tabs"><span className="active">Cases</span><span>Armory</span><span>Capsules</span><span>Souvenir</span></div>
                <div className="sb-landing-opening-card">
                    <div className="opening-art"><PackageOpen size={30} /></div>
                    <div><small>CASE ANALYSIS / CS2</small><strong>Revolution Case</strong><span>Case + key · Estimated outcome value</span></div>
                    <div className="opening-status">Sample model</div>
                </div>
                <div className="sb-landing-opening-summary">
                    <div><span>Opening cost</span><b>€2.89</b></div>
                    <div><span>Modelled expected value</span><b>€2.54</b></div>
                    <div><span>Estimated difference</span><b className="demo-negative">−€0.35</b></div>
                </div>
                <div className="sb-landing-opening-bars">
                    <div><span>Drop odds</span><b>Rarity-weighted outcomes</b><i><em style={{ width: '84%' }} /></i></div>
                    <div><span>Price coverage</span><b>Exact item and wear variants</b><i><em style={{ width: '68%' }} /></i></div>
                </div>
                <div className="sb-landing-preview-foot"><span>Illustrative figures, not a live recommendation</span><span>Odds and prices can vary</span></div>
            </>}

            {variant === 'steam' && <>
                <div className="sb-landing-preview-toolbar"><span>Steam Community</span><span>Inventory</span><span>Transactions</span></div>
                <div className="sb-landing-steam-list">
                    {[
                        ['TF2', 'Mann Co. Supply Crate Key', 'Team Fortress 2', 'Marketable', '€3.42'],
                        ['CS2', 'Sticker Capsule', 'Counter-Strike 2', 'Tradable', '€1.18'],
                        ['DOTA', 'Treasure item', 'Dota 2', 'Marketable', '€0.76'],
                    ].map(([symbol, name, status, marketable, price], i) => <div className="sb-landing-steam-row" key={i}>
                        <span className={`steam-item-icon steam-item-icon-${i}`}>{symbol}</span>
                        <div><b>{name}</b><small>{status} · {marketable}</small></div>
                        <strong>{price}</strong>
                    </div>)}
                </div>
                <div className="sb-landing-preview-foot"><span>Example inventory items</span><span>Separate Steam workspace</span></div>
            </>}
        </div>
    );
}

function SteamMark() {
    return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor"><path d="M12.1 0C5.7 0 .5 5 .1 11.3l6.4 2.7a3.7 3.7 0 0 1 2.1-.6l2.9-4.2v-.1a5 5 0 1 1 5 5h-.2l-4.2 3a3.8 3.8 0 0 1-7.5.7L0 15.9C1.8 20.6 6.4 24 11.8 24 18.5 24 24 18.6 24 12S18.7 0 12.1 0ZM8.5 18.2l-1.5-.6a2.8 2.8 0 0 0 5.3-.6c0-.1 0-.3-.1-.4l3.1-2.2h.1a4 4 0 1 0-4-4v.1l-2.1 3.1c-.2 0-.4-.1-.6-.1-.5 0-1 .1-1.4.4l1.5.6a2.1 2.1 0 0 1-.3 4.1Z" /></svg>;
}
