import { revalidateTag } from "next/cache";
import { catalogTag } from "../../catalog";
import { validSmartockSignature } from "../../signatures";

// Smartock's stock webhook (stock.updated): refresh the store's catalog right away instead of waiting 5 minutes.
export async function POST(request: Request) {
  const secret = process.env.SMARTOCK_WEBHOOK_SECRET;
  const body = await request.text();
  if (!secret || !validSmartockSignature(body, request.headers.get("x-smartok-signature"), secret)) {
    return new Response("Firma inválida", { status: 401 });
  }
  revalidateTag(catalogTag, { expire: 0 });
  return new Response(null, { status: 200 });
}
