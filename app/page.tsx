import { Hero, ServiceTicker } from "./hero";
import { Reputation } from "./reputation";
import { Contact, Faq, Monitoring, Solutions, VisitBanner } from "./services";
import { ProductShelf, ShopProvider } from "./shop";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export default function Home() {
  return (
    <ShopProvider>
      <SiteHeader />
      <main id="contenido">
        <Hero />
        <ServiceTicker />
        <Solutions />
        <Monitoring />
        <Reputation />
        <ProductShelf />
        <Faq />
        <VisitBanner />
        <Contact />
      </main>
      <SiteFooter />
    </ShopProvider>
  );
}
