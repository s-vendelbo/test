<?php

return [
    // Comma-separated email allowlist: SKINBUDDY_ADMIN_EMAILS=you@example.com
    'emails' => array_values(array_filter(array_map(
        static fn ($email) => strtolower(trim($email)),
        explode(',', (string) env('SKINBUDDY_ADMIN_EMAILS', ''))
    ))),
];
