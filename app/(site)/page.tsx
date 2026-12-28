import { Hero, ServiceTicker } from "../hero";
import { Reputation } from "../reputation";
import { Contact, Faq, Monitoring, Solutions, VisitBanner } from "../services";
import { getProducts } from "../catalog";
import { storeCustomer } from "../customers";
import { listFeatured } from "../orders";
import { ProductShelf } from "../shop";

/** The products picked in the admin panel; without any (or without a database), the first equipment of the catalog. */
async function homeProducts() {
  const products = await getProducts().catch((error) => {
    console.error("[home] no se pudieron leer los productos", error);
    return [];
  });
  const featured = await listFeatured().catch((error) => {
    console.error("[home] no se pudieron leer los destacados", error);
    return [];
  });
  const picked = featured.flatMap((id) => products.find((product) => product.id === id) ?? []);
  if (picked.length > 0) return picked;
  // Building keys are most of the catalog: lead with equipment.
  return products.toSorted((a, b) => Number(a.category === "Accesos") - Number(b.category === "Accesos")).slice(0, 4);
}

export default async function Home() {
  return (
    <>
      <Hero />
      <ServiceTicker />
      <ProductShelf products={(await storeCustomer()) && await homeProducts()} />
      <Solutions />
      <Monitoring />
      <Reputation />
      <Faq />
      <VisitBanner />
      <Contact />
    </>
  );
}
