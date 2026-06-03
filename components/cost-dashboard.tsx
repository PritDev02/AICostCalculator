"use client";

import {
  ArrowDownUp,
  BarChart3,
  Calculator,
  Check,
  ChevronDown,
  ExternalLink,
  GitCompareArrows,
  Image as ImageIcon,
  Info,
  LayoutDashboard,
  Link2,
  Search,
  Sparkles,
  Table2,
  X
} from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { useMemo, useState } from "react";
import type {
  BenchmarkCategory,
  ImageModelPricing,
  ModelModality,
  PricingDataset,
  TextModelPricing
} from "@/lib/types";
import {
  compactNumber,
  formatCurrency,
  formatNumber,
  formatTokens
} from "@/lib/utils";
import { Badge, Button, Meter, Panel } from "@/components/ui";

type ViewId =
  | "overview"
  | "models"
  | "compare"
  | "images"
  | "benchmarks"
  | "sources";

type SortKey =
  | "model"
  | "provider"
  | "input"
  | "output"
  | "context"
  | "score"
  | "monthly";

type SortState = {
  key: SortKey;
  direction: "asc" | "desc";
};

type PriceRange = "all" | "economy" | "standard" | "premium";

const MAX_SELECTED = 3;

const views: Array<{
  id: ViewId;
  label: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  {
    id: "overview",
    label: "Overview",
    description: "Live decision summary",
    icon: LayoutDashboard
  },
  {
    id: "models",
    label: "Text Models",
    description: "Pricing table",
    icon: Table2
  },
  {
    id: "compare",
    label: "Compare",
    description: "Selected models",
    icon: GitCompareArrows
  },
  {
    id: "images",
    label: "Image Pricing",
    description: "Live generation costs",
    icon: ImageIcon
  },
  {
    id: "benchmarks",
    label: "Signals",
    description: "Computed score signals",
    icon: BarChart3
  },
  {
    id: "sources",
    label: "Sources",
    description: "Live source ledger",
    icon: Link2
  }
];

const benchmarkCategories: Array<{
  key: BenchmarkCategory;
  label: string;
}> = [
  { key: "overall", label: "Overall" },
  { key: "reasoning", label: "Reasoning" },
  { key: "coding", label: "Coding" },
  { key: "math", label: "Context" },
  { key: "speed", label: "Speed" },
  { key: "value", label: "Value" }
];

const priceRanges: Array<{ value: PriceRange; label: string }> = [
  { value: "all", label: "All prices" },
  { value: "economy", label: "Economy" },
  { value: "standard", label: "Standard" },
  { value: "premium", label: "Premium" }
];

function blendedCost(model: TextModelPricing) {
  return (model.inputCostUsdPer1M + model.outputCostUsdPer1M) / 2;
}

function monthlyEstimate(
  model: TextModelPricing,
  inputTokens: number,
  outputTokens: number
) {
  return (
    (inputTokens / 1_000_000) * model.inputCostUsdPer1M +
    (outputTokens / 1_000_000) * model.outputCostUsdPer1M
  );
}

function sourceHost(url: string) {
  return new URL(url).hostname.replace("www.", "");
}

function categoryTone(category: BenchmarkCategory) {
  if (category === "value" || category === "speed") return "green";
  if (category === "math") return "amber";
  return "blue";
}

function getPriceRange(model: TextModelPricing): Exclude<PriceRange, "all"> {
  const cost = blendedCost(model);

  if (cost <= 1) return "economy";
  if (cost <= 6) return "standard";
  return "premium";
}

function sortModels(
  models: TextModelPricing[],
  sort: SortState,
  category: BenchmarkCategory,
  inputTokens: number,
  outputTokens: number
) {
  return [...models].sort((a, b) => {
    const direction = sort.direction === "asc" ? 1 : -1;

    if (sort.key === "model") {
      return a.model.localeCompare(b.model) * direction;
    }

    if (sort.key === "provider") {
      return a.provider.localeCompare(b.provider) * direction;
    }

    const getValue = (model: TextModelPricing) => {
      switch (sort.key) {
        case "input":
          return model.inputCostUsdPer1M;
        case "output":
          return model.outputCostUsdPer1M;
        case "context":
          return model.contextTokens;
        case "monthly":
          return monthlyEstimate(model, inputTokens, outputTokens);
        case "score":
        default:
          return model.benchmark[category];
      }
    };

    return (getValue(a) - getValue(b)) * direction;
  });
}

function getDefaultSelectedIds(models: TextModelPricing[]) {
  const preferredProviders = ["OpenAI", "Anthropic", "Google", "Mistral"];
  const preferred = preferredProviders
    .map((preferredProvider) =>
      models.find((model) => model.provider === preferredProvider)
    )
    .filter(Boolean) as TextModelPricing[];
  const selected = [...preferred, ...models].filter(
    (model, index, allModels) =>
      allModels.findIndex((candidate) => candidate.id === model.id) === index
  );

  return selected.slice(0, MAX_SELECTED).map((model) => model.id);
}

export function CostDashboard({ dataset }: { dataset: PricingDataset }) {
  const { imageModels, snapshot, textModels } = dataset;
  const [activeView, setActiveView] = useState<ViewId>("overview");
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState("all");
  const [modality, setModality] = useState<ModelModality | "all">("all");
  const [priceRange, setPriceRange] = useState<PriceRange>("all");
  const [category, setCategory] = useState<BenchmarkCategory>("overall");
  const [sort, setSort] = useState<SortState>({
    key: "score",
    direction: "desc"
  });
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    getDefaultSelectedIds(textModels)
  );
  const [inputTokens, setInputTokens] = useState(12_000_000);
  const [outputTokens, setOutputTokens] = useState(3_000_000);

  const providers = useMemo(
    () => Array.from(new Set(textModels.map((model) => model.provider))).sort(),
    [textModels]
  );

  const modalities = useMemo(
    () =>
      Array.from(new Set(textModels.flatMap((model) => model.modalities))).sort(),
    [textModels]
  );

  const filteredModels = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = textModels.filter((model) => {
      const matchesQuery =
        !normalizedQuery ||
        `${model.provider} ${model.model} ${model.notes}`
          .toLowerCase()
          .includes(normalizedQuery);
      const matchesProvider = provider === "all" || model.provider === provider;
      const matchesModality =
        modality === "all" || model.modalities.includes(modality);
      const matchesPrice =
        priceRange === "all" || getPriceRange(model) === priceRange;

      return matchesQuery && matchesProvider && matchesModality && matchesPrice;
    });

    return sortModels(filtered, sort, category, inputTokens, outputTokens);
  }, [
    category,
    inputTokens,
    modality,
    outputTokens,
    priceRange,
    provider,
    query,
    sort,
    textModels
  ]);

  const selectedModels = useMemo(
    () =>
      selectedIds
        .map((id) => textModels.find((model) => model.id === id))
        .filter(Boolean) as TextModelPricing[],
    [selectedIds, textModels]
  );

  const summary = useMemo(() => {
    const cheapest = [...textModels].sort((a, b) => blendedCost(a) - blendedCost(b))[0];
    const strongest = [...textModels].sort(
      (a, b) => b.benchmark[category] - a.benchmark[category]
    )[0];
    const bestValue = [...textModels].sort(
      (a, b) => b.benchmark.value - a.benchmark.value
    )[0];
    const fastest = [...textModels].sort(
      (a, b) => b.benchmark.speed - a.benchmark.speed
    )[0];
    const bestMonthly = [...textModels].sort(
      (a, b) =>
        monthlyEstimate(a, inputTokens, outputTokens) -
        monthlyEstimate(b, inputTokens, outputTokens)
    )[0];

    return { cheapest, strongest, bestValue, fastest, bestMonthly };
  }, [category, inputTokens, outputTokens, textModels]);

  const activeViewMeta = views.find((view) => view.id === activeView) ?? views[0];

  const toggleSort = (key: SortKey) => {
    setSort((current) =>
      current.key === key
        ? {
            key,
            direction: current.direction === "asc" ? "desc" : "asc"
          }
        : {
            key,
            direction: key === "model" || key === "provider" ? "asc" : "desc"
          }
    );
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((current) => {
      if (current.includes(id)) {
        return current.filter((selectedId) => selectedId !== id);
      }

      if (current.length >= MAX_SELECTED) {
        return [current[1], current[2], id].filter(Boolean);
      }

      return [...current, id];
    });
  };

  const clearFilters = () => {
    setQuery("");
    setProvider("all");
    setModality("all");
    setPriceRange("all");
  };

  const sharedProps = {
    activeView,
    category,
    clearFilters,
    filteredModels,
    inputTokens,
    modality,
    outputTokens,
    priceRange,
    provider,
    providers,
    query,
    selectedIds,
    selectedModels,
    setActiveView,
    setCategory,
    setInputTokens,
    setModality,
    setOutputTokens,
    setPriceRange,
    setProvider,
    setQuery,
    sort,
    summary,
    textModels,
    toggleSelected,
    toggleSort,
    modalities
  };

  return (
    <main className="min-h-screen bg-transparent text-[#172033]">
      <div className="mx-auto grid max-w-[1520px] gap-0 lg:grid-cols-[264px_minmax(0,1fr)]">
        <aside className="hidden min-h-screen border-r border-[#dbe3ef] bg-white/85 px-4 py-5 shadow-[8px_0_28px_rgba(23,32,51,0.04)] backdrop-blur lg:block">
          <div className="flex items-center gap-3 px-2">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#172033] text-white shadow-[0_10px_24px_rgba(23,32,51,0.22)]">
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#34a853]" />
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#172033]">AI Cost</p>
              <p className="text-xs text-[#6b7280]">
                {snapshot.mode === "live" ? "Live comparator" : "Fallback comparator"}
              </p>
            </div>
          </div>

          <nav className="mt-8 space-y-1" aria-label="Dashboard sections">
            {views.map((view) => (
              <NavButton
                key={view.id}
                view={view}
                active={activeView === view.id}
                onClick={() => setActiveView(view.id)}
              />
            ))}
          </nav>

          <div className="mt-8 rounded-[8px] border border-[#dbe3ef] bg-[#f8fbff] p-3 shadow-sm">
            <Badge tone={snapshot.mode === "live" ? "green" : "amber"}>
              {snapshot.mode === "live" ? "Live feed" : "Fallback"}
            </Badge>
            <p className="mt-2 text-sm font-semibold text-[#172033]">{snapshot.date}</p>
            <p className="mt-1 text-xs leading-5 text-[#6b7280]">
              {textModels.length} text models and {imageModels.length} image models.
            </p>
            <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-[#e8edf5]">
              <span className="w-1/3 bg-[#4285f4]" />
              <span className="w-1/3 bg-[#34a853]" />
              <span className="w-1/3 bg-[#fbbc04]" />
            </div>
          </div>
        </aside>

        <section className="min-w-0 px-3 py-3 sm:px-5 lg:px-7 lg:py-5">
          <div className="lg:hidden">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase text-[#6b7280]">
                  AI Cost
                </p>
                <h1 className="text-xl font-semibold">
                  {snapshot.mode === "live" ? "Live comparator" : "Fallback comparator"}
                </h1>
              </div>
              <Badge tone={snapshot.mode === "live" ? "green" : "amber"}>
                {snapshot.date}
              </Badge>
            </div>
            <div className="mb-4 max-w-full overflow-x-auto rounded-[8px] border border-[#dbe3ef] bg-white p-1 shadow-sm">
              <div className="flex min-w-max gap-1">
                {views.map((view) => {
                  const Icon = view.icon;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => setActiveView(view.id)}
                      className={`flex h-9 items-center gap-2 rounded-[8px] px-3 text-sm font-medium transition ${
                        activeView === view.id
                          ? "bg-[#172033] text-white shadow-sm"
                          : "text-[#4b5563] hover:bg-[#eef4ff]"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {view.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <header className="mb-5 rounded-[8px] border border-[#dbe3ef] bg-white/88 p-4 shadow-[var(--surface-shadow)] backdrop-blur xl:flex xl:items-end xl:justify-between xl:gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={snapshot.mode === "live" ? "green" : "amber"}>
                  {snapshot.mode === "live" ? "Live pricing" : "Fallback data"}
                </Badge>
                <Badge tone="blue">{snapshot.sourceLabel}</Badge>
                <Badge tone="neutral">{textModels.length} models</Badge>
              </div>
              <h1 className="mt-3 text-2xl font-semibold tracking-normal sm:text-3xl">
                {activeViewMeta.label}
              </h1>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-[#5b6472]">
                {activeViewMeta.description}. Pricing is loaded from structured
                model metadata; score signals are computed for planning
                comparisons.
              </p>
            </div>

            <div className="mt-4 flex max-w-xl items-start gap-2 rounded-[8px] border border-[#c5d7fb] bg-[#edf4ff] px-3 py-2 text-xs leading-5 text-[#1557b0] xl:mt-0">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1a73e8]" aria-hidden="true" />
              <span>{snapshot.notes}</span>
            </div>
          </header>

          {activeView === "overview" && <OverviewView {...sharedProps} />}
          {activeView === "models" && <ModelsView {...sharedProps} />}
          {activeView === "compare" && <CompareView {...sharedProps} />}
          {activeView === "images" && <ImagesView imageModels={imageModels} />}
          {activeView === "benchmarks" && <BenchmarksView {...sharedProps} />}
          {activeView === "sources" && <SourcesView textModels={textModels} />}
        </section>
      </div>
    </main>
  );
}

type SharedViewProps = {
  activeView: ViewId;
  category: BenchmarkCategory;
  clearFilters: () => void;
  filteredModels: TextModelPricing[];
  inputTokens: number;
  modality: ModelModality | "all";
  modalities: ModelModality[];
  outputTokens: number;
  priceRange: PriceRange;
  provider: string;
  providers: string[];
  query: string;
  selectedIds: string[];
  selectedModels: TextModelPricing[];
  setActiveView: (view: ViewId) => void;
  setCategory: (category: BenchmarkCategory) => void;
  setInputTokens: (value: number) => void;
  setModality: (value: ModelModality | "all") => void;
  setOutputTokens: (value: number) => void;
  setPriceRange: (value: PriceRange) => void;
  setProvider: (value: string) => void;
  setQuery: (value: string) => void;
  sort: SortState;
  summary: {
    cheapest: TextModelPricing;
    strongest: TextModelPricing;
    bestValue: TextModelPricing;
    fastest: TextModelPricing;
    bestMonthly: TextModelPricing;
  };
  textModels: TextModelPricing[];
  toggleSelected: (id: string) => void;
  toggleSort: (key: SortKey) => void;
};

function OverviewView({
  category,
  inputTokens,
  outputTokens,
  selectedModels,
  setActiveView,
  setInputTokens,
  setOutputTokens,
  summary,
  textModels
}: SharedViewProps) {
  const totalSelectedEstimate = selectedModels.reduce(
    (total, model) => total + monthlyEstimate(model, inputTokens, outputTokens),
    0
  );
  const shortlist = [
    summary.bestValue,
    summary.strongest,
    summary.bestMonthly,
    summary.fastest,
    summary.cheapest,
    ...[...textModels].sort((a, b) => b.benchmark.value - a.benchmark.value)
  ]
    .filter(
      (model, index, models) =>
        models.findIndex((candidate) => candidate.id === model.id) === index
    )
    .slice(0, 3);

  return (
    <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          <DecisionCard
            eyebrow="Estimated selected spend"
            title={formatCurrency(totalSelectedEstimate, 2)}
            detail={`${compactNumber(inputTokens)} input / ${compactNumber(
              outputTokens
            )} output tokens`}
            icon={<Calculator className="h-5 w-5" aria-hidden="true" />}
            tone="blue"
          />
          <DecisionCard
            eyebrow="Best value"
            title={summary.bestValue.model}
            detail={`${summary.bestValue.provider} - ${Math.round(
              summary.bestValue.benchmark.value
            )} value score`}
            icon={<Check className="h-5 w-5" aria-hidden="true" />}
            tone="green"
          />
          <DecisionCard
            eyebrow={`Best ${category}`}
            title={summary.strongest.model}
            detail={`${summary.strongest.provider} - ${Math.round(
              summary.strongest.benchmark[category]
            )} score`}
            icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
            tone="amber"
          />
        </div>

        <Panel className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Badge tone="blue">Recommended shortlist</Badge>
              <h2 className="mt-3 text-lg font-semibold">
                Start with three clean choices
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-[#5b6472]">
                Overview keeps only the decision layer visible. Use the dedicated
                views for full pricing tables, image models, signals, and source
                metadata.
              </p>
            </div>
            <Button onClick={() => setActiveView("models")} variant="primary">
              <Table2 className="h-4 w-4" aria-hidden="true" />
              Open table
            </Button>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {shortlist.map((model) => (
              <article
                key={model.id}
                className="rounded-[8px] border border-[#dbe3ef] bg-[#f8fbff] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c5d7fb] hover:shadow-[var(--surface-shadow-strong)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#6b7280]">
                      {model.provider}
                    </p>
                    <h3 className="mt-1 text-base font-semibold">{model.model}</h3>
                  </div>
                  <Badge tone={getPriceRange(model) === "premium" ? "amber" : "green"}>
                    {getPriceRange(model)}
                  </Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <MiniMetric label="Input" value={formatCurrency(model.inputCostUsdPer1M, 2)} />
                  <MiniMetric label="Output" value={formatCurrency(model.outputCostUsdPer1M, 2)} />
                </div>
                <div className="mt-4">
                  <CompareMeter
                    label="Value"
                    value={model.benchmark.value}
                    category="value"
                  />
                </div>
              </article>
            ))}
          </div>
        </Panel>
      </section>

      <Panel className="p-4 sm:p-5">
        <h2 className="text-base font-semibold">Spend inputs</h2>
        <p className="mt-1 text-sm leading-6 text-[#5b6472]">
          Estimates update across Overview, Text Models, and Compare.
        </p>
        <div className="mt-4 space-y-3">
          <TokenInput
            label="Monthly input tokens"
            value={inputTokens}
            onChange={setInputTokens}
          />
          <TokenInput
            label="Monthly output tokens"
            value={outputTokens}
            onChange={setOutputTokens}
          />
        </div>
        <div className="mt-5 rounded-[8px] border border-[#c5d7fb] bg-[#edf4ff] p-3 text-sm text-[#1557b0]">
          {selectedModels.length} selected models are included in the estimate.
        </div>
      </Panel>
    </div>
  );
}

function ModelsView(props: SharedViewProps) {
  return (
    <div className="space-y-4">
      <FiltersPanel {...props} />
      <ModelsTable {...props} />
    </div>
  );
}

function CompareView({
  category,
  inputTokens,
  outputTokens,
  selectedModels,
  setInputTokens,
  setOutputTokens,
  toggleSelected
}: SharedViewProps) {
  return (
    <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_340px]">
      <Panel className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Selected model comparison</h2>
            <p className="mt-1 text-sm leading-6 text-[#5b6472]">
              Larger cards make tradeoffs easier to scan without the full table.
            </p>
          </div>
          <Badge tone="blue">{selectedModels.length}/{MAX_SELECTED} selected</Badge>
        </div>

        {selectedModels.length === 0 ? (
          <div className="mt-5 rounded-[8px] border border-dashed border-[#cbd5e1] bg-[#f8fbff] p-6 text-sm text-[#64748b]">
            Select models from the Text Models view to compare them here.
          </div>
        ) : (
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {selectedModels.map((model) => (
              <CompareModelCard
                key={model.id}
                model={model}
                category={category}
                inputTokens={inputTokens}
                outputTokens={outputTokens}
                onRemove={() => toggleSelected(model.id)}
              />
            ))}
          </div>
        )}
      </Panel>

      <Panel className="p-4 sm:p-5">
        <h2 className="text-base font-semibold">Estimate controls</h2>
        <div className="mt-4 space-y-3">
          <TokenInput
            label="Monthly input tokens"
            value={inputTokens}
            onChange={setInputTokens}
          />
          <TokenInput
            label="Monthly output tokens"
            value={outputTokens}
            onChange={setOutputTokens}
          />
        </div>
      </Panel>
    </div>
  );
}

function ImagesView({ imageModels }: { imageModels: ImageModelPricing[] }) {
  return (
    <Panel className="p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Image generation pricing</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#5b6472]">
            Image-capable models are discovered from live output modality metadata
            and kept separate from text model rows.
          </p>
        </div>
        <ImageIcon className="h-5 w-5 text-[#1a73e8]" aria-hidden="true" />
      </div>
      {imageModels.length === 0 ? (
        <div className="mt-5 rounded-[8px] border border-dashed border-[#cbd5e1] bg-[#f8fbff] p-6 text-sm text-[#64748b]">
          No image generation models were returned by the live pricing feed.
        </div>
      ) : null}
      <div className="mt-5 grid gap-3 lg:grid-cols-3">
        {imageModels.map((model) => (
          <article
            key={model.id}
            className="rounded-[8px] border border-[#dbe3ef] bg-[#f8fbff] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c5d7fb] hover:shadow-[var(--surface-shadow-strong)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase text-[#6b7280]">
                  {model.provider}
                </p>
                <h3 className="mt-1 text-base font-semibold">{model.model}</h3>
              </div>
              <Badge tone="blue">{model.costUnit}</Badge>
            </div>
            <div className="mt-4 space-y-2">
              {model.options.map((option) => (
                <div
                  key={option.label}
                  className="rounded-[8px] border border-[#e8ebf2] bg-white p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium">{option.label}</span>
                    <span className="text-sm font-semibold tabular-nums">
                      {option.cost}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-[#6b7280]">
                    {option.detail}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-5 text-[#6b7280]">{model.notes}</p>
            <SourceLink href={model.sourceUrl} label={model.sourceLabel} />
          </article>
        ))}
      </div>
    </Panel>
  );
}

function BenchmarksView({ category, setCategory, textModels }: SharedViewProps) {
  const activeCategory =
    benchmarkCategories.find((item) => item.key === category) ??
    benchmarkCategories[0];
  const selectedSignalModels = [...textModels]
    .sort((a, b) => b.benchmark[category] - a.benchmark[category])
    .slice(0, 8);
  const selectedLeader = selectedSignalModels[0];

  return (
    <div className="space-y-4">
      <Panel className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Live comparison signals</h2>
            <p className="mt-1 text-sm leading-6 text-[#5b6472]">
              {getSignalDescription(category)}
            </p>
          </div>
          <CategoryTabs category={category} setCategory={setCategory} />
        </div>
      </Panel>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel className="overflow-hidden">
          <div className="border-b border-[#dbe3ef] bg-[#fbfdff] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <Badge tone={categoryTone(category)}>{activeCategory.label}</Badge>
                <h3 className="mt-3 text-lg font-semibold">
                  {activeCategory.label} leaderboard
                </h3>
                <p className="mt-1 text-sm leading-6 text-[#5b6472]">
                  Top live models for the selected signal, sorted by the same score
                  used in the table.
                </p>
              </div>
              {selectedLeader ? (
                <div className="rounded-[8px] border border-[#dbe3ef] bg-white px-3 py-2 text-right shadow-sm">
                  <p className="text-xs font-medium uppercase text-[#6b7280]">
                    Current leader
                  </p>
                  <p className="mt-1 max-w-[220px] truncate text-sm font-semibold">
                    {selectedLeader.model}
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="divide-y divide-[#edf1f7]">
            {selectedSignalModels.map((model, index) => (
              <div
                key={`${category}-${model.id}`}
                className="grid gap-3 p-4 sm:grid-cols-[36px_minmax(0,1fr)_minmax(190px,260px)] sm:items-center"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#edf4ff] text-sm font-semibold text-[#1557b0]">
                  {index + 1}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="truncate text-sm font-semibold">{model.model}</h4>
                    <Badge tone={getPriceRange(model) === "premium" ? "amber" : "green"}>
                      {getPriceRange(model)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#6b7280]">
                    {model.provider} - {formatTokens(model.contextTokens)} context
                  </p>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#4b5563]">
                      {activeCategory.label}
                    </span>
                    <span className="font-semibold tabular-nums text-[#172033]">
                      {formatNumber(Math.round(model.benchmark[category]))}
                    </span>
                  </div>
                  <Meter
                    value={model.benchmark[category]}
                    tone={categoryTone(category)}
                    label={`${model.model} ${activeCategory.label}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-4 sm:p-5">
          <Badge tone={categoryTone(category)}>{activeCategory.label}</Badge>
          <h3 className="mt-3 text-lg font-semibold">Signal basis</h3>
          <p className="mt-2 text-sm leading-6 text-[#5b6472]">
            {getSignalBasis(category)}
          </p>
          {selectedLeader ? (
            <div className="mt-5 space-y-3">
              <MiniMetric
                label="Leader score"
                value={formatNumber(Math.round(selectedLeader.benchmark[category]))}
              />
              <MiniMetric label="Leader" value={selectedLeader.provider} />
              <div className="rounded-[8px] border border-[#e8ebf2] bg-white p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
                <p className="text-[11px] font-medium uppercase text-[#6b7280]">
                  Source
                </p>
                <p className="mt-1 text-sm font-semibold text-[#172033]">
                  {sourceHost(selectedLeader.benchmark.sourceUrl)}
                </p>
              </div>
            </div>
          ) : null}
        </Panel>
      </section>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {benchmarkCategories.map((item) => {
          const leader = [...textModels].sort(
            (a, b) => b.benchmark[item.key] - a.benchmark[item.key]
          )[0];

          return (
            <Panel key={item.key} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase text-[#6b7280]">
                    {item.label}
                  </p>
                  <h3 className="mt-1 truncate text-base font-semibold">
                    {leader.model}
                  </h3>
                  <p className="mt-1 text-xs text-[#6b7280]">{leader.provider}</p>
                </div>
                <span className="text-2xl font-semibold tabular-nums">
                  {Math.round(leader.benchmark[item.key])}
                </span>
              </div>
              <div className="mt-4">
                <Meter
                  value={leader.benchmark[item.key]}
                  tone={categoryTone(item.key)}
                  label={`${item.label} leader`}
                />
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

function getSignalDescription(category: BenchmarkCategory) {
  if (category === "overall") {
    return "Overall is a capability estimate from model tier, reasoning, coding, context, and recency metadata. Cost is kept out of this score so cheap narrow models do not outrank stronger frontier models.";
  }

  if (category === "value") {
    return "Value blends capability with affordability, so low price helps without automatically making the cheapest model the winner.";
  }

  if (category === "speed") {
    return "Speed is estimated from fast-model naming, output price bands, and reasoning flags in the live metadata.";
  }

  if (category === "math") {
    return "Context reflects the normalized listed context window from the live model metadata.";
  }

  return "Scores are computed from live capability metadata and model-family signals for planning comparisons.";
}

function getSignalBasis(category: BenchmarkCategory) {
  if (category === "overall") {
    return "Weighted mix: capability 64%, reasoning 16%, coding 8%, context 8%, recency 4%.";
  }

  if (category === "value") {
    return "Weighted mix: capability 62%, affordability 38%.";
  }

  if (category === "speed") {
    return "Fast, flash, turbo, mini, lite, small, haiku, and price bands raise the speed signal; reasoning models are slightly reduced.";
  }

  if (category === "math") {
    return "Longer context windows score higher after log normalization across the live model set.";
  }

  if (category === "reasoning") {
    return "Reasoning metadata and thinking/reasoning family names raise this signal against the model capability score.";
  }

  return "Coding, coder, devstral, agent, and tool metadata raise this signal against the model capability score.";
}

function SourcesView({ textModels }: { textModels: TextModelPricing[] }) {
  return (
    <Panel className="overflow-hidden">
      <div className="border-b border-[#dbe3ef] bg-[#fbfdff] p-4 sm:p-5">
        <h2 className="text-lg font-semibold">Source ledger</h2>
        <p className="mt-1 text-sm leading-6 text-[#5b6472]">
          Every pricing row keeps the live source URL and refresh date visible.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead className="bg-[#f8fafc] text-xs uppercase text-[#6b7280]">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Provider</th>
              <th className="px-4 py-3 text-left font-medium">Model</th>
              <th className="px-4 py-3 text-left font-medium">Pricing source</th>
              <th className="px-4 py-3 text-left font-medium">Signal basis</th>
              <th className="px-4 py-3 text-left font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {textModels.map((model) => (
              <tr key={model.id} className="border-t border-[#eef1f6]">
                <td className="px-4 py-3 font-medium">{model.provider}</td>
                <td className="px-4 py-3">{model.model}</td>
                <td className="px-4 py-3">
                  <SourceLink href={model.sourceUrl} label={model.sourceLabel} compact />
                </td>
                <td className="px-4 py-3">
                  <SourceLink
                    href={model.benchmark.sourceUrl}
                    label={sourceHost(model.benchmark.sourceUrl)}
                    compact
                  />
                </td>
                <td className="px-4 py-3 text-[#6b7280]">{model.lastUpdated}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function FiltersPanel({
  clearFilters,
  modality,
  modalities,
  priceRange,
  provider,
  providers,
  query,
  setModality,
  setPriceRange,
  setProvider,
  setQuery
}: SharedViewProps) {
  return (
    <Panel className="min-w-0 p-3 sm:p-4">
      <div className="grid min-w-0 gap-3 xl:grid-cols-[minmax(260px,1fr)_minmax(640px,auto)] xl:items-end">
        <label className="min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-[#4b5563]">
            Search
          </span>
          <span className="relative block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Provider, model, notes"
              className="h-10 w-full rounded-[8px] border border-[#cfd8e6] bg-white pl-9 pr-3 text-sm shadow-sm placeholder:text-[#94a3b8] transition focus:border-[#8ab4f8]"
            />
          </span>
        </label>

        <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-[repeat(4,minmax(150px,1fr))]">
          <FilterSelect
            label="Provider"
            value={provider}
            onChange={setProvider}
            options={[
              { label: "All providers", value: "all" },
              ...providers.map((item) => ({ label: item, value: item }))
            ]}
          />
          <FilterSelect
            label="Modality"
            value={modality}
            onChange={(value) => setModality(value as ModelModality | "all")}
            options={[
              { label: "All modalities", value: "all" },
              ...modalities.map((item) => ({ label: item, value: item }))
            ]}
          />
          <FilterSelect
            label="Price"
            value={priceRange}
            onChange={(value) => setPriceRange(value as PriceRange)}
            options={priceRanges}
          />
          <Button className="self-end" onClick={clearFilters} variant="secondary">
            <X className="h-4 w-4" aria-hidden="true" />
            Clear
          </Button>
        </div>
      </div>
    </Panel>
  );
}

function ModelsTable({
  category,
  filteredModels,
  inputTokens,
  outputTokens,
  selectedIds,
  sort,
  textModels,
  toggleSelected,
  toggleSort
}: SharedViewProps) {
  const sortIcon = (key: SortKey) => (
    <ArrowDownUp
      className={`h-3.5 w-3.5 ${
        sort.key === key ? "text-[#1a73e8]" : "text-[#94a3b8]"
      }`}
      aria-hidden="true"
    />
  );

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-[#dbe3ef] bg-[#fbfdff] p-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Text model pricing</h2>
          <p className="mt-1 text-sm text-[#5b6472]">
            {filteredModels.length} of {textModels.length} models shown.
          </p>
        </div>
        <Badge tone="green">Live metadata included</Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1020px] border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-[#f8fafc] text-xs uppercase text-[#667085] shadow-[0_1px_0_#dbe3ef]">
            <tr>
              <th className="w-14 px-4 py-3 text-left font-medium">Pick</th>
              <SortableHeader
                label="Model"
                active={sort.key === "model"}
                icon={sortIcon("model")}
                onClick={() => toggleSort("model")}
              />
              <SortableHeader
                label="Provider"
                active={sort.key === "provider"}
                icon={sortIcon("provider")}
                onClick={() => toggleSort("provider")}
              />
              <SortableHeader
                label="Input"
                active={sort.key === "input"}
                icon={sortIcon("input")}
                onClick={() => toggleSort("input")}
              />
              <SortableHeader
                label="Output"
                active={sort.key === "output"}
                icon={sortIcon("output")}
                onClick={() => toggleSort("output")}
              />
              <SortableHeader
                label="Monthly"
                active={sort.key === "monthly"}
                icon={sortIcon("monthly")}
                onClick={() => toggleSort("monthly")}
              />
              <SortableHeader
                label="Context"
                active={sort.key === "context"}
                icon={sortIcon("context")}
                onClick={() => toggleSort("context")}
              />
              <SortableHeader
                label={benchmarkCategories.find((item) => item.key === category)?.label ?? "Score"}
                active={sort.key === "score"}
                icon={sortIcon("score")}
                onClick={() => toggleSort("score")}
              />
              <th className="px-4 py-3 text-left font-medium">Source</th>
            </tr>
          </thead>
          <tbody>
            {filteredModels.map((model) => {
              const selected = selectedIds.includes(model.id);
              const estimate = monthlyEstimate(model, inputTokens, outputTokens);

              return (
                <tr
                  key={model.id}
                  className="border-t border-[#eef1f6] bg-white align-top transition hover:bg-[#f8fbff]"
                >
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      aria-label={`Select ${model.model}`}
                      onClick={() => toggleSelected(model.id)}
                      className={`flex h-8 w-8 items-center justify-center rounded-[8px] border transition ${
                        selected
                          ? "border-[#1a73e8] bg-[#1a73e8] text-white shadow-[0_6px_14px_rgba(26,115,232,0.22)]"
                          : "border-[#cfd8e6] bg-white text-transparent hover:border-[#8ab4f8] hover:text-[#64748b]"
                      }`}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{model.model}</div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {model.modalities.slice(0, 3).map((item) => (
                        <Badge key={item} tone="neutral">
                          {item}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#4b5563]">{model.provider}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {formatCurrency(model.inputCostUsdPer1M, 2)}
                    <span className="block text-xs font-normal text-[#6b7280]">
                      / 1M
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {formatCurrency(model.outputCostUsdPer1M, 2)}
                    <span className="block text-xs font-normal text-[#6b7280]">
                      / 1M
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {formatCurrency(estimate, 2)}
                    <span className="block text-xs font-normal text-[#6b7280]">
                      estimate
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold">{formatTokens(model.contextTokens)}</span>
                    <span className="block max-w-[160px] text-xs text-[#6b7280]">
                      {model.contextLabel}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Meter
                      value={model.benchmark[category]}
                      tone={categoryTone(category)}
                      label={`${model.model} score`}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <SourceLink href={model.sourceUrl} label={model.sourceLabel} compact />
                    <span className="mt-1 block text-xs text-[#6b7280]">
                      Updated {model.lastUpdated}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function NavButton({
  active,
  onClick,
  view
}: {
  active: boolean;
  onClick: () => void;
  view: (typeof views)[number];
}) {
  const Icon = view.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left transition ${
        active
          ? "bg-[#172033] text-white shadow-[0_10px_22px_rgba(23,32,51,0.18)]"
          : "text-[#4b5563] hover:bg-[#eef4ff] hover:text-[#172033]"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block text-sm font-medium">{view.label}</span>
        <span
          className={`block text-xs ${
            active ? "text-[#cbd5e1]" : "text-[#8a94a6]"
          }`}
        >
          {view.description}
        </span>
      </span>
    </button>
  );
}

function DecisionCard({
  detail,
  eyebrow,
  icon,
  title,
  tone
}: {
  detail: string;
  eyebrow: string;
  icon: ReactNode;
  title: string;
  tone: "blue" | "green" | "amber";
}) {
  return (
    <Panel className="overflow-hidden p-4">
      <div
        className={
          tone === "green"
            ? "-mx-4 -mt-4 mb-4 h-1 bg-[#34a853]"
            : tone === "amber"
              ? "-mx-4 -mt-4 mb-4 h-1 bg-[#fbbc04]"
              : "-mx-4 -mt-4 mb-4 h-1 bg-[#4285f4]"
        }
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase text-[#6b7280]">{eyebrow}</p>
          <h2 className="mt-2 text-xl font-semibold leading-6">{title}</h2>
          <p className="mt-1 text-sm leading-5 text-[#5b6472]">{detail}</p>
        </div>
        <div
          className={
            tone === "green"
              ? "rounded-[8px] bg-[#ecfdf5] p-2 text-[#047857]"
              : tone === "amber"
                ? "rounded-[8px] bg-[#fffbeb] p-2 text-[#b35a05]"
                : "rounded-[8px] bg-[#edf4ff] p-2 text-[#1a73e8]"
          }
        >
          {icon}
        </div>
      </div>
    </Panel>
  );
}

function CategoryTabs({
  category,
  setCategory
}: {
  category: BenchmarkCategory;
  setCategory: (category: BenchmarkCategory) => void;
}) {
  return (
    <div className="max-w-full overflow-x-auto rounded-[8px] border border-[#dbe3ef] bg-[#f8fafc] shadow-sm">
      <div className="flex min-w-max gap-1 p-1">
        {benchmarkCategories.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setCategory(item.key)}
            className={`h-8 min-w-[78px] rounded-[8px] px-2 text-xs font-medium transition ${
              category === item.key
                ? "bg-white text-[#172033] shadow-sm"
                : "text-[#64748b] hover:bg-white/60 hover:text-[#172033]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function CompareModelCard({
  category,
  inputTokens,
  model,
  onRemove,
  outputTokens
}: {
  category: BenchmarkCategory;
  inputTokens: number;
  model: TextModelPricing;
  onRemove: () => void;
  outputTokens: number;
}) {
  const estimate = monthlyEstimate(model, inputTokens, outputTokens);

  return (
    <article className="rounded-[8px] border border-[#dbe3ef] bg-[#f8fbff] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c5d7fb] hover:shadow-[var(--surface-shadow-strong)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#6b7280]">{model.provider}</p>
          <h3 className="mt-1 truncate text-base font-semibold">{model.model}</h3>
        </div>
        <Button aria-label={`Remove ${model.model}`} onClick={onRemove} size="icon" variant="ghost">
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <MiniMetric label="Input" value={formatCurrency(model.inputCostUsdPer1M, 2)} />
        <MiniMetric label="Output" value={formatCurrency(model.outputCostUsdPer1M, 2)} />
        <MiniMetric label="Monthly" value={formatCurrency(estimate, 2)} />
      </div>

      <div className="mt-4 space-y-3">
        <CompareMeter
          label="Selected score"
          value={model.benchmark[category]}
          category={category}
        />
        <CompareMeter label="Value" value={model.benchmark.value} category="value" />
        <CompareMeter label="Speed" value={model.benchmark.speed} category="speed" />
      </div>

      <div className="mt-4 flex flex-wrap gap-1">
        <Badge tone="neutral">{formatTokens(model.contextTokens)} context</Badge>
        <Badge tone={getPriceRange(model) === "premium" ? "amber" : "green"}>
          {getPriceRange(model)}
        </Badge>
      </div>
    </article>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[8px] border border-[#e8ebf2] bg-white p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
      <p className="text-[11px] font-medium uppercase text-[#6b7280]">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function CompareMeter({
  category,
  label,
  value
}: {
  category: BenchmarkCategory;
  label: string;
  value: number;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[#4b5563]">{label}</span>
        <span className="text-[#64748b]">{formatNumber(Math.round(value))}</span>
      </div>
      <Meter value={value} tone={categoryTone(category)} label={label} />
    </div>
  );
}

function FilterSelect({
  label,
  onChange,
  options,
  value
}: {
  label: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <label className="min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-[#4b5563]">
        {label}
      </span>
      <span className="relative block">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full appearance-none rounded-[8px] border border-[#cfd8e6] bg-white py-0 pl-3 pr-8 text-sm shadow-sm transition focus:border-[#8ab4f8]"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
          aria-hidden="true"
        />
      </span>
    </label>
  );
}

function TokenInput({
  label,
  onChange,
  value
}: {
  label: string;
  onChange: (value: number) => void;
  value: number;
}) {
  return (
    <label>
      <span className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium text-[#4b5563]">
        {label}
        <span className="font-normal text-[#6b7280]">{compactNumber(value)}</span>
      </span>
      <input
        value={value}
        onChange={(event) => {
          const nextValue = Number(event.target.value);
          onChange(Number.isFinite(nextValue) ? Math.max(0, nextValue) : 0);
        }}
        min={0}
        step={100_000}
        type="number"
        className="h-10 w-full rounded-[8px] border border-[#cfd8e6] bg-white px-3 text-sm shadow-sm transition focus:border-[#8ab4f8]"
      />
    </label>
  );
}

function SortableHeader({
  active,
  icon,
  label,
  onClick
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <th className="px-4 py-3 text-left font-medium">
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 rounded-[8px] px-1.5 py-1 transition hover:bg-white ${
          active ? "text-[#172033]" : "text-[#64748b]"
        }`}
      >
        {label}
        {icon}
      </button>
    </th>
  );
}

function SourceLink({
  compact = false,
  href,
  label
}: {
  compact?: boolean;
  href: string;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`mt-3 inline-flex items-center gap-1 font-medium text-[#1a73e8] hover:underline ${
        compact ? "text-xs" : "text-sm"
      }`}
    >
      {label}
      <ExternalLink className="h-3 w-3" aria-hidden="true" />
    </a>
  );
}
