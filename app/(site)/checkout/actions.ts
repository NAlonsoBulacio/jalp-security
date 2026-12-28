"use server";

import { redirect } from "next/navigation";
import { priceCart } from "../../cart";
import { getProducts } from "../../catalog";
import { validEmail, validPhone } from "../../access-rules";
import { formatPrice } from "../../content";
import { currentCustomer, requireStoreCustomer } from "../../customers";
import { notify } from "../../mail";
import { getTransferDetails } from "../../business";
import { createOrder, getOrder, type PaymentMethod } from "../../orders";
import { mercadoPagoUrl } from "../../payments";

export type CheckoutState = { error?: string; redirect?: string };

export async function placeOrder(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const customer = await currentCustomer();
  // Not a redirect: the form empties the cart on redirect.
  if (!customer) return { error: "Tu sesión se cerró. Recargá la página e ingresá de nuevo: tu carrito queda guardado." };
  if (customer.status !== "active") return { error: "Tu cuenta no tiene acceso a la tienda. Escribinos si tenés dudas." };
  const text = (name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
  const name = text("name", 120);
  const email = customer.email;
  const phone = text("phone", 30);
  const delivery = text("delivery") === "envio" ? "envio" : "retiro";
  const address = delivery === "envio" ? text("address", 300) : "";
  const notes = text("notes", 1000);
  const paymentMethod: PaymentMethod = text("payment") === "transfer" ? "transfer" : "mercadopago";

  if (!name) return { error: "Ingresá tu nombre y apellido." };
  if (!validEmail(email)) return { error: "El correo de tu cuenta no es válido. Escribinos para corregirlo." };
  if (!validPhone(phone)) return { error: "Ingresá un teléfono con característica." };
  if (delivery === "envio" && address.length < 6) return { error: "Ingresá la dirección de envío." };
  if (paymentMethod === "mercadopago" && !process.env.MP_ACCESS_TOKEN) return { error: "El pago con Mercado Pago no está disponible. Elegí transferencia." };
  if (paymentMethod === "transfer" && (await getTransferDetails()).length === 0) return { error: "El pago por transferencia no está disponible. Elegí Mercado Pago." };

  let cart: unknown;
  try {
    cart = JSON.parse(text("cart", 20000));
  } catch {
    cart = null;
  }
  if (!cart || typeof cart !== "object" || Array.isArray(cart)) return { error: "No pudimos leer tu carrito. Recargá la página." };

  try {
    const priced = priceCart(cart as Record<string, unknown>, await getProducts({ fresh: true }));
    if ("error" in priced) return priced;
    // Never charge a total the customer didn't see on the page.
    if (Math.round(Number(text("total")) * 100) !== Math.round(priced.total * 100)) {
      return { error: `Cambió el precio de algún equipo: el total ahora es ${formatPrice(priced.total)}. Recargá la página para ver el detalle y confirmar.` };
    }
    const order = await createOrder({
      status: paymentMethod === "transfer" ? "pending_transfer" : "pending_payment",
      paymentMethod, name, email, phone, delivery, address, notes, ...priced, customerId: customer.id,
    });
    if (paymentMethod === "transfer") {
      notify("created", order);
      return { redirect: `/pedido/${order.id}` };
    }
    try {
      return { redirect: await mercadoPagoUrl(order) };
    } catch (error) {
      console.error("[mercadopago] no se pudo crear el pago", error);
      return { redirect: `/pedido/${order.id}` }; // The order page offers to retry the payment.
    }
  } catch (error) {
    console.error("[checkout] no se pudo registrar el pedido", error);
    return { error: "No pudimos registrar tu pedido. Probá de nuevo en unos minutos o escribinos." };
  }
}

/** Sends the customer back to Mercado Pago for one of their orders that is still unpaid. */
export async function retryPayment(id: string) {
  const customer = await requireStoreCustomer(`/pedido/${id}`);
  const order = await getOrder(id);
  if (order?.customerId !== customer.id || order.status !== "pending_payment") redirect(`/pedido/${id}`);
  let url: string;
  try {
    url = await mercadoPagoUrl(order);
  } catch (error) {
    console.error("[mercadopago] no se pudo crear el pago", error);
    redirect(`/pedido/${id}?pago=error`);
  }
  redirect(url);
}
