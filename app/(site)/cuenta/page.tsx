import type { Metadata } from "next";
import { safeReturn } from "../../accounts";
import { formatPrice } from "../../content";
import { currentCustomer } from "../../customers";
import { listCustomerOrders, statusLabels } from "../../orders";
import { ActionLink, SectionLabel } from "../../ui";
import { logout } from "./actions";
import { LoginForm } from "./account-forms";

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
              <h1 id="page-title">Acceso a la tienda</h1>
              <p className="lead">Para consultar productos, ver precios y comprar, necesitás una cuenta aprobada por JALP Security.</p>
            </div>
            <div className="account-grid">
              <LoginForm back={back} />
              <div className="contact-form contact-form--page account-form">
                <h2>Soy cliente nuevo</h2>
                <p className="body-copy">Completá tus datos para que nuestro equipo pueda revisar tu solicitud.</p>
                <ActionLink href={`/cuenta/solicitar?${new URLSearchParams({ volver: back })}`}>Solicitar acceso</ActionLink>
              </div>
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
            {customer.status === "pending" && <p className="lead" role="status">El equipo de JALP Security está revisando tu cuenta. Te avisaremos por correo cuando puedas ingresar a la tienda.</p>}
            {customer.status === "invited" && <p className="lead" role="status">JALP Security aprobó tu cuenta. Para activarla, creá tu contraseña con el enlace que te enviamos por correo. Si no lo encontrás, <a href="/cuenta/recuperar">pedí uno nuevo</a>.</p>}
            {customer.status === "active" && <ActionLink href="/equipos" variant="dark">Ir a la tienda</ActionLink>}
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
              {orders.length === 0 ? <p className="body-copy">Todavía no hiciste pedidos.</p> : (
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
