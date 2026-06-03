import {
  imageModels as fallbackImageModels,
  snapshot as fallbackSnapshot,
  textModels as fallbackTextModels
} from "@/lib/data";
import type {
  BenchmarkScores,
  ImageModelPricing,
  ImagePricingOption,
  ModelModality,
  PricingDataset,
  TextModelPricing
} from "@/lib/types";

const MODELS_DEV_API_URL = "https://models.dev/api.json";
const MODELS_DEV_SOURCE_URL = "https://models.dev/";
const MODELS_DEV_REPO_URL = "https://github.com/anomalyco/models.dev";
const RECENT_MONTHS = 18;
const DISPLAY_TIME_ZONE = "Europe/Paris";

const directProviderIds = new Set([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "xai",
  "deepseek",
  "cohere",
  "perplexity",
  "alibaba",
  "moonshotai"
]);

type ModelsDevPayload = Record<string, ModelsDevProvider>;

type ModelsDevProvider = {
  id: string;
  name: string;
  doc?: string;
  models?: Record<string, ModelsDevModel>;
};

type ModelsDevModel = {
  id: string;
  name: string;
  family?: string;
  status?: string;
  attachment?: boolean;
  reasoning?: boolean;
  tool_call?: boolean;
  structured_output?: boolean;
  open_weights?: boolean;
  knowledge?: string;
  release_date?: string;
  last_updated?: string;
  cost?: ModelsDevCost;
  limit?: {
    context?: number;
    input?: number;
    output?: number;
  };
  modalities?: {
    input?: string[];
    output?: string[];
  };
};

type ModelsDevCost = {
  input?: number;
  output?: number;
  cache_read?: number;
  cache_write?: number;
  input_audio?: number;
  input_image?: number;
  output_image?: number;
  image?: number;
  request?: number;
};

type ModelsDevModelWithProvider = {
  provider: ModelsDevProvider;
  model: ModelsDevModel;
};

type TextModelDraft = Omit<TextModelPricing, "benchmark"> & {
  blendedCost: number;
  capabilityScore: number;
  codingHint: number;
  contextScore: number;
  recencyScore: number;
  reasoningHint: number;
  speedHint: number;
};

export async function getPricingDataset(): Promise<PricingDataset> {
  try {
    const payload = await fetchModelsDev();
    const allModels = flattenModels(payload);
    const textModels = mapTextModels(allModels);
    const imageModels = mapImageModels(allModels);

    if (textModels.length === 0) {
      throw new Error("Models.dev returned no current priced text models.");
    }

    const now = new Date();

    return {
      snapshot: {
        date: toDateStamp(now),
        fetchedAt: now.toISOString(),
        label: "Live Models.dev registry",
        mode: "live",
        notes:
          "Pricing is loaded fresh from the Models.dev registry and filtered to recent direct-provider rows. Confirm provider docs before production purchasing decisions.",
        sourceLabel: "Models.dev registry",
        sourceUrl: MODELS_DEV_SOURCE_URL
      },
      textModels,
      imageModels
    };
  } catch (error) {
    console.warn("Falling back to local pricing snapshot:", error);
    return getFallbackDataset();
  }
}

async function fetchModelsDev() {
  const response = await fetch(MODELS_DEV_API_URL, {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`Models.dev request failed with ${response.status}.`);
  }

  const payload = (await response.json()) as unknown;

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Models.dev response was not a provider map.");
  }

  return payload as ModelsDevPayload;
}

function flattenModels(payload: ModelsDevPayload) {
  return Object.values(payload).flatMap((provider) => {
    if (!directProviderIds.has(provider.id) || !provider.models) {
      return [];
    }

    return Object.values(provider.models).map((model) => ({ provider, model }));
  });
}

function mapTextModels(models: ModelsDevModelWithProvider[]) {
  const drafts = dedupeByCurrentAlias(
    models
      .filter(({ model }) => hasTextOutput(model))
      .filter(({ model }) => isRecentModel(model))
      .filter(({ model }) => !isDeprecated(model))
      .map(toTextModelDraft)
      .filter((model): model is TextModelDraft => model !== null)
  );

  return drafts
    .map((draft) => ({
      id: draft.id,
      provider: draft.provider,
      model: draft.model,
      status: draft.status,
      modalities: draft.modalities,
      inputCostUsdPer1M: draft.inputCostUsdPer1M,
      outputCostUsdPer1M: draft.outputCostUsdPer1M,
      contextTokens: draft.contextTokens,
      contextLabel: draft.contextLabel,
      notes: draft.notes,
      sourceLabel: draft.sourceLabel,
      sourceUrl: draft.sourceUrl,
      lastUpdated: draft.lastUpdated,
      benchmark: buildLiveSignals(draft, drafts)
    }))
    .sort((a, b) => b.benchmark.overall - a.benchmark.overall);
}

function toTextModelDraft({
  model,
  provider
}: ModelsDevModelWithProvider): TextModelDraft | null {
  const inputCost = parseCost(model.cost?.input);
  const outputCost = parseCost(model.cost?.output);

  if (inputCost === null || outputCost === null || inputCost <= 0 || outputCost <= 0) {
    return null;
  }

  const contextTokens = model.limit?.context ?? model.limit?.input ?? 0;
  const lastUpdated = model.last_updated ?? model.release_date ?? toDateStamp(new Date());
  const releaseDate = model.release_date ?? lastUpdated;
  const capabilityScore = getCapabilityScore(provider, model);
  const reasoningHint = getReasoningScore(model, capabilityScore);
  const codingHint = getCodingScore(model, capabilityScore);
  const speedHint = getSpeedScore(model, outputCost);

  return {
    id: `${provider.id}/${model.id}`,
    provider: provider.name,
    model: model.name,
    status: getStatus(model),
    modalities: buildModalities(model, codingHint, reasoningHint, speedHint),
    inputCostUsdPer1M: inputCost,
    outputCostUsdPer1M: outputCost,
    contextTokens,
    contextLabel: getContextLabel(model, contextTokens),
    notes: getTextModelNotes(model, releaseDate, lastUpdated),
    sourceLabel: `${provider.name} model data`,
    sourceUrl: provider.doc ?? MODELS_DEV_SOURCE_URL,
    lastUpdated,
    blendedCost: (inputCost + outputCost) / 2,
    capabilityScore,
    codingHint,
    contextScore: contextTokens,
    recencyScore: getRecencyScore(model),
    reasoningHint,
    speedHint
  };
}

function mapImageModels(models: ModelsDevModelWithProvider[]) {
  return models
    .filter(({ model }) => hasImageOutput(model))
    .filter(({ model }) => isRecentModel(model))
    .filter(({ model }) => !isDeprecated(model))
    .map(toImageModel)
    .filter((model): model is ImageModelPricing => model !== null)
    .sort((a, b) =>
      `${a.provider} ${a.model}`.localeCompare(`${b.provider} ${b.model}`)
    );
}

function toImageModel({
  model,
  provider
}: ModelsDevModelWithProvider): ImageModelPricing | null {
  const options = buildImagePricingOptions(model.cost ?? {});

  if (options.length === 0) {
    return null;
  }

  const lastUpdated = model.last_updated ?? model.release_date ?? toDateStamp(new Date());
  const releaseDate = model.release_date ?? lastUpdated;

  return {
    id: `${provider.id}/${model.id}`,
    provider: provider.name,
    model: model.name,
    costUnit: "Models.dev cost fields",
    options,
    notes: getImageModelNotes(model, releaseDate, lastUpdated),
    sourceLabel: `${provider.name} model data`,
    sourceUrl: provider.doc ?? MODELS_DEV_SOURCE_URL,
    lastUpdated
  };
}

function buildImagePricingOptions(cost: ModelsDevCost) {
  const fields: Array<{
    key: keyof ModelsDevCost;
    label: string;
    detail: string;
    unit: "tokens" | "image" | "request";
  }> = [
    {
      key: "input",
      label: "Input",
      detail: "Text or multimodal input token pricing",
      unit: "tokens"
    },
    {
      key: "output",
      label: "Output",
      detail: "Text or image output token pricing",
      unit: "tokens"
    },
    {
      key: "input_image",
      label: "Image input",
      detail: "Image input field returned by Models.dev",
      unit: "image"
    },
    {
      key: "output_image",
      label: "Image output",
      detail: "Image output field returned by Models.dev",
      unit: "image"
    },
    {
      key: "image",
      label: "Image",
      detail: "Image price field returned by Models.dev",
      unit: "image"
    },
    {
      key: "request",
      label: "Request",
      detail: "Per-request price when listed",
      unit: "request"
    }
  ];

  return fields.reduce<ImagePricingOption[]>((options, field) => {
    const value = parseCost(cost[field.key]);

    if (value === null || value <= 0) {
      return options;
    }

    const costLabel =
      field.unit === "tokens"
        ? `${formatUsd(value)} / 1M tokens`
        : `${formatUsd(value)} / ${field.unit}`;

    return [
      ...options,
      {
        label: field.label,
        cost: costLabel,
        detail: field.detail
      }
    ];
  }, []);
}

function buildLiveSignals(
  model: TextModelDraft,
  models: TextModelDraft[]
): BenchmarkScores {
  const positiveCosts = models
    .map((item) => item.blendedCost)
    .filter((value) => value > 0);
  const contextScores = models.map((item) => item.contextScore).filter(Boolean);

  const affordability = 100 - normalizeLog(model.blendedCost, positiveCosts) * 74;
  const value = model.capabilityScore * 0.62 + affordability * 0.38;
  const context = 35 + normalizeLog(model.contextScore || 1, contextScores) * 65;
  const reasoning = model.reasoningHint;
  const coding = model.codingHint;
  const speed = model.speedHint;
  const overall =
    model.capabilityScore * 0.64 +
    reasoning * 0.16 +
    coding * 0.08 +
    context * 0.08 +
    model.recencyScore * 0.04;

  return {
    overall: clampScore(overall),
    reasoning: clampScore(reasoning),
    coding: clampScore(coding),
    math: clampScore(context),
    speed: clampScore(speed),
    value: clampScore(value),
    source: "Capability estimate computed from Models.dev family, tier, limits, release date, and capability metadata",
    sourceUrl: MODELS_DEV_REPO_URL
  };
}

function getCapabilityScore(provider: ModelsDevProvider, model: ModelsDevModel) {
  const haystack = `${provider.id} ${model.id} ${model.name} ${model.family ?? ""}`.toLowerCase();
  const multimodal = (model.modalities?.input ?? []).some(
    (modality) => modality !== "text"
  );
  let score = 64;

  if (provider.id === "openai") {
    score = matchTier(haystack, [
      [/gpt-5.*pro/, 98],
      [/gpt-5(?!.*(?:mini|nano|chat))/, 94],
      [/\bo[0-9]|reasoning/, 91],
      [/nano/, 72],
      [/gpt-5-mini|mini/, 82],
      [/gpt-4\.1|gpt-4o/, 86]
    ]);
  } else if (provider.id === "anthropic") {
    score = matchTier(haystack, [
      [/opus/, 96],
      [/sonnet/, 92],
      [/haiku/, 78]
    ]);
  } else if (provider.id === "google") {
    score = matchTier(haystack, [
      [/gemini[- ]?3.*(?:flash[- ]?lite|lite)/, 78],
      [/gemini[- ]?3.*flash/, 86],
      [/gemini[- ]?3.*pro|gemini[- ]?3.*ultra/, 95],
      [/gemini[- ]?3/, 90],
      [/2\.5.*(?:flash[- ]?lite|lite)/, 76],
      [/2\.5.*flash/, 84],
      [/2\.5.*pro|gemini 2\.5 pro/, 91],
      [/gemini.*pro/, 88],
      [/flash-lite|lite/, 76],
      [/flash|nano banana/, 82],
      [/gemma.*31b|gemma.*27b/, 72],
      [/gemma/, 64]
    ]);
  } else if (provider.id === "xai") {
    score = matchTier(haystack, [
      [/grok-4\.3|grok 4\.3/, 93],
      [/grok-4|grok 4/, 91],
      [/grok-build/, 82],
      [/grok.*mini|fast/, 78]
    ]);
  } else if (provider.id === "deepseek") {
    score = matchTier(haystack, [
      [/v4-pro|v4 pro/, 90],
      [/reasoner/, 86],
      [/v4-flash|v4 flash/, 82],
      [/chat/, 79]
    ]);
  } else if (provider.id === "mistral") {
    score = matchTier(haystack, [
      [/large/, 87],
      [/medium|magistral/, 81],
      [/devstral.*medium|devstral 2/, 80],
      [/small|ministral/, 72],
      [/embed|moderation|ocr/, 52]
    ]);
  } else if (provider.id === "alibaba") {
    score = matchTier(haystack, [
      [/qwen3-max|max/, 88],
      [/qwen3.*235b|235b/, 84],
      [/coder.*480b|480b/, 83],
      [/qwen3-next|next.*80b/, 80],
      [/plus/, 78],
      [/coder/, 76],
      [/flash|turbo/, 68],
      [/mt|asr|translate|ocr/, 54]
    ]);
  } else if (provider.id === "moonshotai") {
    score = matchTier(haystack, [
      [/kimi.*k2\.6|k2\.6/, 90],
      [/kimi.*k2\.5|k2\.5/, 87],
      [/kimi.*thinking/, 84],
      [/kimi/, 78]
    ]);
  } else if (provider.id === "cohere") {
    score = matchTier(haystack, [
      [/command.*a|command a/, 84],
      [/command.*r7b/, 70],
      [/command.*r/, 76],
      [/embed|rerank/, 50]
    ]);
  } else if (provider.id === "perplexity") {
    score = matchTier(haystack, [
      [/sonar.*reasoning.*pro/, 83],
      [/sonar.*pro/, 80],
      [/sonar.*reasoning/, 78],
      [/sonar/, 72]
    ]);
  }

  if (model.reasoning) score += 2.5;
  if (model.tool_call) score += 1.5;
  if (model.structured_output) score += 0.75;
  if (multimodal) score += 1.5;
  if (model.open_weights) score -= 2;

  return clampScore(score);
}

function getReasoningScore(model: ModelsDevModel, capabilityScore: number) {
  const haystack = `${model.id} ${model.name} ${model.family ?? ""}`.toLowerCase();

  if (model.reasoning || /\b(reasoning|thinking)\b/.test(haystack)) {
    return clampScore(Math.max(82, capabilityScore + 3));
  }

  return clampScore(Math.max(42, capabilityScore - 24));
}

function getCodingScore(model: ModelsDevModel, capabilityScore: number) {
  const haystack = `${model.id} ${model.name} ${model.family ?? ""}`.toLowerCase();

  if (/\b(code|coder|coding|devstral|agent)\b/.test(haystack)) {
    return clampScore(Math.max(82, capabilityScore + 4));
  }

  if (model.tool_call) {
    return clampScore(Math.max(58, capabilityScore - 8));
  }

  return clampScore(Math.max(38, capabilityScore - 22));
}

function getSpeedScore(model: ModelsDevModel, outputCost: number) {
  const haystack = `${model.id} ${model.name} ${model.family ?? ""}`.toLowerCase();
  let score = 58;

  if (/\b(flash|fast|turbo|mini|lite|small|haiku|instant)\b/.test(haystack)) {
    score += 22;
  }

  if (outputCost <= 1) score += 10;
  else if (outputCost <= 3) score += 4;
  else if (outputCost >= 20) score -= 12;

  if (model.reasoning) score -= 4;

  return clampScore(score);
}

function matchTier(haystack: string, tiers: Array<[RegExp, number]>) {
  return tiers.find(([pattern]) => pattern.test(haystack))?.[1] ?? 64;
}

function buildModalities(
  model: ModelsDevModel,
  codingHint: number,
  reasoningHint: number,
  speedHint: number
) {
  const modalities = new Set<ModelModality>(["Text"]);
  const inputModalities = model.modalities?.input ?? [];
  const outputModalities = model.modalities?.output ?? [];
  const nonTextInputs = inputModalities.filter((modality) => modality !== "text");
  const nonTextOutputs = outputModalities.filter((modality) => modality !== "text");

  if (nonTextInputs.length > 0 || nonTextOutputs.length > 0 || model.attachment) {
    modalities.add("Multimodal");
  }

  if (reasoningHint >= 80) {
    modalities.add("Reasoning");
  }

  if (codingHint >= 80) {
    modalities.add("Coding");
  }

  if (speedHint >= 80) {
    modalities.add("Fast");
  }

  return Array.from(modalities);
}

function dedupeByCurrentAlias(models: TextModelDraft[]) {
  const modelMap = new Map<string, TextModelDraft>();

  for (const model of models) {
    const key = `${model.provider}:${normalizeModelName(model.model)}`;
    const current = modelMap.get(key);

    if (!current || isBetterAlias(model, current)) {
      modelMap.set(key, model);
    }
  }

  return Array.from(modelMap.values());
}

function isBetterAlias(candidate: TextModelDraft, current: TextModelDraft) {
  const candidateLatest = /\blatest\b/i.test(candidate.model) ? 1 : 0;
  const currentLatest = /\blatest\b/i.test(current.model) ? 1 : 0;

  if (candidateLatest !== currentLatest) {
    return candidateLatest > currentLatest;
  }

  return dateValue(candidate.lastUpdated) > dateValue(current.lastUpdated);
}

function normalizeModelName(value: string) {
  return value
    .toLowerCase()
    .replace(/\s*\(latest\)\s*/g, "")
    .replace(/\s*\(\d{4}[-\d]*\)\s*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getStatus(model: ModelsDevModel): TextModelPricing["status"] {
  const status = model.status?.toLowerCase();
  const haystack = `${model.id} ${model.name}`.toLowerCase();

  if (status === "deprecated" || status === "retired") {
    return "Deprecated";
  }

  if (status === "beta" || /\b(preview|beta|experimental|alpha)\b/.test(haystack)) {
    return "Preview";
  }

  return "Current";
}

function getContextLabel(model: ModelsDevModel, contextTokens: number) {
  const outputTokens = model.limit?.output;

  if (outputTokens && contextTokens) {
    return `${formatTokens(contextTokens)} context; ${formatTokens(outputTokens)} max output`;
  }

  if (contextTokens) {
    return "Models.dev listed context";
  }

  return "Context not listed";
}

function getTextModelNotes(
  model: ModelsDevModel,
  releaseDate: string,
  lastUpdated: string
) {
  const capabilities = [
    model.reasoning && "reasoning",
    model.tool_call && "tools",
    model.structured_output && "structured output",
    model.attachment && "attachments",
    model.open_weights && "open weights"
  ].filter(Boolean);

  return `Released ${releaseDate}; updated ${lastUpdated}. ${
    capabilities.length > 0
      ? `Capabilities: ${capabilities.join(", ")}.`
      : "Capabilities are listed in the source metadata."
  }`;
}

function getImageModelNotes(
  model: ModelsDevModel,
  releaseDate: string,
  lastUpdated: string
) {
  const outputs = model.modalities?.output?.join(", ") || "image";

  return `Released ${releaseDate}; updated ${lastUpdated}. Outputs: ${outputs}.`;
}

function hasTextOutput(model: ModelsDevModel) {
  const inputModalities = model.modalities?.input ?? [];
  const outputModalities = model.modalities?.output ?? [];
  const nonTextOutputs = outputModalities.filter((modality) => modality !== "text");

  return (
    inputModalities.includes("text") &&
    outputModalities.includes("text") &&
    nonTextOutputs.length === 0
  );
}

function hasImageOutput(model: ModelsDevModel) {
  return (model.modalities?.output ?? []).includes("image");
}

function isDeprecated(model: ModelsDevModel) {
  return getStatus(model) === "Deprecated";
}

function isRecentModel(model: ModelsDevModel) {
  const modelDate = Math.max(
    dateValue(model.release_date),
    dateValue(model.last_updated)
  );

  if (modelDate === 0) {
    return false;
  }

  return modelDate >= recentCutoff();
}

function getRecencyScore(model: ModelsDevModel) {
  const modelDate = Math.max(
    dateValue(model.release_date),
    dateValue(model.last_updated)
  );
  const now = Date.now();
  const maxAge = RECENT_MONTHS * 30 * 24 * 60 * 60 * 1000;
  const age = Math.max(0, now - modelDate);

  return clampScore(100 - (age / maxAge) * 70);
}

function recentCutoff() {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - RECENT_MONTHS);
  return cutoff.getTime();
}

function dateValue(value: string | undefined) {
  if (!value) {
    return 0;
  }

  const normalized = /^\d{4}-\d{2}$/.test(value) ? `${value}-01` : value;
  const parsed = Date.parse(normalized);

  return Number.isFinite(parsed) ? parsed : 0;
}

function parseCost(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return null;
  }

  return value;
}

function normalizeLog(value: number, values: number[]) {
  const safeValues = values.filter((item) => item > 0);

  if (safeValues.length === 0) {
    return 0.5;
  }

  const min = Math.min(...safeValues.map(Math.log10));
  const max = Math.max(...safeValues.map(Math.log10));

  if (min === max) {
    return 0.5;
  }

  return (Math.log10(Math.max(value, 1e-12)) - min) / (max - min);
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, value));
}

function formatTokens(tokens: number) {
  if (tokens >= 1_000_000) {
    return `${Number((tokens / 1_000_000).toFixed(1))}M`;
  }

  if (tokens >= 1_000) {
    return `${Number((tokens / 1_000).toFixed(1))}K`;
  }

  return String(tokens);
}

function formatUsd(value: number) {
  const fractionDigits =
    value === 0 ? 0 : value < 0.0001 ? 8 : value < 0.01 ? 4 : value < 1 ? 2 : 2;
  const minimumFractionDigits =
    value === 0 || (value >= 1 && Number.isInteger(value)) ? 0 : fractionDigits;

  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits,
    style: "currency"
  }).format(value);
}

function toDateStamp(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: DISPLAY_TIME_ZONE,
    year: "numeric"
  }).format(date);
}

function getFallbackDataset(): PricingDataset {
  return {
    snapshot: {
      ...fallbackSnapshot,
      label: "Offline fallback snapshot",
      mode: "fallback",
      notes:
        "Live pricing could not be reached, so the app is showing the local curated fallback snapshot. Confirm provider pages before production purchasing decisions.",
      sourceLabel: "Local fallback data",
      sourceUrl: fallbackTextModels[0]?.sourceUrl ?? MODELS_DEV_SOURCE_URL
    },
    textModels: fallbackTextModels,
    imageModels: fallbackImageModels
  };
}
