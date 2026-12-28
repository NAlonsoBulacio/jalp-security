import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProduct, getProducts } from "../../../catalog";
import { formatPrice } from "../../../content";
import { requireStoreCustomer, storeCustomer } from "../../../customers";
import { Animated } from "../../../design-motion";
import { Breadcrumb } from "../../../page-parts";
import { AddToCart, ProductGrid, ProductImage, StockBadge } from "../../../shop";
import { ActionLink, Icon, SectionLabel } from "../../../ui";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // Runs apart from the page: without this check, the name would leak in the title.
  if (!(await storeCustomer())) return {};
  const { id } = await params;
  const product = await getProduct(id);
  return { title: product?.name, description: product?.description };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  await requireStoreCustomer(`/equipos/${id}`);
  const product = await getProduct(id);
  if (!product) notFound();
  const products = await getProducts();
  const related = [
    ...products.filter((item) => item.id !== product.id && item.category === product.category),
    ...products.filter((item) => item.category !== product.category),
  ].slice(0, 3);

  const camera = product.category === "Cámaras";

  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb trail={[["Equipos", "/equipos"], [product.category, "/equipos"]]} current={product.name} />
          <div className="product-detail">
            <div className="product-figure">
              <Animated animation="productFloat">
                <ProductImage product={product} />
              </Animated>
            </div>
            <div className="section-intro">
              <div className="product-meta">
                <SectionLabel>{product.category}</SectionLabel>
                <StockBadge product={product} />
              </div>
              <h1 id="page-title">{product.name.slice(0, -product.emphasis.length)}<em>{product.emphasis}</em></h1>
              {product.description && <p className="lead">{product.description}</p>}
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
          <ProductGrid items={related} />
        </div>
      </section>
    </div>
  );
}
