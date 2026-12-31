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
    | Skinport public-sale fee assumptions
    |--------------------------------------------------------------------------
    |
    | Standard public listings: 8%. Eligible high-value public listings:
    | 6% at the USD 1,000 threshold. Private-sale fees are not modelled.
    | Fees are rounded up to the nearest cent in the USD estimate.
    |
    */
    'skinport_standard_fee' => 0.08,
    'skinport_high_value_fee' => 0.06,
    'skinport_high_value_threshold_usd' => 1000.00,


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
    | These three legacy capsules require the $2.49 CS:GO Capsule Key.
    | Other sticker and autograph capsules open without a separate key.
    |
    */
    'capsules_requiring_key' => [
        'Autograph Capsule | Fnatic | Cluj-Napoca 2015',
        'Autograph Capsule | Luminosity Gaming | Cluj-Napoca 2015',
        'Sticker Capsule | Cluj-Napoca 2015',
    ],

    /*
    |--------------------------------------------------------------------------
    | Souvenir packages without a verified collection selection rule
    |--------------------------------------------------------------------------
    */
    'souvenir_odds_excluded' => [
        'DreamHack 2013 Souvenir Package',
        'EMS One 2014 Souvenir Package',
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
