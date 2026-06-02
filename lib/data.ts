import type { ImageModelPricing, TextModelPricing } from "@/lib/types";

export const snapshot = {
  date: "2026-06-02",
  label: "Curated snapshot checked June 2, 2026",
  notes:
    "Pricing is a local V1 snapshot, not live API billing data. Confirm provider pages before production purchasing decisions."
};

const sourceUrls = {
  openai: "https://openai.com/api/pricing/",
  anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  gemini: "https://ai.google.dev/gemini-api/docs/pricing",
  mistral: "https://mistral.ai/pricing/",
  benchlm: "https://benchlm.ai/",
  llmLeaderboard: "https://www.llmleaderboard.in/",
  stitch:
    "https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/"
};

export const designReferences = {
  stitch: sourceUrls.stitch
};

export const textModels: TextModelPricing[] = [
  {
    id: "gpt-5-5",
    provider: "OpenAI",
    model: "GPT-5.5",
    status: "Current",
    modalities: ["Text", "Reasoning", "Coding"],
    inputCostUsdPer1M: 5,
    outputCostUsdPer1M: 30,
    contextTokens: 270_000,
    contextLabel: "270K standard pricing band",
    notes:
      "OpenAI pricing page lists standard rates for flagship models; long-context and processing modes may change effective cost.",
    sourceLabel: "OpenAI API Pricing",
    sourceUrl: sourceUrls.openai,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 89,
      reasoning: 93.6,
      coding: 78.6,
      math: 86,
      speed: 58,
      value: 65,
      source: "LLM Leaderboard + BenchLM directional snapshot",
      sourceUrl: sourceUrls.llmLeaderboard
    }
  },
  {
    id: "gpt-5-4",
    provider: "OpenAI",
    model: "GPT-5.4",
    status: "Current",
    modalities: ["Text", "Reasoning", "Coding"],
    inputCostUsdPer1M: 2.5,
    outputCostUsdPer1M: 15,
    contextTokens: 270_000,
    contextLabel: "270K standard pricing band",
    notes:
      "A lower-cost flagship tier in the OpenAI pricing table, with cached input priced separately.",
    sourceLabel: "OpenAI API Pricing",
    sourceUrl: sourceUrls.openai,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 88,
      reasoning: 92.8,
      coding: 77.4,
      math: 84,
      speed: 61,
      value: 74,
      source: "LLM Leaderboard + BenchLM directional snapshot",
      sourceUrl: sourceUrls.llmLeaderboard
    }
  },
  {
    id: "gpt-5-4-mini",
    provider: "OpenAI",
    model: "GPT-5.4 mini",
    status: "Current",
    modalities: ["Text", "Coding", "Fast"],
    inputCostUsdPer1M: 0.75,
    outputCostUsdPer1M: 4.5,
    contextTokens: 270_000,
    contextLabel: "270K standard pricing band",
    notes:
      "Mini model listed for coding, computer use, and subagent workflows in OpenAI pricing.",
    sourceLabel: "OpenAI API Pricing",
    sourceUrl: sourceUrls.openai,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 78.1,
      reasoning: 78.1,
      coding: 58.4,
      math: 76,
      speed: 78,
      value: 82,
      source: "LLM Leaderboard directional snapshot",
      sourceUrl: sourceUrls.llmLeaderboard
    }
  },
  {
    id: "claude-opus-4-8",
    provider: "Anthropic",
    model: "Claude Opus 4.8",
    status: "Current",
    modalities: ["Text", "Reasoning", "Coding"],
    inputCostUsdPer1M: 5,
    outputCostUsdPer1M: 25,
    contextTokens: 1_000_000,
    contextLabel: "1M",
    notes:
      "Anthropic docs list Opus 4.8 base input/output plus cache write and cache hit pricing.",
    sourceLabel: "Claude API Pricing",
    sourceUrl: sourceUrls.anthropic,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 93,
      reasoning: 94.1,
      coding: 82,
      math: 88,
      speed: 48,
      value: 68,
      source: "BenchLM and LLM Leaderboard directional snapshot",
      sourceUrl: sourceUrls.benchlm
    }
  },
  {
    id: "claude-sonnet-4-6",
    provider: "Anthropic",
    model: "Claude Sonnet 4.6",
    status: "Current",
    modalities: ["Text", "Reasoning", "Coding"],
    inputCostUsdPer1M: 3,
    outputCostUsdPer1M: 15,
    contextTokens: 1_000_000,
    contextLabel: "1M",
    notes:
      "Balanced Claude tier with lower cost than Opus and support for prompt caching.",
    sourceLabel: "Claude API Pricing",
    sourceUrl: sourceUrls.anthropic,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 86,
      reasoning: 88.5,
      coding: 74.2,
      math: 82,
      speed: 55,
      value: 72,
      source: "LLM Leaderboard directional snapshot",
      sourceUrl: sourceUrls.llmLeaderboard
    }
  },
  {
    id: "claude-haiku-4-5",
    provider: "Anthropic",
    model: "Claude Haiku 4.5",
    status: "Current",
    modalities: ["Text", "Fast"],
    inputCostUsdPer1M: 1,
    outputCostUsdPer1M: 5,
    contextTokens: 200_000,
    contextLabel: "200K",
    notes:
      "Lowest-cost current Claude model in the first-party pricing table.",
    sourceLabel: "Claude API Pricing",
    sourceUrl: sourceUrls.anthropic,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 72.1,
      reasoning: 72.1,
      coding: 58.3,
      math: 70,
      speed: 88,
      value: 80,
      source: "LLM Leaderboard directional snapshot",
      sourceUrl: sourceUrls.llmLeaderboard
    }
  },
  {
    id: "gemini-3-5-flash",
    provider: "Google",
    model: "Gemini 3.5 Flash",
    status: "Current",
    modalities: ["Text", "Multimodal", "Reasoning", "Fast"],
    inputCostUsdPer1M: 0.25,
    outputCostUsdPer1M: 1.5,
    contextTokens: 1_000_000,
    contextLabel: "1M",
    notes:
      "Google positions this as an intelligent speed model with search and grounding support; audio and priority modes are priced separately.",
    sourceLabel: "Gemini Developer API Pricing",
    sourceUrl: sourceUrls.gemini,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 86,
      reasoning: 90,
      coding: 70,
      math: 83,
      speed: 84,
      value: 90,
      source: "BenchLM provider summary + LLM Leaderboard directional snapshot",
      sourceUrl: sourceUrls.benchlm
    }
  },
  {
    id: "gemini-2-5-pro",
    provider: "Google",
    model: "Gemini 2.5 Pro",
    status: "Current",
    modalities: ["Text", "Multimodal", "Reasoning", "Coding"],
    inputCostUsdPer1M: 1.25,
    outputCostUsdPer1M: 10,
    contextTokens: 1_000_000,
    contextLabel: "1M; higher rate over 200K prompts",
    notes:
      "Listed standard rate applies to prompts up to 200K tokens; Google lists higher rates beyond that threshold.",
    sourceLabel: "Gemini Developer API Pricing",
    sourceUrl: sourceUrls.gemini,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 87.4,
      reasoning: 88,
      coding: 72,
      math: 84,
      speed: 72,
      value: 81,
      source: "BenchLM embed sample + provider pricing snapshot",
      sourceUrl: sourceUrls.benchlm
    }
  },
  {
    id: "gemini-2-5-flash",
    provider: "Google",
    model: "Gemini 2.5 Flash",
    status: "Current",
    modalities: ["Text", "Multimodal", "Reasoning", "Fast"],
    inputCostUsdPer1M: 0.15,
    outputCostUsdPer1M: 1.25,
    contextTokens: 1_000_000,
    contextLabel: "1M",
    notes:
      "Hybrid reasoning model with thinking budgets; Google lists separate audio and batch pricing.",
    sourceLabel: "Gemini Developer API Pricing",
    sourceUrl: sourceUrls.gemini,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 80.3,
      reasoning: 80.3,
      coding: 61.4,
      math: 78,
      speed: 94,
      value: 93,
      source: "LLM Leaderboard directional snapshot",
      sourceUrl: sourceUrls.llmLeaderboard
    }
  },
  {
    id: "gemini-2-5-flash-lite",
    provider: "Google",
    model: "Gemini 2.5 Flash-Lite",
    status: "Current",
    modalities: ["Text", "Multimodal", "Fast"],
    inputCostUsdPer1M: 0.1,
    outputCostUsdPer1M: 0.4,
    contextTokens: 1_000_000,
    contextLabel: "1M",
    notes:
      "Google's smallest cost-efficient Gemini 2.5 model for high-volume usage.",
    sourceLabel: "Gemini Developer API Pricing",
    sourceUrl: sourceUrls.gemini,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 74,
      reasoning: 70,
      coding: 54,
      math: 68,
      speed: 96,
      value: 96,
      source: "Provider pricing + BenchLM directional category weighting",
      sourceUrl: sourceUrls.benchlm
    }
  },
  {
    id: "mistral-medium-3-5",
    provider: "Mistral",
    model: "Mistral Medium 3.5",
    status: "Current",
    modalities: ["Text", "Multimodal", "Reasoning", "Coding"],
    inputCostUsdPer1M: 1.5,
    outputCostUsdPer1M: 7.5,
    contextTokens: 256_000,
    contextLabel: "256K",
    notes:
      "Mistral pricing page describes Medium 3.5 as a flagship model for reasoning and coding.",
    sourceLabel: "Mistral Pricing",
    sourceUrl: sourceUrls.mistral,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 74.8,
      reasoning: 74.8,
      coding: 77.6,
      math: 72,
      speed: 64,
      value: 76,
      source: "LLM Leaderboard directional snapshot",
      sourceUrl: sourceUrls.llmLeaderboard
    }
  },
  {
    id: "mistral-large-3",
    provider: "Mistral",
    model: "Mistral Large 3",
    status: "Current",
    modalities: ["Text", "Multimodal"],
    inputCostUsdPer1M: 0.5,
    outputCostUsdPer1M: 1.5,
    contextTokens: 256_000,
    contextLabel: "256K",
    notes:
      "Open-weight general-purpose Mistral model with low listed API token pricing.",
    sourceLabel: "Mistral Pricing",
    sourceUrl: sourceUrls.mistral,
    lastUpdated: snapshot.date,
    benchmark: {
      overall: 74.3,
      reasoning: 74.3,
      coding: 58.1,
      math: 72,
      speed: 70,
      value: 88,
      source: "LLM Leaderboard directional snapshot",
      sourceUrl: sourceUrls.llmLeaderboard
    }
  }
];

export const imageModels: ImageModelPricing[] = [
  {
    id: "gpt-image-2",
    provider: "OpenAI",
    model: "GPT-Image-2",
    costUnit: "Image tokens",
    options: [
      {
        label: "Image input",
        cost: "$8 / 1M tokens",
        detail: "OpenAI image-token input rate"
      },
      {
        label: "Cached image input",
        cost: "$2 / 1M tokens",
        detail: "Discounted cached input rate"
      },
      {
        label: "Image output",
        cost: "$30 / 1M tokens",
        detail: "Output image-token rate"
      }
    ],
    notes:
      "OpenAI calculates image generation from tokenized image inputs and outputs rather than a single flat per-image rate.",
    sourceLabel: "OpenAI API Pricing",
    sourceUrl: sourceUrls.openai,
    lastUpdated: snapshot.date
  },
  {
    id: "gemini-2-5-flash-image",
    provider: "Google",
    model: "Gemini 2.5 Flash Image",
    costUnit: "Per image + text/image input",
    options: [
      {
        label: "Standard input",
        cost: "$0.30 / 1M tokens",
        detail: "Text and image inputs"
      },
      {
        label: "Standard image output",
        cost: "$0.039 / image",
        detail: "Up to 1024x1024 output"
      },
      {
        label: "Batch/Flex output",
        cost: "$0.0195 / image",
        detail: "Lower-cost async/flex modes"
      }
    ],
    notes:
      "Google notes output image pricing is derived from $30 per 1M output tokens.",
    sourceLabel: "Gemini Developer API Pricing",
    sourceUrl: sourceUrls.gemini,
    lastUpdated: snapshot.date
  },
  {
    id: "imagen-4",
    provider: "Google",
    model: "Imagen 4",
    costUnit: "Per image",
    options: [
      {
        label: "Fast",
        cost: "$0.02 / image",
        detail: "Lowest-cost Imagen 4 generation tier"
      },
      {
        label: "Standard",
        cost: "$0.04 / image",
        detail: "Default quality tier"
      },
      {
        label: "Ultra",
        cost: "$0.06 / image",
        detail: "Highest quality tier listed"
      }
    ],
    notes:
      "Gemini API pricing lists Imagen 4 fast, standard, and ultra rates separately.",
    sourceLabel: "Gemini Developer API Pricing",
    sourceUrl: sourceUrls.gemini,
    lastUpdated: snapshot.date
  }
];
