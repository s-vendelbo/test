<?php

namespace App\Services;

use App\Models\ExternalIntelligenceEvent;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class SteamNewsIntelligenceService
{
    private const APP_ID = 730;

    private const SIGNAL_TERMS = [
        'update' => ['update', 'patch', 'release notes', 'patch notes', 'gameplay changes'],
        'content_release' => ['operation', 'case', 'weapon case', 'sticker capsule', 'sticker', 'armory', 'collection', 'souvenir package'],
        'esports' => ['major', 'championship', 'tournament', 'esports', 'viewer pass', 'team sticker', 'autograph capsule'],
        'economy' => ['trade', 'market', 'inventory', 'drop pool', 'weekly drop', 'trade-up'],
    ];

    public function sync(): array
    {
        $response = Http::acceptJson()
            ->connectTimeout(8)
            ->timeout(20)
            ->retry(2, 1000)
            ->get('https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/', [
                'appid' => self::APP_ID,
                'count' => 100,
                'maxlength' => 5000,
            ]);

        if (!$response->successful()) {
            throw new RuntimeException('Steam News API returned HTTP ' . $response->status());
        }

        $newsItems = data_get($response->json(), 'appnews.newsitems', []);
        if (!is_array($newsItems)) {
            throw new RuntimeException('Steam News API returned an unexpected response.');
        }

        $created = 0;
        $updated = 0;
        $ignored = 0;

        foreach ($newsItems as $news) {
            $externalId = (string) ($news['gid'] ?? '');
            $title = trim((string) ($news['title'] ?? ''));
            if ($externalId === '' || $title === '') {
                $ignored++;
                continue;
            }

            $rawContent = (string) ($news['contents'] ?? $news['feedlabel'] ?? '');
            $withoutSteamMarkup = preg_replace('/\\[(?:\\/?)(?:b|i|u|h[1-6]|p|list|olist|quote|code|url|img|preview|table|tr|td)(?:=[^\\]]*)?\\]/iu', ' ', $rawContent) ?? $rawContent;
            $plainContent = html_entity_decode(strip_tags($withoutSteamMarkup), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            $plainContent = trim(preg_replace('/\s+/u', ' ', $plainContent) ?? '');
            $searchText = Str::lower($title . ' ' . $plainContent);

            $matchedTerms = [];
            $categoryScores = [];
            foreach (self::SIGNAL_TERMS as $category => $terms) {
                foreach ($terms as $term) {
                    if (preg_match('/(?<![\\pL\\pN])' . preg_quote($term, '/') . '(?![\\pL\\pN])/iu', $searchText) === 1) {
                        $matchedTerms[] = $term;
                        $categoryScores[$category] = ($categoryScores[$category] ?? 0) + 1;
                    }
                }
            }

            if (!$matchedTerms) {
                $ignored++;
                continue;
            }

            arsort($categoryScores);
            $category = (string) array_key_first($categoryScores);
            $score = min(95, 35 + (count(array_unique($matchedTerms)) * 9) + (count($categoryScores) > 1 ? 10 : 0));
            $publishedAt = isset($news['date']) && is_numeric($news['date'])
                ? now()->setTimestamp((int) $news['date'])
                : null;
            $summary = Str::limit($plainContent, 1800, '…');
            $hash = hash('sha256', $title . '|' . $plainContent);
            $existing = ExternalIntelligenceEvent::query()
                ->where('source', 'steam_news')
                ->where('external_id', $externalId)
                ->first();

            ExternalIntelligenceEvent::updateOrCreate(
                ['source' => 'steam_news', 'external_id' => $externalId],
                [
                    'game' => 'cs2',
                    'category' => $category,
                    'title' => Str::limit($title, 495, ''),
                    'url' => $news['url'] ?? null,
                    'summary' => $summary,
                    'matched_terms' => array_values(array_unique($matchedTerms)),
                    'relevance_score' => $score,
                    'published_at' => $publishedAt,
                    'captured_at' => now(),
                    'content_hash' => $hash,
                    'metadata' => [
                        'feed_name' => $news['feedname'] ?? null,
                        'feed_label' => $news['feedlabel'] ?? null,
                        'author' => $news['author'] ?? null,
                    ],
                ]
            );

            $existing ? $updated++ : $created++;
        }

        return [
            'fetched' => count($newsItems),
            'created' => $created,
            'updated' => $updated,
            'ignored' => $ignored,
        ];
    }
}
