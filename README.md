# AI Cost Calculator

A live AI pricing comparison app for quickly choosing models by cost, context window, modality, and value signals.

Built with **Next.js**, **React**, **TypeScript**, **Tailwind CSS**, shadcn-style components, and **lucide-react** icons.

## What It Does

- Loads text model pricing, context windows, release dates, and modality metadata from Models.dev.
- Estimates monthly spend from input/output token volumes.
- Splits the UI into focused views: Overview, Text Models, Compare, Image Pricing, Signals, and Sources.
- Shows source URLs and last-updated metadata for every pricing row.
- Filters the live feed to recent direct-provider rows and uses the local curated snapshot only as an offline fallback.

## App Sections

- **Overview**: decision summary, spend estimate, best value, and recommended shortlist.
- **Text Models**: searchable, filterable, sortable pricing table.
- **Compare**: side-by-side selected model cards.
- **Image Pricing**: image generation model cost tiers.
- **Signals**: normalized score summaries computed from live price, context, modality, and model description metadata.
- **Sources**: live pricing source ledger.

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

## Data Sources

Live text and image model data comes from Models.dev on each server render. The app filters out deprecated, zero-priced, non-direct, and stale rows before display. Confirm provider pages before production purchasing decisions.

- [Models.dev](https://models.dev/)
- [Models.dev GitHub](https://github.com/anomalyco/models.dev)
- [OpenAI Pricing](https://openai.com/api/pricing/)
- [Anthropic Claude Pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- [Google Gemini Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [Mistral Pricing](https://mistral.ai/pricing/)
- [BenchLM](https://benchlm.ai/)
- [LLM Leaderboard](https://www.llmleaderboard.in/)
- [Google Stitch](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/)
