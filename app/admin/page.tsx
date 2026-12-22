import type { Metadata } from "next";
import { getBusiness } from "../business";
import { getProducts } from "../catalog";
import { formatPrice, matchesSearch, type Product } from "../content";
import { listCustomers } from "../customers";
import { listFeatured, listOrders, statusLabels, type Order, type OrderStatus } from "../orders";
import { asset } from "../ui";
import { changeStatus, isAdmin, login, logout, toggleFeatured } from "./actions";
import { BusinessForm } from "./business-form";
import { ConfirmButton } from "./confirm-button";

export const metadata: Metadata = { title: "Panel de pedidos", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const filters: [label: string, status?: OrderStatus][] = [
  ["Todos"],
  ["Transferencias a aprobar", "pending_transfer"],
  ["Pagados", "paid"],
  ["Esperando pago", "pending_payment"],
  ["Entregados", "shipped"],
  ["Cancelados", "cancelled"],
];

const tabs: [label: string, view?: string][] = [["Pedidos"], ["Clientes", "clientes"], ["Productos", "productos"], ["Negocio", "negocio"]];

const dateFormat = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });

function Login({ error }: { error: boolean }) {
  return (
    <main className="admin admin-login">
      <form action={login} className="contact-form">
        <img src={asset("jalp-logo.png")} alt="JALP Security" width={118} height={60} />
        <h1>Panel de pedidos</h1>
        <div className="contact-fields">
          <label className="checkout-wide">
            <span>Contraseña</span>
            <input name="password" type="password" autoComplete="current-password" required autoFocus />
          </label>
        </div>
        {error && <p className="checkout-error" role="alert">Contraseña incorrecta.</p>}
        <button className="button button--dark" type="submit">Entrar</button>
      </form>
    </main>
  );
}

function OrderActions({ order, smartock }: { order: Order; smartock: boolean }) {
  const pickup = order.delivery === "retiro";
  return (
    <form action={changeStatus} className="admin-actions">
      <input type="hidden" name="id" value={order.id} />
      {order.status === "pending_transfer" && (
        <ConfirmButton name="action" value="approve" className="button button--amber button--compact"
          question={`¿Confirmás que se acreditó la transferencia de ${formatPrice(order.total)} del pedido #${order.number}? Se le avisa al cliente por correo.`}>
          Aprobar pago
        </ConfirmButton>
      )}
      {order.status === "paid" && (
        <ConfirmButton name="action" value="deliver" className="button button--dark button--compact"
          question={`¿Marcar el pedido #${order.number} como ${pickup ? "listo para retirar" : "enviado"}? Se le avisa al cliente por correo.`}>
          {pickup ? "Listo para retirar" : "Marcar enviado"}
        </ConfirmButton>
      )}
      {smartock && !order.smartockOrder && ["paid", "shipped"].includes(order.status) && (
        <button className="button button--outline button--compact" type="submit" name="action" value="smartock">Registrar venta en Smartock</button>
      )}
      {["pending_transfer", "pending_payment", "paid"].includes(order.status) && (
        <ConfirmButton name="action" value="cancel" className="button button--outline button--compact"
          question={`¿Cancelar el pedido #${order.number}? Se le avisa al cliente por correo.${order.status === "paid" ? ` La devolución del dinero se hace aparte.${order.smartockOrder ? " El stock vuelve a Smartock." : ""}` : ""}`}>
          Cancelar
        </ConfirmButton>
      )}
    </form>
  );
}

function ProductRows({ products, featured }: { products: Product[]; featured: boolean }) {
  return (
    <ul className="admin-products">
      {products.map((product) => (
        <li key={product.id}>
          <div>
            <strong>{product.name}</strong>
            <span>
              {product.category} · {product.price === null ? "A cotizar" : formatPrice(product.price)}
              {product.stock !== undefined && ` · Stock ${product.stock}`}
            </span>
          </div>
          <form action={toggleFeatured}>
            <input type="hidden" name="id" value={product.id} />
            <input type="hidden" name="featured" value={featured ? "0" : "1"} />
            <button className={`button button--compact ${featured ? "button--outline" : "button--dark"}`} type="submit" aria-label={`${featured ? "Quitar de destacados" : "Destacar"}: ${product.name}`}>
              {featured ? "Quitar" : "Destacar"}
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}

const pageSize = 50;

async function ProductsView({ query, page }: { query: string; page: number }) {
  let products: Product[];
  try {
    products = await getProducts();
  } catch (error) {
    console.error("[admin] no se pudieron leer los productos", error);
    return <p className="checkout-error" role="alert">No pudimos leer los productos de Smartock. Probá de nuevo en unos minutos.</p>;
  }
  const featuredIds = await listFeatured();
  const featured = featuredIds.flatMap((id) => products.find((product) => product.id === id) ?? []);
  const results = products.filter((product) => !featuredIds.includes(product.id) && matchesSearch(product.name, query));
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  const current = Math.min(Math.max(1, page), pages);
  const pageHref = (next: number) => `/admin?${new URLSearchParams({ ver: "productos", ...(query && { q: query }), pagina: String(next) })}`;
  return (
    <>
      <section className="admin-section" aria-labelledby="featured-title">
        <h2 id="featured-title">Destacados en la home ({featured.length})</h2>
        <p className="form-note">Aparecen en la home en el orden en que los destacaste. Lo ideal son 4. Si no hay ninguno, la home muestra los primeros equipos del catálogo.</p>
        {featured.length > 0 ? <ProductRows products={featured} featured /> : <p className="body-copy">Todavía no destacaste productos.</p>}
      </section>
      <section className="admin-section" aria-labelledby="catalog-title">
        <h2 id="catalog-title">Catálogo de Smartock ({products.length})</h2>
        <form className="catalog-search" action="/admin">
          <input type="hidden" name="ver" value="productos" />
          <label>
            <span className="sr-only">Buscar productos</span>
            <input type="search" name="q" defaultValue={query} placeholder="Buscar por nombre o dirección y apretá Enter" />
          </label>
        </form>
        {results.length > 0 ? <ProductRows products={results.slice((current - 1) * pageSize, current * pageSize)} featured={false} /> : <p className="body-copy">No hay productos con «{query}».</p>}
        {pages > 1 && (
          <nav className="pagination" aria-label="Páginas de productos">
            {current > 1 ? <a className="chip" href={pageHref(current - 1)}>Anterior</a> : <span />}
            <span>Página {current} de {pages}</span>
            {current < pages ? <a className="chip" href={pageHref(current + 1)}>Siguiente</a> : <span />}
          </nav>
        )}
      </section>
    </>
  );
}

async function CustomersView({ query }: { query: string }) {
  const customers = await listCustomers();
  const results = customers.filter((customer) => matchesSearch(`${customer.name} ${customer.email} ${customer.phone}`, query));
  return (
    <section className="admin-section" aria-labelledby="customers-title">
      <h2 id="customers-title">Clientes registrados ({customers.length})</h2>
      <form className="catalog-search" action="/admin">
        <input type="hidden" name="ver" value="clientes" />
        <label>
          <span className="sr-only">Buscar clientes</span>
          <input type="search" name="q" defaultValue={query} placeholder="Buscar por nombre, correo o teléfono y apretá Enter" />
        </label>
      </form>
      {results.length === 0 ? <p className="body-copy">{query ? `No hay clientes con «${query}».` : "Todavía no se registró nadie."}</p> : (
        <ul className="admin-products">
          {results.map((customer) => (
            <li key={customer.id}>
              <div>
                <strong>{customer.name}</strong>
                <span>
                  <a href={`mailto:${customer.email}`}>{customer.email}</a> · <a href={`tel:${customer.phone}`}>{customer.phone}</a> · Alta {dateFormat.format(customer.createdAt)}
                </span>
              </div>
              <span>{customer.orders} {customer.orders === 1 ? "pedido" : "pedidos"} · {formatPrice(customer.spent)} pagado</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function AdminPage({ searchParams }: Props) {
  const query = await searchParams;
  if (!(await isAdmin())) return <Login error={query.error === "1"} />;

  const view = tabs.find(([, value]) => value && value === query.ver)?.[1];
  const productsView = view === "productos";
  const status = filters.find(([, value]) => value && value === query.estado)?.[1];
  const orders = view ? [] : await listOrders(status);
  const smartock = Boolean(process.env.SMARTOCK_API_KEY);

  return (
    <main className="admin">
      <header className="admin-header">
        <a href="/"><img src={asset("jalp-logo.png")} alt="JALP Security" width={86} height={44} /></a>
        <h1>{tabs.find(([, value]) => value === view)?.[0]}</h1>
        <nav className="admin-tabs" aria-label="Secciones del panel">
          {tabs.map(([label, value]) => (
            <a key={label} href={value ? `/admin?ver=${value}` : "/admin"} aria-current={value === view ? "page" : undefined}>{label}</a>
          ))}
        </nav>
        <form action={logout}><button className="button button--outline button--compact" type="submit">Salir</button></form>
      </header>
      {productsView ? <ProductsView query={typeof query.q === "string" ? query.q : ""} page={Number(query.pagina) || 1} />
        : view === "clientes" ? <CustomersView query={typeof query.q === "string" ? query.q : ""} />
        : view === "negocio" ? <BusinessForm business={await getBusiness()} /> : <>
      <nav className="chip-list" aria-label="Filtrar pedidos">
        {filters.map(([label, value]) => (
          <a key={label} className="chip admin-chip" href={value ? `/admin?estado=${value}` : "/admin"} aria-current={value === status ? "page" : undefined}>{label}</a>
        ))}
      </nav>
      {orders.length === 0 ? <p className="body-copy">No hay pedidos.</p> : (
        <ul className="admin-orders">
          {orders.map((order) => (
            <li key={order.id}>
              <details>
                <summary>
                  <strong>#{order.number}</strong>
                  <span>{dateFormat.format(order.createdAt)}</span>
                  <span>{order.name}</span>
                  <span>{order.paymentMethod === "transfer" ? "Transferencia" : "Mercado Pago"}</span>
                  <strong>{formatPrice(order.total)}</strong>
                  <span className={`admin-status admin-status--${order.status}`}>{statusLabels[order.status]}</span>
                </summary>
                <div className="admin-order">
                  <dl className="spec-list">
                    <div><dt>Correo</dt><dd><a href={`mailto:${order.email}`}>{order.email}</a></dd></div>
                    <div><dt>Teléfono</dt><dd><a href={`tel:${order.phone}`}>{order.phone}</a></dd></div>
                    <div><dt>Entrega</dt><dd>{order.delivery === "envio" ? `Envío: ${order.address}` : "Retiro en el local"}</dd></div>
                    {order.paymentId && <div><dt>Pago Mercado Pago</dt><dd>{order.paymentId}</dd></div>}
                    {smartock && ["paid", "shipped"].includes(order.status) && (
                      <div><dt>Smartock</dt><dd>{order.smartockOrder ? `Pedido ${order.smartockOrder}` : "Venta no registrada todavía"}</dd></div>
                    )}
                    {order.notes && <div><dt>Notas</dt><dd>{order.notes}</dd></div>}
                  </dl>
                  <ul className="cart-lines">
                    {order.items.map((item) => (
                      <li key={item.id}>
                        <div><strong>{item.name}</strong><span>{item.quantity} × {formatPrice(item.price)}</span></div>
                        <strong>{formatPrice(item.price * item.quantity)}</strong>
                      </li>
                    ))}
                  </ul>
                  <OrderActions order={order} smartock={smartock} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      </>}
    </main>
  );
}
