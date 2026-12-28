import type { Metadata } from "next";
import { getProducts } from "../../catalog";
import { requireStoreCustomer } from "../../customers";
import { Breadcrumb, CtaBanner } from "../../page-parts";
import { Catalog } from "../../shop";
import { ActionLink, SectionLabel } from "../../ui";

export const metadata: Metadata = { title: "Equipos de seguridad" };

export default async function CatalogPage() {
  await requireStoreCustomer("/equipos");
  return (
    <div className="interior">
      <section className="page-intro page-intro--catalog" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb current="Equipos" />
          <div className="catalog-intro">
            <div className="section-intro">
              <SectionLabel>Tienda JALP</SectionLabel>
              <h1 id="page-title">Equipos de seguridad <em>con instalación opcional.</em></h1>
              <p className="lead">Elegí equipos para tu casa, comercio o edificio. Si necesitás ayuda, te asesoramos antes de comprar.</p>
            </div>
            <ActionLink href="/contacto" variant="outline">Consultar por equipos</ActionLink>
          </div>
          <Catalog products={await getProducts()} />
        </div>
      </section>
      <CtaBanner
        title="¿Querés que instalemos tu equipo?"
        text="La instalación es opcional. Consultanos para confirmar la compatibilidad y coordinar el trabajo."
        action="Consultar instalación"
      />
    </div>
  );
}
