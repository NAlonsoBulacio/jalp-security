// Mercado Pago Checkout Pro over its REST API.

type PreferenceOrder = { id: string; number: number; email: string; items: { id: string; name: string; price: number; quantity: number }[] };
export type Payment = { id: number; status: string; external_reference: string; transaction_amount: number };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) throw new Error("Falta MP_ACCESS_TOKEN");
  const response = await fetch(`https://api.mercadopago.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Mercado Pago respondió ${response.status}: ${await response.text()}`);
  return response.json() as Promise<T>;
}

/** Creates a Checkout Pro preference and returns the URL where the customer pays. */
export async function createPreference(order: PreferenceOrder, siteUrl: string) {
  const back = `${siteUrl}/pedido/${order.id}`;
  // Mercado Pago rejects auto_return and webhooks that point to a non-public address such as localhost.
  const isPublic = siteUrl.startsWith("https://");
  const preference = await call<{ init_point: string }>("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify({
      items: order.items.map((item) => ({ id: item.id, title: item.name, quantity: item.quantity, unit_price: item.price, currency_id: "ARS" })),
      payer: { email: order.email },
      external_reference: order.id,
      back_urls: { success: back, pending: back, failure: back },
      statement_descriptor: "JALP SECURITY",
      ...(isPublic && { auto_return: "approved", notification_url: `${siteUrl}/api/mercadopago` }),
    }),
  });
  return preference.init_point;
}

export function getPayment(id: string) {
  return call<Payment>(`/v1/payments/${encodeURIComponent(id)}`);
}

export async function findApprovedPayment(externalReference: string) {
  const search = await call<{ results: Payment[] }>(`/v1/payments/search?external_reference=${encodeURIComponent(externalReference)}&status=approved`);
  return search.results[0] as Payment | undefined;
}
