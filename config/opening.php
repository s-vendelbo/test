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
