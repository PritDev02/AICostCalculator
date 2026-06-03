import { CostDashboard } from "@/components/cost-dashboard";
import { getPricingDataset } from "@/lib/live-data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const dataset = await getPricingDataset();

  return <CostDashboard dataset={dataset} />;
}
