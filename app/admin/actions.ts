"use server";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { saveBusiness } from "../business";
import { businessDefaults, parseBusiness, type BusinessInfo } from "../content";
import { decideAccess, getCustomer, isDecision, sendAccessMail, type Customer } from "../customers";
import { clearAttempts, tooMany } from "../limits";
import { notify } from "../mail";
import { getOrder, setFeatured, updateStatus, type OrderStatus } from "../orders";
import { orderPaid, recordSale, undoSale } from "../payments";

const cookieName = "jalp-admin";
// Everyone shares ADMIN_PASSWORD, so the name each person gives when signing in is what tells who took a decision.
const nameCookie = "jalp-admin-nombre";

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

export async function login(form: FormData) {
  const token = sessionToken();
  // The panel address they wanted, without the domain: an email may link to a request.
  const back = new URLSearchParams(String(form.get("volver") ?? ""));
  back.delete("error");
  if (await tooMany("admin")) redirect(`/admin?${back}&error=2`);
  if (!token || !same(String(form.get("password") ?? ""), process.env.ADMIN_PASSWORD ?? "")) redirect(`/admin?${back}&error=1`);
  await clearAttempts("admin");
  const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/admin", maxAge: 60 * 60 * 24 * 7 } as const;
  const store = await cookies();
  store.set(cookieName, token, options);
  store.set(nameCookie, String(form.get("name") ?? "").trim().slice(0, 80), options);
  redirect(`/admin?${back}`);
}

export async function logout() {
  const store = await cookies();
  store.delete({ name: cookieName, path: "/admin" });
  store.delete({ name: nameCookie, path: "/admin" });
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
  revalidatePath("/admin");
}

export type CustomerActionState = { message?: string; error?: string };

/** Emails an approved customer and says how it went, for the panel. */
async function mailResult(customer: Customer, done: string): Promise<CustomerActionState> {
  if (await sendAccessMail(customer)) return { message: `${customer.name}: ${done}` };
  return { error: `${customer.name} tiene el acceso aprobado, pero no pudimos enviarle el correo. Reintentalo con el botón de reenviar.` };
}

export async function manageCustomer(_: CustomerActionState, form: FormData): Promise<CustomerActionState> {
  if (!(await isAdmin())) redirect("/admin");
  const id = String(form.get("id"));
  const action = String(form.get("action"));
  const stale = { error: "Esta cuenta ya cambió de estado. No hicimos ningún cambio: revisá los datos actualizados." };
  try {
    if (action === "mail") {
      const customer = await getCustomer(id);
      if (customer?.status !== "invited" && customer?.status !== "active") return stale;
      if (await tooMany("resend", id)) return { error: `Ya le reenviaste varios correos a ${customer.name}. Esperá una hora.` };
      return await mailResult(customer, "le reenviamos el correo.");
    }
    if (!isDecision(action)) return stale;
    const customer = await decideAccess(id, action, (await cookies()).get(nameCookie)?.value || "Sin identificar");
    if (!customer) return stale;
    if (customer.status === "rejected") return { message: `${customer.name}: solicitud rechazada.` };
    if (customer.status === "suspended") return { message: `${customer.name}: acceso suspendido. Cerramos sus sesiones.` };
    return await mailResult(customer, customer.status === "invited"
      ? "acceso aprobado. Le enviamos el enlace para crear su contraseña."
      : "acceso habilitado. Le avisamos por correo que ya puede ingresar.");
  } catch (error) {
    console.error("[admin] no se pudo actualizar la cuenta", error);
    return { error: "No pudimos hacer el cambio. Probá de nuevo en unos minutos." };
  } finally {
    revalidatePath("/admin");
  }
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
