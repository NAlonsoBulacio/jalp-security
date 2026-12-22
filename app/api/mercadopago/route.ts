import { syncMercadoPagoPayment } from "../../payments";
import { validMercadoPagoSignature } from "../../signatures";

// Mercado Pago webhook: https://www.mercadopago.com.ar/developers/es/docs/your-integrations/notifications/webhooks
export async function POST(request: Request) {
  const url = new URL(request.url);
  const body = (await request.json().catch(() => ({}))) as { type?: string; data?: { id?: string | number } };
  const type = body.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const id = String(url.searchParams.get("data.id") ?? body.data?.id ?? url.searchParams.get("id") ?? "");
  if (type !== "payment" || !/^\d+$/.test(id)) return new Response(null, { status: 200 });

  const secret = process.env.MP_WEBHOOK_SECRET;
  if (secret && !validMercadoPagoSignature(request.headers.get("x-signature"), request.headers.get("x-request-id"), id, secret)) {
    return new Response("Firma inválida", { status: 401 });
  }
  try {
    await syncMercadoPagoPayment(id);
  } catch (error) {
    console.error("[mercadopago] no se pudo procesar el pago", id, error);
    return new Response(null, { status: 500 }); // Mercado Pago retries later.
  }
  return new Response(null, { status: 200 });
}
