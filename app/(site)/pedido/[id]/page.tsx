import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getContact, getTransferDetails } from "../../../business";
import { formatPrice } from "../../../content";
import { currentCustomer } from "../../../customers";
import { getOrder, statusLabels, type Order } from "../../../orders";
import { syncOrderPayment } from "../../../payments";
import { ActionLink, Icon, SectionLabel } from "../../../ui";
import { retryPayment } from "../../checkout/actions";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false } };

function headline(order: Order, failed: boolean) {
  switch (order.status) {
    case "pending_payment": return failed ? "El pago no se completó" : "Tu pago se está procesando";
    case "pending_transfer": return "Recibimos tu pedido";
    case "paid": return "¡Gracias por tu compra!";
    case "shipped": return order.delivery === "envio" ? "Tu pedido está en camino" : "Tu pedido está listo";
    case "cancelled": return "Pedido cancelado";
  }
}

export default async function OrderPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  let order = await getOrder(id);
  // Don't wait for the webhook: an unpaid order asks Mercado Pago whether it was paid. Before the session check, so a customer who comes back signed out still gets their payment recorded.
  if (order?.status === "pending_payment") {
    await syncOrderPayment(order.id).catch((error) => console.error("[mercadopago]", error));
    order = (await getOrder(id)) ?? order;
  }
  const customer = await currentCustomer();
  if (!customer) redirect(`/cuenta?volver=${encodeURIComponent(`/pedido/${id}`)}`);
  if (!order || order.customerId !== customer.id) notFound();
  const [contact, transferDetails] = await Promise.all([getContact(), getTransferDetails()]);
  const failed = query.status === "rejected" || query.collection_status === "rejected";
  const whatsapp = `${contact.whatsapp}?text=${encodeURIComponent(`Hola, envío el comprobante del pedido #${order.number}.`)}`;

  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <div className="order-page">
          <div className="section-intro">
            <SectionLabel>Pedido #{order.number} · {statusLabels[order.status]}</SectionLabel>
            <h1 id="page-title">{headline(order, failed)}</h1>
            {order.status === "pending_transfer" && (
              <p className="lead">Transferí <strong>{formatPrice(order.total)}</strong> a la cuenta de abajo y envianos el comprobante. Confirmamos el pedido cuando se acredite el pago.</p>
            )}
            {order.status === "pending_payment" && (
              <p className="lead">{failed ? "Podés intentarlo de nuevo con otro medio de pago." : "Si ya pagaste, en unos minutos se confirma y te avisamos por correo."}</p>
            )}
            {order.status === "paid" && (
              <p className="lead">Te enviamos la confirmación a {order.email}. {order.delivery === "envio" ? "Te contactamos para coordinar el envío." : "Te avisamos cuando esté listo para retirar."}</p>
            )}
            {order.status === "cancelled" && <p className="lead">Si tenés dudas sobre este pedido, escribinos a {contact.email}.</p>}
          </div>

          {order.status === "pending_transfer" && (
            <div className="install-card order-transfer">
              <h2>Datos para transferir</h2>
              <dl className="spec-list">
                {transferDetails.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                <div><dt>Importe</dt><dd>{formatPrice(order.total)}</dd></div>
              </dl>
              <div className="product-buy">
                <ActionLink href={whatsapp} variant="dark">Enviar comprobante por WhatsApp</ActionLink>
                <ActionLink href={`mailto:${contact.email}?subject=${encodeURIComponent(`Comprobante pedido #${order.number}`)}`} variant="outline">Por correo</ActionLink>
              </div>
            </div>
          )}

          {order.status === "pending_payment" && customer.status === "active" && (
            <form action={retryPayment.bind(null, order.id)}>
              {query.pago === "error" && <p className="checkout-error" role="alert">Mercado Pago no respondió. Probá de nuevo en unos minutos.</p>}
              <button className="button button--amber" type="submit">Pagar con Mercado Pago <Icon name="arrow-dark" /></button>
            </form>
          )}

          <div className="checkout-summary">
            <h2>Detalle</h2>
            <ul className="cart-lines">
              {order.items.map((item) => (
                <li key={item.id}>
                  <div><strong>{item.name}</strong><span>{item.quantity} × {formatPrice(item.price)}</span></div>
                  <strong>{formatPrice(item.price * item.quantity)}</strong>
                </li>
              ))}
            </ul>
            <p className="cart-total"><strong>Total</strong><strong>{formatPrice(order.total)}</strong></p>
            <p className="form-note">{order.delivery === "envio" ? `Envío a ${order.address} (se coordina aparte).` : `Retiro en ${contact.address}.`}</p>
          </div>
          </div>
        </div>
      </section>
    </div>
  );
}
