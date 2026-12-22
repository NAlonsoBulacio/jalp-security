"use server";

import { redirect } from "next/navigation";
import { checkPassword, hashPassword, passwordError, safeReturn, validEmail, validPhone } from "../../accounts";
import { createCustomer, createResetToken, endSession, findCustomerByEmail, resetPassword, startSession } from "../../customers";
import { notifyAccount } from "../../mail";
import { siteUrl } from "../../orders";

export type AccountState = { error?: string; sent?: boolean };

const field = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
const emailOf = (form: FormData) => field(form, "email", 160).toLowerCase();

export async function register(_: AccountState, form: FormData): Promise<AccountState> {
  const name = field(form, "name", 120);
  const email = emailOf(form);
  const phone = field(form, "phone", 30);
  const password = String(form.get("password") ?? "");
  if (!name) return { error: "Ingresá tu nombre y apellido." };
  if (!validEmail(email)) return { error: "Ingresá un correo válido." };
  if (!validPhone(phone)) return { error: "Ingresá un teléfono con característica." };
  const weak = passwordError(password);
  if (weak) return { error: weak };
  if (password !== String(form.get("password2") ?? "")) return { error: "Las contraseñas no coinciden." };

  try {
    const customer = await createCustomer({ name, email, phone, passwordHash: await hashPassword(password) });
    if (!customer) return { error: "Ya hay una cuenta con ese correo. Ingresá con tu contraseña o recuperala." };
    await startSession(customer.id);
    notifyAccount("welcome", customer);
  } catch (error) {
    console.error("[cuenta] no se pudo crear la cuenta", error);
    return { error: "No pudimos crear tu cuenta. Probá de nuevo en unos minutos." };
  }
  redirect(safeReturn(form.get("volver")));
}

// shortcut: no rate limit on login attempts (scrypt slows each one down); add one if the store gets attacked.
export async function login(_: AccountState, form: FormData): Promise<AccountState> {
  const password = String(form.get("password") ?? "");
  try {
    const customer = await findCustomerByEmail(emailOf(form));
    // Same message either way, so the form doesn't reveal which emails have an account.
    if (!customer || !(await checkPassword(password, customer.passwordHash))) return { error: "El correo o la contraseña no son correctos." };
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
    const customer = await findCustomerByEmail(email);
    if (customer) notifyAccount("reset", customer, `${siteUrl}/cuenta/recuperar?token=${await createResetToken(customer.id)}`);
  } catch (error) {
    console.error("[cuenta] no se pudo crear el enlace", error);
    return { error: "No pudimos enviar el correo. Probá de nuevo en unos minutos." };
  }
  // Same answer whether or not the email has an account.
  return { sent: true };
}

export async function choosePassword(_: AccountState, form: FormData): Promise<AccountState> {
  const password = String(form.get("password") ?? "");
  const weak = passwordError(password);
  if (weak) return { error: weak };
  if (password !== String(form.get("password2") ?? "")) return { error: "Las contraseñas no coinciden." };
  try {
    const customer = await resetPassword(String(form.get("token") ?? ""), await hashPassword(password));
    if (!customer) return { error: "El enlace venció o ya se usó. Pedí uno nuevo." };
    await startSession(customer.id);
  } catch (error) {
    console.error("[cuenta] no se pudo cambiar la contraseña", error);
    return { error: "No pudimos cambiar tu contraseña. Probá de nuevo en unos minutos." };
  }
  redirect("/cuenta");
}
