"use server";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { saveBusiness } from "../business";
import { businessDefaults, parseBusiness, type BusinessInfo } from "../content";
import { notify } from "../mail";
import { getOrder, setFeatured, updateStatus, type OrderStatus } from "../orders";
import { orderPaid, recordSale, undoSale } from "../payments";

const cookieName = "jalp-admin";

// The session cookie is an HMAC of the password: changing ADMIN_PASSWORD signs everyone out.
function sessionToken() {
  const password = process.env.ADMIN_PASSWORD;
  return password ? createHmac("sha256", password).update("jalp-admin-session").digest("hex") : null;
}

function same(a: string, b: string) {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export async function isAdmin() {
  const token = sessionToken();
  const cookie = (await cookies()).get(cookieName)?.value;
  return Boolean(token && cookie && same(cookie, token));
}

// shortcut: no rate limit on login attempts; use a long password, or add one if the panel gets attacked.
export async function login(form: FormData) {
  const token = sessionToken();
  if (!token || !same(String(form.get("password") ?? ""), process.env.ADMIN_PASSWORD ?? "")) redirect("/admin?error=1");
  (await cookies()).set(cookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/admin", maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: cookieName, path: "/admin" });
  redirect("/admin");
}

// Each target status is also the name of the email the customer gets.
const transitions: Record<string, { from: OrderStatus[]; to: "paid" | "shipped" | "cancelled" }> = {
  approve: { from: ["pending_transfer"], to: "paid" },
  deliver: { from: ["paid"], to: "shipped" },
  cancel: { from: ["pending_transfer", "pending_payment", "paid"], to: "cancelled" },
};

export async function changeStatus(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const id = String(form.get("id"));
  const action = String(form.get("action"));
  if (action === "smartock") {
    const order = await getOrder(id);
    if (order && (order.status === "paid" || order.status === "shipped")) recordSale(order);
  }
  const transition = transitions[action];
  const order = transition && await updateStatus(id, transition.from, transition.to);
  if (order?.status === "paid") orderPaid(order);
  else if (order) {
    notify(transition.to, order);
    if (order.status === "cancelled") undoSale(order);
  }
  revalidatePath("/admin");
}

export async function toggleFeatured(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  await setFeatured(String(form.get("id")).slice(0, 100), form.get("featured") === "1");
  revalidatePath("/");
  revalidatePath("/admin");
}

export type BusinessFormState = { values: BusinessInfo; error?: string; saved?: boolean };

export async function saveBusinessForm(_state: BusinessFormState, form: FormData): Promise<BusinessFormState> {
  if (!(await isAdmin())) redirect("/admin");
  const result = parseBusiness((field) => form.get(field));
  if ("error" in result) {
    const values = Object.fromEntries(Object.keys(businessDefaults).map((field) => [field, String(form.get(field) ?? "")])) as BusinessInfo;
    return { values, error: result.error };
  }
  await saveBusiness(result.business);
  // Contact data is in the header and footer of every page.
  revalidatePath("/", "layout");
  return { values: result.business, saved: true };
}
