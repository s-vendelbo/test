<?php

return [
    'skinport' => [
        // Standard public-seller fee assumption; override if your account tier differs.
        'sell_fee_percent' => (float) env('SKINPORT_SELL_FEE_PERCENT', 8.0),
    ],
];
