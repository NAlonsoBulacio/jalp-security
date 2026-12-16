import type { ReactNode } from "react";
import { ShopProvider } from "../shop";
import { SiteFooter } from "../site-footer";
import { SiteHeader } from "../site-header";

export default function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <ShopProvider>
      <SiteHeader />
      <main id="contenido">{children}</main>
      <SiteFooter />
    </ShopProvider>
  );
}
