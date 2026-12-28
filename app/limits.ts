import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { db } from "./orders";

type Limit = {
  minutes: number;
  /** Attempts for the same email or customer. */
  each?: number;
  /** Attempts from the same address. */
  ip?: number;
  /** For everyone together, when the server doesn't know the visitor's address. */
  shared?: number;
};

const limits = {
  login: { minutes: 15, each: 10, ip: 30 },
  request: { minutes: 60, each: 5, ip: 10, shared: 60 },
  reset: { minutes: 60, each: 3, ip: 10 },
  resend: { minutes: 60, each: 5 },
  admin: { minutes: 15, ip: 4, shared: 4 },
} satisfies Record<string, Limit>;

/** Set by nginx. Behind another local proxy it is always 127.0.0.1, which says nothing about the visitor. */
async function visitorIp() {
  const ip = (await headers()).get("x-real-ip")?.trim();
  return ip && !ip.startsWith("127.") && ip !== "::1" ? ip : undefined;
}

/** What an attempt counts towards. Hashes, so the table holds no emails or addresses. */
async function countersOf(action: keyof typeof limits, who?: string) {
  const { each, ip: perIp, shared }: Limit = limits[action];
  const ip = perIp ? await visitorIp() : undefined;
  const counters: [key: string, max: number][] = [];
  if (each && who) counters.push([`${action}:${who}`, each]);
  if (perIp && ip) counters.push([`${action}:ip:${ip}`, perIp]);
  else if (shared) counters.push([`${action}:todos`, shared]);
  return counters.map(([key, max]) => ({ key: createHash("sha256").update(key).digest("hex"), max }));
}

/** Counts an attempt and says whether there were too many. */
export async function tooMany(action: keyof typeof limits, who?: string) {
  const sql = await db();
  await sql`delete from attempts where reset_at < now()`;
  let over = false;
  for (const { key, max } of await countersOf(action, who)) {
    const [row] = await sql`
      insert into attempts (key, count, reset_at)
      values (${key}, 1, now() + make_interval(mins => ${limits[action].minutes}))
      on conflict (key) do update set count = attempts.count + 1
      returning count`;
    if (row.count > max) over = true;
  }
  return over;
}

/** Starts the count again after a success, so only failed attempts add up. */
export async function clearAttempts(action: keyof typeof limits, who?: string) {
  const sql = await db();
  for (const { key } of await countersOf(action, who)) await sql`delete from attempts where key = ${key}`;
}
