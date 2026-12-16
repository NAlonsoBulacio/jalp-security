import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatPrice, products } from "../../../content";
import { Animated } from "../../../design-motion";
import { Breadcrumb } from "../../../page-parts";
import { AddToCart, ProductGrid, StockBadge } from "../../../shop";
import { ActionLink, Icon, ResponsiveArtwork, SectionLabel } from "../../../ui";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = products.find((item) => item.id === id);
  return { title: product?.name, description: product?.description };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const product = products.find((item) => item.id === id);
  if (!product) notFound();

  const camera = product.category === "Cámaras";

  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb trail={[["Equipos", "/equipos"], [product.category, "/equipos"]]} current={product.name} />
          <div className="product-detail">
            <div className="product-figure">
              <Animated animation="productFloat">
                <ResponsiveArtwork name={product.artwork} mobile={`${product.artwork}-mobile`} />
              </Animated>
            </div>
            <div className="section-intro">
              <div className="product-meta">
                <SectionLabel>{product.category}</SectionLabel>
                <StockBadge product={product} />
              </div>
              <h1 id="page-title">{product.name.slice(0, -product.emphasis.length)}<em>{product.emphasis}</em></h1>
              <p className="lead">{product.description}</p>
              <p className="product-price">{product.price === null ? "A cotizar" : formatPrice(product.price)}</p>
              <div className="product-buy">
                {product.price !== null && <AddToCart product={product} />}
                <ActionLink href="/contacto" variant="outline">Consultar</ActionLink>
              </div>
              <p className="product-install-note"><Icon name="tool" />¿Preferís que {camera ? "la" : "lo"} instalemos? Consultanos.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="page-section" aria-label="Características e instalación">
        <div className="container product-extra">
          {product.specs && (
            <div>
              <h2>Características</h2>
              <dl className="spec-list">
                {product.specs.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
              </dl>
            </div>
          )}
          <div className="install-card">
            <SectionLabel>Servicio opcional</SectionLabel>
            <h3>Instalación con JALP</h3>
            <p>Te ayudamos a elegir dónde colocar {camera ? "la cámara" : "el equipo"} y a coordinar la instalación si la necesitás.</p>
            <ActionLink href="/contacto" variant="outline">Consultar instalación</ActionLink>
          </div>
        </div>
      </section>
      <section className="page-section page-section--bone related" aria-labelledby="related-title">
        <div className="container">
          <div className="related-header">
            <h2 id="related-title">Otros equipos de la tienda</h2>
            <ActionLink href="/equipos" variant="outline">Ver catálogo</ActionLink>
          </div>
          <ProductGrid items={products.filter((item) => item.id !== product.id)} />
        </div>
      </section>
    </div>
  );
}
