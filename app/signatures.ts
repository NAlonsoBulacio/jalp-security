// Webhook signature checks. No imports from the app, so the test can load this file with plain Node.
import { createHmac, timingSafeEqual } from "node:crypto";

function sameHex(expected: string, received: unknown) {
  const a = Buffer.from(expected);
  const b = Buffer.from(String(received ?? ""));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Mercado Pago's x-signature header: "ts=…,v1=…", HMAC-SHA256 of "id:…;request-id:…;ts:…;". */
export function validMercadoPagoSignature(signature: string | null, requestId: string | null, dataId: string, secret: string) {
  if (!signature) return false;
  const parts = Object.fromEntries(signature.split(",").map((part) => part.trim().split("=", 2)));
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${dataId.toLowerCase()};${requestId ? `request-id:${requestId};` : ""}ts:${parts.ts};`;
  return sameHex(createHmac("sha256", secret).update(manifest).digest("hex"), parts.v1);
}

/** Smartock's X-Smartok-Signature header: HMAC-SHA256 (hex) of the raw body. */
export function validSmartockSignature(rawBody: string, signature: string | null, secret: string) {
  return sameHex(createHmac("sha256", secret.trim()).update(rawBody, "utf8").digest("hex"), signature);
}
