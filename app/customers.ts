import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type postgres from "postgres";
import type { AccessRequest, CustomerStatus } from "./access-rules";
import { plain } from "./content";
import { logMailError, mailAccount } from "./mail";
import { db, siteUrl, uuid } from "./orders";

export type Customer = {
  id: string;
  createdAt: Date;
  name: string;
  email: string;
  phone: string;
  status: CustomerStatus;
  /** The rest of the access request; empty for customers from before the requests. */
  profile: Partial<AccessRequest>;
  /** The store page they wanted when they asked for access. */
  returnTo: string;
};

const columns = ["id", "created_at", "name", "email", "phone", "status", "profile", "return_to"];
const loginColumns = [...columns, "password_hash"];
const recordColumns = [...columns, "decision", "decided_at", "decided_by", "access_mail_at"];
const cookieName = "jalp-cliente";
const sessionDays = 30;
const resetHours = 1;
const inviteHours = 72;

// Only the hash is stored: a leaked database doesn't give working sessions or links.
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** A customer has one invite at a time: a new one replaces the previous link. */
async function newToken(customerId: string, kind: "session" | "reset" | "invite", seconds: number) {
  const token = randomBytes(32).toString("base64url");
  const sql = await db();
  await sql`insert into customer_tokens (token_hash, customer_id, kind, expires_at)
    values (${hash(token)}, ${customerId}, ${kind}, now() + make_interval(secs => ${seconds}))
    on conflict (customer_id) where kind = 'invite' do update set token_hash = excluded.token_hash, expires_at = excluded.expires_at`;
  return token;
}

/** After #, so the browser never sends the link's secret to a server: it stays out of access logs. */
function passwordLink(token: string) {
  return `${siteUrl}/cuenta/contrasena#${token}`;
}

/** Undefined when the email already has a request or an account: that one is left as it is. */
export async function createRequest({ email, phone, ...profile }: AccessRequest, returnTo: string) {
  const sql = await db();
  const [row] = await sql`
    insert into customers (name, email, phone, profile, return_to)
    values (${`${profile.firstName} ${profile.lastName}`}, ${email}, ${phone}, ${sql.json(profile)}, ${returnTo})
    on conflict (email) do nothing
    returning ${sql(columns)}`;
  return row as Customer | undefined;
}

export async function findCustomerByEmail(email: string) {
  const sql = await db();
  const [row] = await sql`select ${sql(loginColumns)} from customers where email = ${email}`;
  return row as (Customer & { passwordHash: string | null }) | undefined;
}

export async function startSession(customerId: string) {
  const token = await newToken(customerId, "session", sessionDays * 86400);
  (await cookies()).set(cookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: sessionDays * 86400,
  });
}

/**
 * The signed-in customer, read once per request. Being signed in doesn't open the store: that takes the "active" status.
 * A customer still waiting for approval only gets to see their own orders.
 */
export const currentCustomer = cache(async () => {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return undefined;
  try {
    const sql = await db();
    const [row] = await sql`
      select ${sql(columns)} from customer_tokens join customers on id = customer_id
      where token_hash = ${hash(token)} and kind = 'session' and expires_at > now() and access in ('pending', 'approved')`;
    return row as Customer | undefined;
  } catch (error) {
    // Without a database nobody is signed in: the store stays closed and the rest of the site works.
    console.error("[cuenta] no se pudo leer la sesión", error);
    return undefined;
  }
});

/** The customer, if JALP gave them access to the store and it still stands. Every page and action that shows or sells products asks here. */
export async function storeCustomer() {
  const customer = await currentCustomer();
  return customer?.status === "active" ? customer : undefined;
}

/** For store pages: without access, goes to sign in and comes back to `path` afterwards. */
export async function requireStoreCustomer(path: string) {
  return (await storeCustomer()) ?? redirect(`/cuenta?volver=${encodeURIComponent(path)}`);
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(cookieName)?.value;
  if (token) {
    const sql = await db();
    await sql`delete from customer_tokens where token_hash = ${hash(token)}`;
  }
  store.delete(cookieName);
}

export async function createResetLink(customerId: string) {
  return passwordLink(await newToken(customerId, "reset", resetHours * 3600));
}

/** What an emailed link is for, or undefined when it expired or was used. */
export async function linkKind(token: string) {
  const sql = await db();
  const [row] = await sql`select kind from customer_tokens where token_hash = ${hash(token)} and kind in ('reset', 'invite') and expires_at > now()`;
  return row?.kind as "reset" | "invite" | undefined;
}

/** Sets a password with an emailed link, once. Signs the customer out everywhere. It doesn't change what JALP decided about their access. */
export async function setPassword(token: string, passwordHash: string) {
  const sql = await db();
  return sql.begin(async (tx) => {
    const [used] = await tx`
      delete from customer_tokens where token_hash = ${hash(token)} and kind in ('reset', 'invite') and expires_at > now()
      returning customer_id, kind`;
    if (!used) return undefined;
    await tx`delete from customer_tokens where customer_id = ${used.customerId}`;
    const [row] = await tx`
      update customers set password_hash = ${passwordHash}, verified_at = coalesce(verified_at, now())
      where id = ${used.customerId} and access in ('pending', 'approved') returning ${tx(columns)}`;
    return row && { ...row, invited: used.kind === "invite" } as Customer & { invited: boolean };
  });
}

// Decisions of the admin panel

const decisions = {
  approve: { from: "pending", to: "approved" },
  reject: { from: "pending", to: "rejected" },
  suspend: { from: "approved", to: "suspended" },
  reactivate: { from: "suspended", to: "approved" },
};
export type Decision = keyof typeof decisions;

export const decisionLabels: Record<Decision, string> = {
  approve: "Solicitud aprobada",
  reject: "Solicitud rechazada",
  suspend: "Acceso suspendido",
  reactivate: "Acceso reactivado",
};

export function isDecision(action: string): action is Decision {
  return Object.hasOwn(decisions, action);
}

/** Undefined when the account is no longer in the state this decision starts from (another click got there first). */
export async function decideAccess(id: string, decision: Decision, admin: string) {
  if (!uuid.test(id)) return undefined;
  const { from, to } = decisions[decision];
  const sql = await db();
  return sql.begin(async (tx) => {
    const [row] = await tx`
      update customers set access = ${to}, decision = ${decision}, decided_at = now(), decided_by = ${admin}, access_mail_at = null
      where id = ${id} and access = ${from} returning ${tx(columns)}`;
    // Closes their sessions and cancels the links they were sent.
    if (row && to !== "approved") await tx`delete from customer_tokens where customer_id = ${id}`;
    return row as Customer | undefined;
  });
}

/** Tells an approved customer they can come in: with a link to choose a password or, if they already proved the email is theirs, with the one they have. False when the email didn't go out. */
export async function sendAccessMail(customer: Customer) {
  try {
    const sent = customer.status === "invited"
      ? await mailAccount("invite", customer, passwordLink(await newToken(customer.id, "invite", inviteHours * 3600)))
      : await mailAccount("approved", customer);
    if (sent) {
      const sql = await db();
      await sql`update customers set access_mail_at = now() where id = ${customer.id}`;
    }
    return sent;
  } catch (error) {
    logMailError(error);
    return false;
  }
}

export type CustomerRecord = Customer & {
  orders: number;
  spent: number;
  decision: Decision | null;
  decidedAt: Date | null;
  decidedBy: string | null;
  accessMailAt: Date | null;
};

async function readCustomers(where: postgres.Fragment, page: postgres.Fragment) {
  const sql = await db();
  const rows = await sql`
    select ${sql(recordColumns)},
      (select count(*)::int from orders where customer_id = customers.id) as orders,
      (select coalesce(sum(total), 0) from orders where customer_id = customers.id and orders.status in ('paid', 'shipped')) as spent
    from customers where ${where} order by (status = 'pending') desc, created_at desc ${page}`;
  return rows.map((row) => ({ ...row, spent: Number(row.spent) }) as CustomerRecord);
}

export async function getCustomer(id: string) {
  if (!uuid.test(id)) return undefined;
  const sql = await db();
  return (await readCustomers(sql`id = ${id}`, sql``)).at(0);
}

export async function countPending() {
  const sql = await db();
  const [row] = await sql`select count(*)::int as pending from customers where status = 'pending'`;
  return row.pending as number;
}

const pageSize = 25;

/** Customers for the admin panel: pending ones first, newest first. Finds every word of `query` in the name, email, phone or DNI. */
export async function searchCustomers({ query, status, page }: { query: string; status?: CustomerStatus; page: number }) {
  const sql = await db();
  const words = plain(query).split(/\s+/).filter(Boolean)
    .map((word) => /^[\d.]+$/.test(word) ? word.replaceAll(".", "") : word) // A DNI typed with dots.
    .map((word) => `%${word.replace(/[\\%_]/g, "\\$&")}%`);
  const where = sql`${status ? sql`status = ${status}` : sql`true`}
    and lower(translate(concat_ws(' ', name, email, phone, profile->>'dni'), 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun')) like all(${words}::text[])`;
  const [{ total }] = await sql`select count(*)::int as total from customers where ${where}`;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  const customers = await readCustomers(where, sql`limit ${pageSize} offset ${(current - 1) * pageSize}`);
  return { customers, total: total as number, pages, page: current };
}
