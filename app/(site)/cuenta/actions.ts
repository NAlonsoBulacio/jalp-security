"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { parseRequest, validEmail, type RequestErrors } from "../../access-rules";
import { checkPassword, hashPassword, passwordError, safeReturn } from "../../accounts";
import { createRequest, createResetLink, endSession, findCustomerByEmail, linkKind, sendAccessMail, setPassword, startSession } from "../../customers";
import { tooMany } from "../../limits";
import { notifyAccount, notifyRequest } from "../../mail";

export type AccountState = { error?: string; errors?: RequestErrors; sent?: boolean };

const wait = "Hiciste demasiados intentos. Esperá un rato y probá de nuevo.";
const emailOf = (form: FormData) => String(form.get("email") ?? "").trim().slice(0, 160).toLowerCase();

export async function requestAccess(_: AccountState, form: FormData): Promise<AccountState> {
  const { request, errors } = parseRequest((field) => form.get(field));
  if (Object.keys(errors).length > 0) return { errors };
  try {
    if (await tooMany("request", request.email)) return { error: wait };
    const customer = await createRequest(request, safeReturn(form.get("volver"), "/equipos"));
    if (customer) notifyRequest(customer);
  } catch (error) {
    console.error("[cuenta] no se pudo guardar la solicitud", error);
    return { error: "No pudimos enviar tu solicitud. Probá de nuevo en unos minutos." };
  }
  // Same answer when the email already had a request or an account.
  redirect("/cuenta/solicitar?enviada=1");
}

export async function login(_: AccountState, form: FormData): Promise<AccountState> {
  const email = emailOf(form);
  try {
    if (await tooMany("login", email)) return { error: wait };
    const customer = await findCustomerByEmail(email);
    // Same message and same work either way, so the form doesn't reveal which emails have an account.
    const valid = await checkPassword(String(form.get("password") ?? ""), customer?.passwordHash ?? "00:00");
    if (!customer || !valid) return { error: "El correo o la contraseña no son correctos." };
    if (customer.status === "rejected" || customer.status === "suspended") return { error: "Tu cuenta no tiene acceso a la tienda. Escribinos si tenés dudas." };
    await startSession(customer.id);
  } catch (error) {
    console.error("[cuenta] no se pudo iniciar sesión", error);
    return { error: "No pudimos iniciar sesión. Probá de nuevo en unos minutos." };
  }
  redirect(safeReturn(form.get("volver")));
}

export async function logout() {
  await endSession();
  redirect("/cuenta");
}

export async function requestReset(_: AccountState, form: FormData): Promise<AccountState> {
  const email = emailOf(form);
  if (!validEmail(email)) return { error: "Ingresá un correo válido." };
  try {
    if (await tooMany("reset", email)) return { error: wait };
    const customer = await findCustomerByEmail(email);
    // Approved but not active yet: a new activation link instead. A request without a password has nothing to recover.
    if (customer?.status === "invited") after(() => sendAccessMail(customer));
    else if (customer?.passwordHash && (customer.status === "active" || customer.status === "pending")) {
      notifyAccount("reset", customer, await createResetLink(customer.id));
    }
  } catch (error) {
    console.error("[cuenta] no se pudo crear el enlace", error);
    return { error: "No pudimos enviar el correo. Probá de nuevo en unos minutos." };
  }
  // Same answer whether or not the email has an account.
  return { sent: true };
}

/** What the link in the address is for, so the page can greet the customer or say that it expired. */
export async function checkLink(token: string) {
  return linkKind(String(token).slice(0, 100));
}

export async function choosePassword(_: AccountState, form: FormData): Promise<AccountState> {
  const password = String(form.get("password") ?? "");
  const token = String(form.get("token") ?? "").slice(0, 100);
  const weak = passwordError(password);
  if (weak) return { error: weak };
  if (password !== String(form.get("password2") ?? "")) return { error: "Las contraseñas no coinciden." };
  const expired = { error: "El enlace venció o ya se usó. Pedí uno nuevo desde «Olvidé mi contraseña»." };
  let next = "/cuenta";
  try {
    if (!(await linkKind(token))) return expired; // Before the costly hash.
    const customer = await setPassword(token, await hashPassword(password));
    if (!customer) return expired;
    await startSession(customer.id);
    if (customer.invited) next = safeReturn(customer.returnTo, "/equipos");
  } catch (error) {
    console.error("[cuenta] no se pudo cambiar la contraseña", error);
    return { error: "No pudimos guardar tu contraseña. Probá de nuevo en unos minutos." };
  }
  redirect(next);
}
