import type { Product } from "./content";

export type OrderItem = { id: string; variantOf?: string; name: string; price: number; quantity: number };

/** Prices a cart ({ productId: quantity }) with the catalog's current prices, never the browser's. */
export function priceCart(cart: Record<string, unknown>, products: Product[]): { items: OrderItem[]; total: number } | { error: string } {
  const entries = Object.entries(cart);
  if (entries.length === 0) return { error: "Tu carrito está vacío." };
  const items: OrderItem[] = [];
  for (const [id, quantity] of entries) {
    const product = products.find((item) => item.id === id);
    if (!product || product.price === null) {
      return { error: `${product?.name ?? "Uno de los equipos"} ya no está disponible. Quitalo del carrito para seguir.` };
    }
    if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
      return { error: "Revisá las cantidades del carrito." };
    }
    if (product.stock !== undefined && quantity > product.stock) {
      return { error: `Solo quedan ${product.stock} unidades de ${product.name}.` };
    }
    items.push({ id, ...(product.variantOf && { variantOf: product.variantOf }), name: product.name, price: product.price, quantity });
  }
  const cents = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  return { items, total: cents / 100 };
}
