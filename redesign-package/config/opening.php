<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Fixed opening costs (USD)
    |--------------------------------------------------------------------------
    |
    | These are platform assumptions, not user-editable settings. Container
    | purchase prices come from the connected market catalogue.
    |
    */
    'case_key_usd' => 2.49,
    'armory_star_usd' => 0.40,

    /*
    |--------------------------------------------------------------------------
    | Verified Armory reward offers
    |--------------------------------------------------------------------------
    |
    | Only collections whose Armory Star cost has been checked are imported.
    | Four-star skin collections, one-star sticker collections and three-star
    | charm collections use the current Armory offer costs.
    |
    */
    'armory_offers' => [
        'The Arabesque Collection' => 4,
        'The Overpass 2024 Collection' => 4,
        'The Graphic Design Collection' => 4,
        'The Sport & Field Collection' => 4,
        'The Spy Tech Collection' => 4,
        'Auto Racing Sticker Collection' => 1,
        '2025 Community Sticker Collection' => 1,
        'Fruits And Veggies Sticker Collection' => 1,
        'Sugarface 2 Sticker Collection' => 1,
        'Dr Boom Charm Collection' => 3,
        'Missing Link Charm Collection' => 3,
        'Missing Link Community Charm Collection' => 3,
        'Small Arms Charm Collection' => 3,
    ],

    /*
    |--------------------------------------------------------------------------
    | Sticker capsule key rules
    |--------------------------------------------------------------------------
    |
    | The public catalogue does not identify which legacy capsules require a
    | key. Add exact market_hash_name => true/false entries only after checking
    | the in-game opening flow. Until a capsule is listed here its total
    | opening cost is intentionally withheld.
    |
    */
    'capsules_requiring_key' => [
        'Sticker Capsule',
        'Sticker Capsule 2',
        'Community Sticker Capsule 1',
    ],

    'source' => [
        'name' => 'ByMykel CS2 API',
        'url' => 'https://github.com/ByMykel/CSGO-API',
        'licence' => 'MIT',
    ],

    'probability_source' => [
        'name' => 'Perfect World official probability disclosure',
        'url' => 'https://www.csgo.com.cn/news/gamebroad/20170911/206155.shtml',
    ],
];
