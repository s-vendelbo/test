<?php

return [
    'ai' => [
        'enabled' => (bool) env('INVESTMENT_AI_ENABLED', false),
        'api_key' => env('OPENAI_API_KEY'),
        'model' => env('INVESTMENT_AI_MODEL', 'gpt-4.1-mini'),
        'max_items' => (int) env('INVESTMENT_AI_MAX_ITEMS', 20),
    ],
];
