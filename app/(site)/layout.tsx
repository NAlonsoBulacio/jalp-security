import type { ReactNode } from "react";
import { currentCustomer } from "../customers";
import { ShopProvider } from "../shop";
import { SiteFooter } from "../site-footer";
import { SiteHeader } from "../site-header";

export default async function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
  const customer = await currentCustomer();
  const owner = customer?.status === "active" ? customer.id : undefined;
  return (
    // The key starts the cart over when someone else signs in on this device.
    <ShopProvider key={owner} owner={owner}>
      <SiteHeader customerName={customer?.name.split(" ")[0]} />
      <main id="contenido">{children}</main>
      <SiteFooter />
    </ShopProvider>
  );
}
