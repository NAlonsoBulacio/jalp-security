"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { emailDraft, formatPrice, products, type Product } from "./content";
import { Animated } from "./design-motion";
import { ActionLink, Icon, ResponsiveArtwork, SectionLabel } from "./ui";

type Cart = Record<string, number>;
type Shop = {
  count: number;
  add: (product: Product) => void;
  showCart: () => void;
};

const ShopContext = createContext<Shop | null>(null);
const cartKey = "jalp-cart";

function useShop() {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("ShopProvider is required");
  return shop;
}

function readCart(): Cart {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(cartKey) ?? "{}");
    if (!saved || typeof saved !== "object") return {};
    const cart = Object.fromEntries(Object.entries(saved).filter(([id, quantity]) => (
      products.some((product) => product.id === id && product.price !== null)
      && Number.isSafeInteger(quantity) && quantity > 0
    )));
    return cart;
  } catch {
    return {};
  }
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>({});
  const [ready, setReady] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setCart(readCart());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    } catch {
      // The cart still works for the current visit when storage is unavailable.
    }
  }, [cart, ready]);

  const lines = products.filter((product) => cart[product.id] > 0 && product.price !== null);
  const count = lines.reduce((sum, product) => sum + cart[product.id], 0);
  const total = lines.reduce((sum, product) => sum + (product.price ?? 0) * cart[product.id], 0);

  function changeQuantity(id: string, amount: number) {
    setCart((current) => {
      const next = { ...current };
      const quantity = (next[id] ?? 0) + amount;
      if (quantity > 0) next[id] = quantity;
      else delete next[id];
      return next;
    });
  }

  function add(product: Product) {
    if (product.price === null) return;
    changeQuantity(product.id, 1);
    setAnnouncement(`${product.name} se agregó al carrito.`);
  }

  const message = ["Hola, quisiera consultar por estos equipos:", ...lines.map((product) => (
    `${cart[product.id]} × ${product.name}`
  ))].join("\n");

  return (
    <ShopContext.Provider value={{ count, add, showCart: () => dialog.current?.showModal() }}>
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
              {lines.map((product) => (
                <li key={product.id}>
                  <div>
                    <strong>{product.name}</strong>
                    <span>{formatPrice(product.price ?? 0)}</span>
                  </div>
                  <div className="cart-quantity">
                    <button type="button" aria-label={`Quitar una unidad de ${product.name}`} onClick={() => changeQuantity(product.id, -1)}>−</button>
                    <span>{cart[product.id]}</span>
                    <button type="button" aria-label={`Agregar una unidad de ${product.name}`} onClick={() => changeQuantity(product.id, 1)}>+</button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="cart-total"><strong>Subtotal</strong><strong>{formatPrice(total)}</strong></p>
            <ActionLink href={emailDraft("Consulta por equipos JALP Security", message)} variant="dark">Consultar por estos equipos</ActionLink>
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
  const { count, showCart } = useShop();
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
  const href = `/equipos/${product.id}`;
  return (
    <article className="product-card">
      <div className="product-visual">
        <Animated animation={float ? "productFloat" : "productFloatReverse"} className="product-drawing">
          <ResponsiveArtwork name={product.artwork} mobile={`${product.artwork}-mobile`} />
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

const categories = ["Todos", ...new Set(products.map((product) => product.category))];

export function Catalog() {
  const [category, setCategory] = useState(categories[0]);
  const items = category === categories[0] ? products : products.filter((product) => product.category === category);
  return (
    <>
      <div className="catalog-toolbar">
        <div className="chip-list" role="group" aria-label="Filtrar por categoría">
          {categories.map((item) => (
            <button key={item} type="button" className="chip" aria-pressed={item === category} onClick={() => setCategory(item)}>
              {item}
            </button>
          ))}
        </div>
        <p role="status">{items.length} {items.length === 1 ? "equipo" : "equipos"}</p>
      </div>
      <ProductGrid items={items} />
    </>
  );
}

export function ProductShelf() {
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
        <ProductGrid items={products} detail={false} />
      </div>
    </section>
  );
}
