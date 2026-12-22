import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "./orders";

export type Customer = { id: string; createdAt: Date; name: string; email: string; phone: string };

const cookieName = "jalp-cliente";
const sessionDays = 30;

// Only the hash is stored: a leaked database doesn't give working sessions or reset links.
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

async function newToken(customerId: string, kind: "session" | "reset", seconds: number) {
  const token = randomBytes(32).toString("base64url");
  const sql = await db();
  await sql`insert into customer_tokens (token_hash, customer_id, kind, expires_at)
    values (${hash(token)}, ${customerId}, ${kind}, now() + make_interval(secs => ${seconds}))`;
  return token;
}

/** Undefined when the email is already registered. */
export async function createCustomer(customer: { name: string; email: string; phone: string; passwordHash: string }) {
  const sql = await db();
  const [row] = await sql`
    insert into customers (name, email, phone, password_hash)
    values (${customer.name}, ${customer.email}, ${customer.phone}, ${customer.passwordHash})
    on conflict (email) do nothing
    returning id, created_at, name, email, phone`;
  return row as Customer | undefined;
}

export async function findCustomerByEmail(email: string) {
  const sql = await db();
  const [row] = await sql`select id, created_at, name, email, phone, password_hash from customers where email = ${email}`;
  return row as (Customer & { passwordHash: string }) | undefined;
}

export async function startSession(customerId: string) {
  const token = await newToken(customerId, "session", sessionDays * 86400);
  (await cookies()).set(cookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: sessionDays * 86400,
  });
}

/** The signed-in customer, read once per request. */
export const currentCustomer = cache(async () => {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return undefined;
  const sql = await db();
  const [row] = await sql`
    select c.id, c.created_at, c.name, c.email, c.phone from customer_tokens t join customers c on c.id = t.customer_id
    where t.token_hash = ${hash(token)} and t.kind = 'session' and t.expires_at > now()`;
  return row as Customer | undefined;
});

export async function endSession() {
  const store = await cookies();
  const token = store.get(cookieName)?.value;
  if (token) {
    const sql = await db();
    await sql`delete from customer_tokens where token_hash = ${hash(token)}`;
  }
  store.delete(cookieName);
}

export function createResetToken(customerId: string) {
  return newToken(customerId, "reset", 3600);
}

/** Sets a new password with a reset link, once. Signs the customer out everywhere. */
export async function resetPassword(token: string, passwordHash: string) {
  const sql = await db();
  return sql.begin(async (tx) => {
    const [used] = await tx`delete from customer_tokens where token_hash = ${hash(token)} and kind = 'reset' and expires_at > now() returning customer_id`;
    if (!used) return undefined;
    await tx`delete from customer_tokens where customer_id = ${used.customerId}`;
    const [row] = await tx`update customers set password_hash = ${passwordHash} where id = ${used.customerId} returning id, created_at, name, email, phone`;
    return row as Customer;
  });
}

export async function validResetToken(token: string) {
  const sql = await db();
  const [row] = await sql`select 1 from customer_tokens where token_hash = ${hash(token)} and kind = 'reset' and expires_at > now()`;
  return Boolean(row);
}

export type CustomerSummary = Customer & { orders: number; spent: number };

/** Customers for the admin panel, newest first, with their order count and what they paid. */
export async function listCustomers() {
  const sql = await db();
  const rows = await sql`
    select c.id, c.created_at, c.name, c.email, c.phone, count(o.id)::int as orders,
      coalesce(sum(o.total) filter (where o.status in ('paid', 'shipped')), 0) as spent
    from customers c left join orders o on o.customer_id = c.id
    group by c.id order by c.created_at desc limit 1000`;
  return rows.map((row) => ({ ...row, spent: Number(row.spent) }) as CustomerSummary);
}
