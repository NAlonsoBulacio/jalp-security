import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProducts } from "../../catalog";
import { getTransferDetails } from "../../business";
import { currentCustomer } from "../../customers";
import { Breadcrumb } from "../../page-parts";
import { SectionLabel } from "../../ui";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };

export default async function CheckoutPage() {
  const customer = await currentCustomer();
  if (!customer) redirect("/cuenta?volver=/checkout");
  // Current catalog prices, so the summary shows what the order will charge, not what the browser saved. If the catalog fails, the saved prices.
  const products = await getProducts({ fresh: true }).catch(() => []);
  const prices = Object.fromEntries(products.flatMap((product) => product.price === null ? [] : [[product.id, product.price]]));
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb trail={[["Equipos", "/equipos"]]} current="Finalizar compra" />
          <div className="section-intro">
            <SectionLabel>Tienda JALP</SectionLabel>
            <h1 id="page-title">Finalizar compra</h1>
          </div>
          <CheckoutForm customer={{ name: customer.name, email: customer.email, phone: customer.phone }} prices={prices} mercadoPago={Boolean(process.env.MP_ACCESS_TOKEN)} transfer={(await getTransferDetails()).length > 0} />
        </div>
      </section>
    </div>
  );
}
