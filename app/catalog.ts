// Smartock "API propia": catalog, stock and sales. Docs: Smartock_API_Propia (Sept. 2026).
import type { OrderItem } from "./cart";
import { products as builtInProducts, type Product } from "./content";

const api = "https://api.smartock.net/api/v1/public/commerce";
export const catalogTag = "smartock-catalog";

type CatalogRow = {
  productId: string;
  variantId: string | null;
  sku: string;
  nombre: string;
  precioVenta: number;
  stock: number;
  activo: boolean;
  imagenes?: unknown[];
};

// Smartock has no categories or photos yet: guess the category and drawing from the name.
const kinds: [pattern: RegExp, category: string, artwork: string][] = [
  [/C[AÁ]MARA|DVR|NVR/i, "Cámaras", "wifi-camera"],
  [/HUMO|GAS|INCENDIO/i, "Incendio y gas", "smoke-sensor"],
  [/^(LLAVE|CONTROL REMOTO)|BIOM[EÉ]TRIC|LECTOR/i, "Accesos", "biometric-reader"],
  [/./, "Alarmas", "alarm-kit"],
];

function smartock(path: string, init?: RequestInit & { next?: { revalidate: number; tags: string[] } }) {
  return fetch(`${api}${path}`, {
    ...init,
    headers: { "X-Api-Key": process.env.SMARTOCK_API_KEY ?? "", "Content-Type": "application/json" },
  }).then(async (response) => {
    if (!response.ok) throw new Error(`Smartock respondió ${response.status} en ${path}: ${await response.text()}`);
    return response.json();
  });
}

function toProduct(row: CatalogRow): Product {
  const [, category, artwork] = kinds.find(([pattern]) => pattern.test(row.nombre))!;
  const first = row.imagenes?.[0] as string | { url?: string } | undefined;
  const stock = Math.max(0, Math.floor(row.stock));
  return {
    id: row.variantId ?? row.productId,
    variantOf: row.variantId ? row.productId : undefined,
    name: row.nombre.trim(),
    emphasis: row.nombre.trim().split(/\s+/).at(-1) ?? "",
    category,
    price: row.precioVenta > 0 && stock > 0 ? row.precioVenta : null,
    stock,
    artwork,
    image: typeof first === "string" ? first : first?.url,
    description: "",
  };
}

/**
 * Active products from the client's Smartock account, cached for 5 minutes (Smartock's stock webhook clears the cache).
 * `fresh` skips the cache, for checkout. Without SMARTOCK_API_KEY, the built-in catalog.
 */
export async function getProducts({ fresh = false } = {}): Promise<Product[]> {
  if (!process.env.SMARTOCK_API_KEY) return builtInProducts;
  const branch = process.env.SMARTOCK_SUCURSAL_ID ? `&sucursalId=${process.env.SMARTOCK_SUCURSAL_ID}` : "";
  const rows: CatalogRow[] = [];
  for (let offset = 0; ; offset += 200) {
    const page: { data: CatalogRow[] } = await smartock(`/catalog?limit=200&offset=${offset}${branch}`,
      fresh ? { cache: "no-store" } : { next: { revalidate: 300, tags: [catalogTag] } });
    rows.push(...page.data);
    if (page.data.length < 200) break;
  }
  return rows.filter((row) => row.activo).map(toProduct);
}

export async function getProduct(id: string) {
  return (await getProducts()).find((product) => product.id === id);
}

function smartockItem(item: OrderItem) {
  return item.variantOf ? { productId: item.variantOf, variantId: item.id } : { productId: item.id };
}

/** Records a paid web sale in Smartock, which discounts the stock. Idempotent: resending the same order changes nothing. */
export async function sendSale(order: { id: string; number: number; name: string; phone: string; delivery: string; items: OrderItem[] }) {
  const response: { data: { numeroOrden: number } } = await smartock("/orders", {
    method: "POST",
    cache: "no-store",
    body: JSON.stringify({
      externalOrderId: `web-${order.id}`,
      ...(process.env.SMARTOCK_SUCURSAL_ID && { sucursalId: process.env.SMARTOCK_SUCURSAL_ID }),
      notas: `Venta web #${order.number} · ${order.name} · ${order.phone} · ${order.delivery === "envio" ? "Envío" : "Retira en el local"}`,
      descontarStock: true,
      permitirStockNegativo: true, // Already paid: record the sale even if Smartock's stock was off.
      items: order.items.map((item) => ({ ...smartockItem(item), cantidad: item.quantity, precioUnitario: item.price })),
    }),
  });
  return String(response.data.numeroOrden);
}

/** Puts the stock of a cancelled sale back in Smartock. */
export async function restock(order: { number: number; items: OrderItem[] }) {
  for (const item of order.items) {
    await smartock("/stock/movimientos", {
      method: "POST",
      cache: "no-store",
      body: JSON.stringify({
        ...smartockItem(item),
        tipo: "entrada",
        cantidad: item.quantity,
        ...(process.env.SMARTOCK_SUCURSAL_ID && { sucursalId: process.env.SMARTOCK_SUCURSAL_ID }),
        motivo: `Cancelación venta web #${order.number}`,
      }),
    });
  }
}
