<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <meta name="description" content="SkinBuddy helps you explore CS2, Rust and TF2 skins, track your gaming inventory, follow market prices and discover market trends.">
    <meta name="author" content="SkinBuddy">
    <meta name="robots" content="{{ request()->path() === '/' ? 'index, follow' : 'noindex, nofollow' }}">
    <meta name="theme-color" content="#07110d">

    
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="SkinBuddy">
    <meta property="og:title" content="SkinBuddy - Gaming Inventory & Skin Market Insights">
    <meta property="og:description" content="Track your CS2, Rust and TF2 inventory, explore skin prices and follow gaming market trends with SkinBuddy.">
    <meta property="og:url" content="https://skinbuddy.org/">

    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="SkinBuddy - Gaming Inventory & Skin Market Insights">
    <meta name="twitter:description" content="Track your gaming inventory and explore CS2, Rust and TF2 skin markets with SkinBuddy.">

    <title inertia>{{ config('app.name', 'SkinBuddy') }}</title>

    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @inertiaHead
</head>
<body class="font-sans antialiased">
    @inertia
</body>
</html>
