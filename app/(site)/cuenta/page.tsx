import type { Metadata } from "next";
import { safeReturn } from "../../accounts";
import { formatPrice } from "../../content";
import { currentCustomer } from "../../customers";
import { listCustomerOrders, statusLabels } from "../../orders";
import { SectionLabel } from "../../ui";
import { logout } from "./actions";
import { LoginForm, RegisterForm } from "./account-forms";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const dateFormat = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });

export default async function AccountPage({ searchParams }: Props) {
  const query = await searchParams;
  const customer = await currentCustomer();
  const back = safeReturn(query.volver);

  if (!customer) {
    return (
      <div className="interior">
        <section className="page-intro" aria-labelledby="page-title">
          <div className="container">
            <div className="section-intro">
              <SectionLabel>Tienda JALP</SectionLabel>
              <h1 id="page-title">{back === "/checkout" ? "Ingresá para finalizar tu compra" : "Mi cuenta"}</h1>
              {back === "/checkout" && <p className="lead">Para comprar necesitás una cuenta: así seguís tus pedidos y te avisamos cada novedad por correo. Tu carrito queda guardado.</p>}
            </div>
            <div className="account-grid">
              <LoginForm back={back} />
              <RegisterForm back={back} />
            </div>
          </div>
        </section>
      </div>
    );
  }

  const orders = await listCustomerOrders(customer.id);
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <div className="section-intro">
            <SectionLabel>Mi cuenta</SectionLabel>
            <h1 id="page-title">Hola, {customer.name.split(" ")[0]}</h1>
          </div>
          <div className="account-grid">
            <div className="checkout-summary">
              <h2>Tus datos</h2>
              <dl className="spec-list">
                <div><dt>Nombre</dt><dd>{customer.name}</dd></div>
                <div><dt>Correo</dt><dd>{customer.email}</dd></div>
                <div><dt>Teléfono</dt><dd>{customer.phone}</dd></div>
              </dl>
              <form action={logout}><button className="button button--outline" type="submit">Cerrar sesión</button></form>
            </div>
            <div className="checkout-summary">
              <h2>Tus pedidos</h2>
              {orders.length === 0 ? <p className="body-copy">Todavía no hiciste pedidos. <a href="/equipos">Ver equipos</a>.</p> : (
                <ul className="cart-lines">
                  {orders.map((order) => (
                    <li key={order.id}>
                      <div>
                        <strong><a href={`/pedido/${order.id}`}>Pedido #{order.number}</a></strong>
                        <span>{dateFormat.format(order.createdAt)} · {statusLabels[order.status]}</span>
                      </div>
                      <strong>{formatPrice(order.total)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
