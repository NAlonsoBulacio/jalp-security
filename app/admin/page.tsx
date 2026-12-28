import type { Metadata } from "next";
import { requestRules, type AccessRequest, type CustomerStatus, type RequestField } from "../access-rules";
import { getBusiness } from "../business";
import { getProducts } from "../catalog";
import { formatPrice, matchesSearch, type Product } from "../content";
import { countPending, decisionLabels, getCustomer, searchCustomers, type CustomerRecord } from "../customers";
import { listFeatured, listOrders, statusLabels, type Order, type OrderStatus } from "../orders";
import { asset } from "../ui";
import { changeStatus, isAdmin, login, logout, toggleFeatured } from "./actions";
import { BusinessForm } from "./business-form";
import { ConfirmButton } from "./confirm-button";
import { CustomersPanel } from "./customers-panel";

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

const tabs: [label: string, view?: string][] = [["Pedidos"], ["Usuarios del e-commerce", "clientes"], ["Productos", "productos"], ["Negocio", "negocio"]];

const dateFormat = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });

function Login({ error, back }: { error?: string; back: string }) {
  return (
    <main className="admin admin-login">
      <form action={login} className="contact-form">
        <img src={asset("jalp-logo.png")} alt="JALP Security" width={118} height={60} />
        <h1>Panel de pedidos</h1>
        <input type="hidden" name="volver" value={back} />
        <div className="contact-fields">
          <label className="checkout-wide">
            <span>Tu nombre</span>
            <input name="name" autoComplete="name" maxLength={80} required autoFocus aria-describedby="admin-name-help" />
            <span className="form-note" id="admin-name-help">Queda registrado en las aprobaciones que hagas.</span>
          </label>
          <label className="checkout-wide">
            <span>Contraseña</span>
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
        </div>
        {error && <p className="checkout-error" role="alert">{error}</p>}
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

const customerFilters: [label: string, status?: CustomerStatus][] = [
  ["Todos"], ["Pendientes", "pending"], ["Falta activar", "invited"], ["Activas", "active"], ["Rechazadas", "rejected"], ["Suspendidas", "suspended"],
];

function toRow(customer: CustomerRecord) {
  const { id, name, email, phone, status } = customer;
  const mailFailed = (status === "invited" || status === "active") && !customer.accessMailAt;
  return { id, name, email, phone, status, mailFailed, date: dateFormat.format(customer.createdAt), purchases: customer.orders > 0 ? `${customer.orders} ${customer.orders === 1 ? "pedido" : "pedidos"}, ${formatPrice(customer.spent)} pagado` : "" };
}

function CustomerDetail({ customer }: { customer: CustomerRecord }) {
  const { name, email, phone, profile } = customer;
  const values: Partial<AccessRequest> = { ...profile, email, phone };
  const fields = (Object.keys(requestRules) as RequestField[]).filter((field) => values[field] !== undefined);
  const isRequest = Boolean(profile.dni);
  return (
    <>
      {!isRequest && <p className="form-note">Se registró antes de que existieran las solicitudes, por eso no tiene DNI ni domicilio.</p>}
      <dl className="spec-list">
        {!isRequest && <div><dt>Nombre</dt><dd>{name}</dd></div>}
        {fields.map((field) => <div key={field}><dt>{requestRules[field].label}</dt><dd>{values[field] || "Sin completar"}</dd></div>)}
        <div><dt>{isRequest ? "Fecha de solicitud" : "Fecha de registro"}</dt><dd>{dateFormat.format(customer.createdAt)}</dd></div>
        <div><dt>Última decisión</dt><dd>{customer.decision && customer.decidedAt ? `${decisionLabels[customer.decision]}, ${dateFormat.format(customer.decidedAt)}` : "Todavía no se revisó"}</dd></div>
        {customer.decidedBy && <div><dt>Responsable</dt><dd>{customer.decidedBy}</dd></div>}
      </dl>
    </>
  );
}

async function CustomersView({ query, status, page, id }: { query: string; status?: CustomerStatus; page: number; id?: string }) {
  let found: Awaited<ReturnType<typeof searchCustomers>>;
  try {
    if (id) {
      const customer = await getCustomer(id);
      return (
        <section className="admin-section" aria-label="Detalle del usuario">
          <a className="admin-back" href="/admin?ver=clientes">Volver al listado</a>
          {customer ? <CustomersPanel rows={[toRow(customer)]} detail><CustomerDetail customer={customer} /></CustomersPanel>
            : <p className="body-copy">No encontramos esta cuenta.</p>}
        </section>
      );
    }
    found = await searchCustomers({ query, status, page });
  } catch (error) {
    console.error("[admin] no se pudieron leer los usuarios", error);
    return <p className="checkout-error" role="alert">No pudimos leer los usuarios. Probá de nuevo en unos minutos.</p>;
  }
  const href = (changes: Record<string, string | undefined>) => {
    const params = Object.entries({ ver: "clientes", estado: status, q: query, ...changes }).filter((entry): entry is [string, string] => Boolean(entry[1]));
    return `/admin?${new URLSearchParams(params)}`;
  };
  return (
    <section className="admin-section" aria-labelledby="customers-title">
      <h2 id="customers-title">{status ? customerFilters.find(([, value]) => value === status)?.[0] : "Todos los usuarios"} ({found.total})</h2>
      <nav className="chip-list" aria-label="Filtrar usuarios">
        {customerFilters.map(([label, value]) => (
          <a key={label} className="chip admin-chip" href={href({ estado: value })} aria-current={value === status ? "page" : undefined}>{label}</a>
        ))}
      </nav>
      <form className="catalog-search" action="/admin">
        <input type="hidden" name="ver" value="clientes" />
        {status && <input type="hidden" name="estado" value={status} />}
        <label>
          <span className="sr-only">Buscar usuarios</span>
          <input type="search" name="q" defaultValue={query} placeholder="Buscar por nombre, correo o DNI y apretá Enter" />
        </label>
      </form>
      <CustomersPanel rows={found.customers.map(toRow)}>
        <p className="body-copy">{query ? `No hay usuarios con «${query}».` : status ? "No hay usuarios en este estado." : "Todavía no hay solicitudes."}</p>
      </CustomersPanel>
      {found.pages > 1 && (
        <nav className="pagination" aria-label="Páginas de usuarios">
          {found.page > 1 ? <a className="chip" href={href({ pagina: String(found.page - 1) })}>Anterior</a> : <span />}
          <span>Página {found.page} de {found.pages}</span>
          {found.page < found.pages ? <a className="chip" href={href({ pagina: String(found.page + 1) })}>Siguiente</a> : <span />}
        </nav>
      )}
    </section>
  );
}

const loginErrors: Record<string, string> = { "1": "Contraseña incorrecta.", "2": "Demasiados intentos. Esperá unos minutos y probá de nuevo." };

export default async function AdminPage({ searchParams }: Props) {
  const query = await searchParams;
  if (!(await isAdmin())) {
    const back = new URLSearchParams(Object.entries(query).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
    return <Login error={loginErrors[String(query.error)]} back={String(back)} />;
  }

  const view = tabs.find(([, value]) => value && value === query.ver)?.[1];
  const productsView = view === "productos";
  const status = filters.find(([, value]) => value && value === query.estado)?.[1];
  const orders = view ? [] : await listOrders(status);
  const smartock = Boolean(process.env.SMARTOCK_API_KEY);
  const pending = await countPending();

  return (
    <main className="admin">
      <header className="admin-header">
        <a href="/"><img src={asset("jalp-logo.png")} alt="JALP Security" width={86} height={44} /></a>
        <h1>{tabs.find(([, value]) => value === view)?.[0]}</h1>
        <nav className="admin-tabs" aria-label="Secciones del panel">
          {tabs.map(([label, value]) => (
            <a key={label} href={value ? `/admin?ver=${value}` : "/admin"} aria-current={value === view ? "page" : undefined}>
              {label}{value === "clientes" && pending > 0 && <span className="admin-count" aria-label={`${pending} ${pending === 1 ? "pendiente" : "pendientes"}`}>{pending}</span>}
            </a>
          ))}
        </nav>
        <form action={logout}><button className="button button--outline button--compact" type="submit">Salir</button></form>
      </header>
      {productsView ? <ProductsView query={typeof query.q === "string" ? query.q : ""} page={Number(query.pagina) || 1} />
        : view === "clientes" ? <CustomersView query={typeof query.q === "string" ? query.q.slice(0, 100) : ""} page={Number(query.pagina) || 1}
            status={customerFilters.find(([, value]) => value && value === query.estado)?.[1]} id={typeof query.usuario === "string" ? query.usuario : undefined} />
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
