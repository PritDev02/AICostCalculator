export type BenchmarkCategory =
  | "overall"
  | "reasoning"
  | "coding"
  | "math"
  | "speed"
  | "value";

export type ModelModality =
  | "Text"
  | "Multimodal"
  | "Reasoning"
  | "Coding"
  | "Fast";

export type BenchmarkScores = Record<BenchmarkCategory, number> & {
  source: string;
  sourceUrl: string;
};

export type TextModelPricing = {
  id: string;
  provider: string;
  model: string;
  status: "Current" | "Preview" | "Deprecated";
  modalities: ModelModality[];
  inputCostUsdPer1M: number;
  outputCostUsdPer1M: number;
  contextTokens: number;
  contextLabel: string;
  notes: string;
  sourceLabel: string;
  sourceUrl: string;
  lastUpdated: string;
  benchmark: BenchmarkScores;
};

export type ImagePricingOption = {
  label: string;
  cost: string;
  detail: string;
};

export type ImageModelPricing = {
  id: string;
  provider: string;
  model: string;
  costUnit: string;
  options: ImagePricingOption[];
  notes: string;
  sourceLabel: string;
  sourceUrl: string;
  lastUpdated: string;
};

export type PricingSnapshot = {
  date: string;
  label: string;
  notes: string;
  mode: "live" | "fallback";
  sourceLabel: string;
  sourceUrl: string;
  fetchedAt?: string;
};

export type PricingDataset = {
  snapshot: PricingSnapshot;
  textModels: TextModelPricing[];
  imageModels: ImageModelPricing[];
};
