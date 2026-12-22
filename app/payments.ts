import { after } from "next/server";
import { restock, sendSale } from "./catalog";
import { notify } from "./mail";
import { createPreference, findApprovedPayment, getPayment, type Payment } from "./mercadopago";
import { getOrder, setSmartockOrder, siteUrl, updateStatus, type Order } from "./orders";

export function mercadoPagoUrl(order: Order) {
  return createPreference(order, siteUrl);
}

/** Records a paid sale in Smartock after the response. If it fails, the admin panel offers to retry. */
export function recordSale(order: Order) {
  if (!process.env.SMARTOCK_API_KEY || order.smartockOrder) return;
  after(async () => {
    try {
      await setSmartockOrder(order.id, await sendSale(order));
    } catch (error) {
      console.error(`[smartock] no se pudo registrar la venta #${order.number}`, error);
    }
  });
}

/** Gives back the stock of a cancelled sale that Smartock had already discounted. */
export function undoSale(order: Order) {
  if (!process.env.SMARTOCK_API_KEY || !order.smartockOrder) return;
  after(() => restock(order).catch((error) => console.error(`[smartock] no se pudo devolver el stock de #${order.number}`, error)));
}

/** Marks an order as paid: emails the customer and discounts the stock in Smartock. */
export function orderPaid(order: Order) {
  notify("paid", order);
  recordSale(order);
}

/** Asks Mercado Pago for the payment itself, so a forged notification or return URL can't mark an order as paid. */
export async function syncMercadoPagoPayment(paymentId: string) {
  await applyPayment(await getPayment(paymentId));
}

/** Fallback for a missed webhook or return (and the only way on localhost): looks the order up in Mercado Pago. */
export async function syncOrderPayment(orderId: string) {
  const payment = await findApprovedPayment(orderId);
  if (payment) await applyPayment(payment);
}

async function applyPayment(payment: Payment) {
  if (payment.status !== "approved") return;
  const order = await getOrder(payment.external_reference);
  if (!order || Math.abs(payment.transaction_amount - order.total) > 0.01) return;
  const paid = await updateStatus(order.id, ["pending_payment"], "paid", String(payment.id));
  if (paid) orderPaid(paid);
}
