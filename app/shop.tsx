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
            <ActionLink href="#equipos" variant="outline" onClick={() => dialog.current?.close()}>Ver equipos</ActionLink>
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

export function ProductShelf() {
  const { add, showCart } = useShop();
  const [selected, setSelected] = useState<Product | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  function viewProduct(product: Product) {
    setSelected(product);
    dialog.current?.showModal();
  }

  return (
    <section className="section section--bone equipment" id="equipos" aria-labelledby="equipment-title">
      <div className="container">
        <div className="wide-section-header">
          <div className="section-intro">
            <SectionLabel>Equipos</SectionLabel>
            <h2 id="equipment-title">Equipos seleccionados, con <em>instalación opcional.</em></h2>
          </div>
          <ActionLink href="#catalogo" variant="outline">Ver la tienda</ActionLink>
        </div>
        <div className="product-shelf" id="catalogo">
          {products.map((product, index) => (
            <article className="product-card" key={product.id}>
              <div className="product-visual">
                <Animated animation={index % 2 === 0 ? "productFloat" : "productFloatReverse"} className="product-drawing">
                  <ResponsiveArtwork name={product.artwork} mobile={`${product.artwork}-mobile`} />
                </Animated>
                <span className="product-stock">
                  <Icon name={product.price === null ? "order-dot" : "stock-dot"} />
                  {product.price === null ? "A pedido" : "En stock"}
                </span>
              </div>
              <div className="product-info">
                <p>{product.category}</p>
                <h3><button type="button" className="product-name" onClick={() => viewProduct(product)} aria-haspopup="dialog">{product.name}</button></h3>
              </div>
              <div className="product-purchase">
                <strong>{product.price === null ? "A cotizar" : formatPrice(product.price)}</strong>
                {product.price === null ? (
                  <ActionLink href="#contacto" variant="outline" arrow={false} className="button--compact">Consultar</ActionLink>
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
            </article>
          ))}
        </div>
      </div>
      <dialog ref={dialog} className="shop-dialog" aria-labelledby="product-title">
        <div className="dialog-heading">
          <h2 id="product-title">{selected?.name ?? "Equipo"}</h2>
          <CloseDialog onClose={() => dialog.current?.close()} />
        </div>
        {selected && (
          <>
            <div className="product-visual dialog-product-visual">
              <ResponsiveArtwork name={selected.artwork} mobile={`${selected.artwork}-mobile`} />
            </div>
            <p className="body-copy">{selected.description}</p>
            <p className="dialog-price"><strong>{selected.price === null ? "A cotizar" : formatPrice(selected.price)}</strong></p>
            <div className="dialog-actions">
              {selected.price !== null && (
                <button
                  className="button button--dark"
                  type="button"
                  onClick={() => { add(selected); dialog.current?.close(); showCart(); }}
                >
                  <Icon name="plus" /> Agregar al carrito
                </button>
              )}
              <ActionLink href="#contacto" variant="outline" onClick={() => dialog.current?.close()}>Consultar</ActionLink>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
