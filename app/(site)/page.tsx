import { Hero, ServiceTicker } from "../hero";
import { Reputation } from "../reputation";
import { Contact, Faq, Monitoring, Solutions, VisitBanner } from "../services";
import { ProductShelf } from "../shop";

export default function Home() {
  return (
    <>
      <Hero />
      <ServiceTicker />
      <Solutions />
      <Monitoring />
      <Reputation />
      <ProductShelf />
      <Faq />
      <VisitBanner />
      <Contact />
    </>
  );
}
