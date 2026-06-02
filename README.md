# AI Cost Calculator

Local-first AI pricing and benchmark comparison dashboard built with Next.js, React, TypeScript, Tailwind CSS, shadcn-style components, and lucide icons.

## Snapshot Scope

This V1 uses curated local data, not live scraping or provider APIs. Pricing and benchmark rows are date-stamped in the UI and should be re-checked before production buying decisions.

Primary references:

- Google Stitch design direction: https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/
- OpenAI API pricing: https://openai.com/api/pricing/
- Anthropic Claude API pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Google Gemini API pricing: https://ai.google.dev/gemini-api/docs/pricing
- Mistral pricing: https://mistral.ai/pricing/
- BenchLM: https://benchlm.ai/
- LLM Leaderboard: https://www.llmleaderboard.in/

## Local Development

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Checks

```bash
npm run lint
npm run typecheck
npm run build
```
