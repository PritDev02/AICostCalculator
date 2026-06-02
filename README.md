# AI Cost Calculator

A local-first AI pricing and benchmark comparison app for quickly choosing models by cost, capability, and value.

Built with **Next.js**, **React**, **TypeScript**, **Tailwind CSS**, shadcn-style components, and **lucide-react** icons.

## What It Does

- Compares curated text model pricing, context windows, and benchmark signals.
- Estimates monthly spend from input/output token volumes.
- Splits the UI into focused views: Overview, Text Models, Compare, Image Pricing, Benchmarks, and Sources.
- Shows source URLs and last-updated metadata for every pricing snapshot.
- Uses snapshot data only; no live pricing fetches or scraping in V1.

## App Sections

- **Overview**: decision summary, spend estimate, best value, and recommended shortlist.
- **Text Models**: searchable, filterable, sortable pricing table.
- **Compare**: side-by-side selected model cards.
- **Image Pricing**: image generation model cost tiers.
- **Benchmarks**: normalized score summaries by category.
- **Sources**: pricing and benchmark source ledger.

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Quality Checks

```bash
npm run lint
npm run typecheck
npm run build
```

## Snapshot Sources

Data is curated and date-stamped in the UI. Confirm provider pages before making production purchasing decisions.

- [OpenAI Pricing](https://openai.com/api/pricing/)
- [Anthropic Claude Pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- [Google Gemini Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [Mistral Pricing](https://mistral.ai/pricing/)
- [BenchLM](https://benchlm.ai/)
- [LLM Leaderboard](https://www.llmleaderboard.in/)
- [Google Stitch](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/)
