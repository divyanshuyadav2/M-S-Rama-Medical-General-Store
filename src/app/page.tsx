import { PharmacyPortal } from "@/components/PharmacyPortal";
import { getPublicStock } from "@/lib/stock";

export default async function Home() {
  const stock = await getPublicStock();
  return <PharmacyPortal stock={stock} />;
}
