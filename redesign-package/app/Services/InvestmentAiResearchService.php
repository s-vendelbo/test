<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class InvestmentAiResearchService
{
    public function enrich(array $candidates, array $externalContext = []): array
    {
        $key = config('investment.ai.api_key');
        if (!config('investment.ai.enabled') || !$key || !$candidates) {
            foreach ($candidates as &$candidate) {
                $candidate['ai_research'] = ['status' => 'not_configured'];
            }
            unset($candidate);
            return $candidates;
        }

        $limit = max(1, min(30, (int) config('investment.ai.max_items', 20)));
        $input = array_slice(array_map(fn ($candidate) => [
            'market_item_id' => $candidate['market_item_id'],
            'name' => $candidate['item_name'],
            'features' => $candidate['features'],
            'model_scenarios' => $candidate['horizons'],
            'risk_score' => $candidate['risk_score'],
            'data_quality_score' => $candidate['confidence_score'],
        ], $candidates), 0, $limit);

        try {
            $response = Http::withToken($key)
                ->acceptJson()
                ->timeout(45)
                ->connectTimeout(10)
                ->post('https://api.openai.com/v1/chat/completions', [
                    'model' => config('investment.ai.model', 'gpt-4.1-mini'),
                    'temperature' => 0.2,
                    'max_completion_tokens' => 1800,
                    'response_format' => ['type' => 'json_object'],
                    'messages' => [
                        [
                            'role' => 'system',
                            'content' => 'You are a cautious market research analyst. Analyse only the supplied structured facts and external context. External context is broad CS2 background from official Steam News; do not claim it affects a particular item unless the connection is directly supported by the item name and event details. Do not invent news, sales volume, market events, probabilities, target prices or returns. The quantitative forecast values are fixed and must not be changed. Clearly distinguish direct evidence from broad context and mention when no item-specific catalyst is established. Return JSON with a notes array; each entry must include market_item_id, summary (max 45 words), key_risk (max 25 words), and evidence_quality (low, medium, or high). If evidence is insufficient, say so.',
                        ],
                        [
                            'role' => 'user',
                            'content' => json_encode(['items' => $input, 'external_context' => array_slice($externalContext, 0, 12)], JSON_UNESCAPED_SLASHES),
                        ],
                    ],
                ]);

            if (!$response->successful()) {
                Log::warning('Investment AI research request failed.', ['status' => $response->status()]);
                return $this->markUnavailable($candidates, 'request_failed');
            }

            $content = $response->json('choices.0.message.content');
            $decoded = is_string($content) ? json_decode($content, true) : null;
            $notes = collect($decoded['notes'] ?? [])->keyBy(fn ($note) => (int) ($note['market_item_id'] ?? 0));

            foreach ($candidates as &$candidate) {
                $note = $notes->get((int) $candidate['market_item_id']);
                $candidate['ai_research'] = $note ? [
                    'status' => 'available',
                    'summary' => mb_substr((string) ($note['summary'] ?? ''), 0, 320),
                    'key_risk' => mb_substr((string) ($note['key_risk'] ?? ''), 0, 200),
                    'evidence_quality' => in_array($note['evidence_quality'] ?? '', ['low', 'medium', 'high'], true)
                        ? $note['evidence_quality']
                        : 'low',
                    'model' => config('investment.ai.model'),
                ] : ['status' => 'not_returned'];
            }
            unset($candidate);

            return $candidates;
        } catch (\Throwable $exception) {
            Log::warning('Investment AI research unavailable.', ['message' => $exception->getMessage()]);
            return $this->markUnavailable($candidates, 'request_error');
        }
    }

    private function markUnavailable(array $candidates, string $reason): array
    {
        foreach ($candidates as &$candidate) {
            $candidate['ai_research'] = ['status' => $reason];
        }
        unset($candidate);
        return $candidates;
    }
}
