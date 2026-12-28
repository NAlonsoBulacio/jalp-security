"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { formatPrice, matchesSearch, type Product } from "./content";
import { Animated } from "./design-motion";
import { ActionLink, Icon, ResponsiveArtwork, SectionLabel } from "./ui";

export type CartLine = { id: string; name: string; price: number; quantity: number };
type Cart = Record<string, CartLine>;
type Shop = {
  /** False without access to the store: there is no cart to show. */
  enabled: boolean;
  ready: boolean;
  lines: CartLine[];
  count: number;
  total: number;
  add: (product: Product) => void;
  clear: () => void;
  showCart: () => void;
};

const ShopContext = createContext<Shop | null>(null);

export function useShop() {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("ShopProvider is required");
  return shop;
}

function readCart(cartKey: string): Cart {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(cartKey) ?? "{}");
    if (!saved || typeof saved !== "object") return {};
    // Prices here are only for display: the checkout prices the cart again with the catalog.
    return Object.fromEntries(Object.entries(saved).filter(([id, line]) => (
      line && typeof line === "object" && line.id === id && typeof line.name === "string"
      && typeof line.price === "number" && Number.isSafeInteger(line.quantity) && line.quantity > 0
    )));
  } catch {
    return {};
  }
}

/** `owner` is the customer with access to the store. Each one has their own cart in the browser, so whoever signs in next doesn't see it. */
export function ShopProvider({ owner, children }: { owner?: string; children: ReactNode }) {
  const cartKey = `jalp-cart-${owner}`;
  const [cart, setCart] = useState<Cart>({});
  const [ready, setReady] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!owner) return;
    setCart(readCart(cartKey));
    setReady(true);
  }, [owner, cartKey]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    } catch {
      // The cart still works for the current visit when storage is unavailable.
    }
  }, [cart, cartKey, ready]);

  const lines = Object.values(cart);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

  function changeQuantity(line: Omit<CartLine, "quantity">, amount: number) {
    setCart((current) => {
      const next = { ...current };
      const quantity = Math.min(99, (next[line.id]?.quantity ?? 0) + amount); // The checkout accepts up to 99.
      if (quantity > 0) next[line.id] = { ...line, quantity };
      else delete next[line.id];
      return next;
    });
  }

  function add(product: Product) {
    if (product.price === null) return;
    changeQuantity({ id: product.id, name: product.name, price: product.price }, 1);
    setAnnouncement(`${product.name} se agregó al carrito.`);
  }

  return (
    <ShopContext.Provider value={{ enabled: Boolean(owner), ready, lines, count, total, add, clear: () => setCart({}), showCart: () => dialog.current?.showModal() }}>
      {children}
      <span className="sr-only" role="status">{announcement}</span>
      <dialog ref={dialog} className="shop-dialog" aria-labelledby="cart-title">
        <div className="dialog-heading">
          <h2 id="cart-title">Tu carrito</h2>
          <CloseDialog onClose={() => dialog.current?.close()} />
        </div>
        {lines.length > 0 ? (
          <>
            <ul className="cart-lines">
              {lines.map((line) => (
                <li key={line.id}>
                  <div>
                    <strong>{line.name}</strong>
                    <span>{formatPrice(line.price)}</span>
                  </div>
                  <div className="cart-quantity">
                    <button type="button" aria-label={`Quitar una unidad de ${line.name}`} onClick={() => changeQuantity(line, -1)}>−</button>
                    <span>{line.quantity}</span>
                    <button type="button" aria-label={`Agregar una unidad de ${line.name}`} onClick={() => changeQuantity(line, 1)}>+</button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="cart-total"><strong>Subtotal</strong><strong>{formatPrice(total)}</strong></p>
            <ActionLink href="/checkout" variant="dark">Finalizar compra</ActionLink>
          </>
        ) : (
          <>
            <p className="body-copy">Todavía no agregaste equipos.</p>
            <ActionLink href="/equipos" variant="outline">Ver equipos</ActionLink>
          </>
        )}
      </dialog>
    </ShopContext.Provider>
  );
}

function CloseDialog({ onClose }: { onClose: () => void }) {
  return (
    <button className="circle-button circle-button--dark dialog-close" type="button" onClick={onClose} aria-label="Cerrar">
      <Icon name="close" />
    </button>
  );
}

export function CartButton({ onOpen }: { onOpen?: () => void }) {
  const { enabled, count, showCart } = useShop();
  if (!enabled) return null;
  return (
    <button
      className="circle-button cart-button"
      type="button"
      aria-label={count ? `Abrir carrito, ${count} ${count === 1 ? "equipo" : "equipos"}` : "Abrir carrito"}
      aria-haspopup="dialog"
      onClick={() => { onOpen?.(); showCart(); }}
    >
      <Icon name="shopping-bag" />
      {count > 0 && <span className="cart-count" aria-hidden="true">{count}</span>}
    </button>
  );
}

export function ProductImage({ product }: { product: Product }) {
  if (product.image) return <img className="product-photo" src={product.image} alt="" loading="lazy" />;
  const artwork = product.artwork ?? "alarm-kit";
  return <ResponsiveArtwork name={artwork} mobile={`${artwork}-mobile`} />;
}

export function StockBadge({ product }: { product: Product }) {
  return (
    <span className="product-stock">
      <Icon name={product.price === null ? "order-dot" : "stock-dot"} />
      {product.price === null ? "A pedido" : "En stock"}
    </span>
  );
}

export function AddToCart({ product }: { product: Product }) {
  const { add } = useShop();
  return (
    <button className="button button--amber" type="button" onClick={() => add(product)}>
      Agregar al carrito <Icon name="arrow-dark" />
    </button>
  );
}

function ProductCard({ product, float, detail }: { product: Product; float: boolean; detail: boolean }) {
  const { add } = useShop();
  const href = `/equipos/${encodeURIComponent(product.id)}`;
  return (
    <article className="product-card">
      <div className="product-visual">
        <Animated animation={float ? "productFloat" : "productFloatReverse"} className="product-drawing">
          <ProductImage product={product} />
        </Animated>
        <StockBadge product={product} />
      </div>
      <div className="product-info">
        <p>{product.category}</p>
        <h3><a className="product-name" href={href}>{product.name}</a></h3>
      </div>
      <div className="product-purchase">
        <strong>{product.price === null ? "A cotizar" : formatPrice(product.price)}</strong>
        {product.price === null ? (
          <ActionLink href="/contacto" variant="outline" arrow={false} className="button--compact">Consultar</ActionLink>
        ) : (
          <button
            className="button button--dark button--compact"
            type="button"
            onClick={() => add(product)}
            aria-label={`Agregar ${product.name} al carrito`}
          >
            <Icon name="plus" /> Agregar
          </button>
        )}
      </div>
      {detail && (
        <a className="card-link product-detail-link" href={href} aria-label={`Ver detalle de ${product.name}`}>
          Ver detalle <Icon name="arrow-small" />
        </a>
      )}
    </article>
  );
}

export function ProductGrid({ items, detail = true }: { items: Product[]; detail?: boolean }) {
  return (
    <div className="product-shelf">
      {items.map((product, index) => <ProductCard key={product.id} product={product} float={index % 2 === 0} detail={detail} />)}
    </div>
  );
}

const pageSize = 24;

export function Catalog({ products }: { products: Product[] }) {
  const categories = ["Todos", ...new Set(products.map((product) => product.category))];
  const [category, setCategory] = useState(categories[0]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const top = useRef<HTMLLabelElement>(null);
  const items = products.filter((product) => (
    (category === categories[0] || product.category === category) && matchesSearch(product.name, query)
  ));
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pages);
  function goTo(next: number) {
    setPage(next);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <>
      <label className="catalog-search" ref={top}>
        <span className="sr-only">Buscar equipos</span>
        <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Buscar equipos por nombre" />
      </label>
      <div className="catalog-toolbar">
        <div className="chip-list" role="group" aria-label="Filtrar por categoría">
          {categories.map((item) => (
            <button key={item} type="button" className="chip" aria-pressed={item === category} onClick={() => { setCategory(item); setPage(1); }}>
              {item}
            </button>
          ))}
        </div>
        <p role="status">{items.length} {items.length === 1 ? "equipo" : "equipos"}</p>
      </div>
      {items.length > 0 ? <ProductGrid items={items.slice((current - 1) * pageSize, current * pageSize)} /> : <p className="body-copy">No encontramos equipos con «{query}». <a href="/contacto">Consultanos</a>.</p>}
      {pages > 1 && (
        <nav className="pagination" aria-label="Páginas del catálogo">
          <button type="button" className="chip" disabled={current === 1} onClick={() => goTo(current - 1)}>Anterior</button>
          <span>Página {current} de {pages}</span>
          <button type="button" className="chip" disabled={current === pages} onClick={() => goTo(current + 1)}>Siguiente</button>
        </nav>
      )}
    </>
  );
}

/** Without `products`, for visitors without access to the store, it says how to get in. */
export function ProductShelf({ products }: { products?: Product[] }) {
  return (
    <section className="section section--bone equipment" id="equipos" aria-labelledby="equipment-title">
      <div className="container">
        <div className="wide-section-header">
          <div className="section-intro">
            <SectionLabel>Equipos</SectionLabel>
            <h2 id="equipment-title">Equipos seleccionados, con <em>instalación opcional.</em></h2>
          </div>
          <ActionLink href="/equipos" variant="outline">Ver la tienda</ActionLink>
        </div>
        {products ? <ProductGrid items={products} detail={false} />
          : <p className="body-copy">Para consultar productos, ver precios y comprar, necesitás una cuenta aprobada por JALP Security.</p>}
      </div>
    </section>
  );
}
