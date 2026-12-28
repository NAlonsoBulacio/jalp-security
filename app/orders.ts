import postgres from "postgres";
import type { OrderItem } from "./cart";

export const siteUrl = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export type OrderStatus = "pending_payment" | "pending_transfer" | "paid" | "shipped" | "cancelled";
export type PaymentMethod = "mercadopago" | "transfer";

export type Order = {
  id: string;
  number: number;
  createdAt: Date;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  name: string;
  email: string;
  phone: string;
  delivery: "retiro" | "envio";
  address: string;
  notes: string;
  items: OrderItem[];
  total: number;
  paymentId: string | null;
  /** Smartock order number, once the sale is recorded there. */
  smartockOrder: string | null;
  customerId: string | null;
};

export const statusLabels: Record<OrderStatus, string> = {
  pending_payment: "Esperando pago",
  pending_transfer: "Esperando transferencia",
  paid: "Pagado",
  shipped: "Entregado",
  cancelled: "Cancelado",
};

const schema = `
  create table if not exists orders (
    id uuid primary key default gen_random_uuid(),
    number serial unique,
    created_at timestamptz not null default now(),
    status text not null,
    payment_method text not null,
    name text not null,
    email text not null,
    phone text not null,
    delivery text not null,
    address text not null default '',
    notes text not null default '',
    items jsonb not null,
    total numeric(14, 2) not null,
    payment_id text
  );
  create index if not exists orders_status_idx on orders (status, created_at desc);
  alter table orders add column if not exists smartock_order text;
  create table if not exists settings (
    key text primary key,
    value jsonb not null
  );
  create table if not exists featured_products (
    product_id text primary key,
    created_at timestamptz not null default now()
  );
  create table if not exists customers (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    name text not null,
    email text not null unique,
    phone text not null default '',
    password_hash text not null
  );
  create table if not exists customer_tokens (
    token_hash text primary key,
    customer_id uuid not null references customers on delete cascade,
    kind text not null,
    expires_at timestamptz not null
  );
  alter table orders add column if not exists customer_id uuid references customers;
  create index if not exists orders_customer_idx on orders (customer_id, created_at desc);
  -- Store access. JALP decides "access"; "verified_at" is set when the customer chooses a password from an emailed link.
  -- Customers from before the approvals stay as pending, with their password and orders.
  alter table customers alter column password_hash drop not null;
  alter table customers add column if not exists access text not null default 'pending';
  alter table customers add column if not exists verified_at timestamptz;
  alter table customers add column if not exists status text generated always as (
    case when access <> 'approved' then access when verified_at is null then 'invited' else 'active' end) stored;
  alter table customers add column if not exists profile jsonb not null default '{}';
  alter table customers add column if not exists return_to text not null default '';
  alter table customers add column if not exists decision text;
  alter table customers add column if not exists decided_at timestamptz;
  alter table customers add column if not exists decided_by text;
  alter table customers add column if not exists access_mail_at timestamptz;
  create index if not exists customers_status_idx on customers (status, created_at desc);
  create unique index if not exists customer_tokens_invite_idx on customer_tokens (customer_id) where kind = 'invite';
  create table if not exists attempts (
    key text primary key,
    count integer not null,
    reset_at timestamptz not null
  );
`;

let client: postgres.Sql | undefined;
let ready: Promise<unknown> | undefined;

export async function db() {
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL: configurá la base de datos de pedidos.");
  client ??= postgres(process.env.DATABASE_URL, { max: 5, transform: postgres.camel, onnotice: () => {} });
  ready ??= client.unsafe(schema).catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  await ready;
  return client;
}

function toOrder(row: postgres.Row) {
  return { ...row, total: Number(row.total) } as Order;
}

export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function createOrder(order: Omit<Order, "id" | "number" | "createdAt" | "paymentId" | "smartockOrder">) {
  const sql = await db();
  const [row] = await sql`
    insert into orders (status, payment_method, name, email, phone, delivery, address, notes, items, total, customer_id)
    values (${order.status}, ${order.paymentMethod}, ${order.name}, ${order.email}, ${order.phone},
      ${order.delivery}, ${order.address}, ${order.notes}, ${sql.json(order.items)}, ${order.total}, ${order.customerId})
    returning *`;
  return toOrder(row);
}

export async function getOrder(id: string) {
  if (!uuid.test(id)) return undefined;
  const sql = await db();
  const [row] = await sql`select * from orders where id = ${id}`;
  return row ? toOrder(row) : undefined;
}

export async function listOrders(status?: OrderStatus) {
  const sql = await db();
  const rows = await sql`
    select * from orders ${status ? sql`where status = ${status}` : sql``}
    order by created_at desc limit 200`;
  return rows.map(toOrder);
}

export async function listCustomerOrders(customerId: string) {
  const sql = await db();
  return (await sql`select * from orders where customer_id = ${customerId} order by created_at desc limit 100`).map(toOrder);
}

/** Moves an order to `to` only if it is still in one of `from`; returns undefined when another request got there first. */
export async function updateStatus(id: string, from: OrderStatus[], to: OrderStatus, paymentId?: string) {
  if (!uuid.test(id)) return undefined;
  const sql = await db();
  const [row] = await sql`
    update orders set status = ${to}, payment_id = coalesce(${paymentId ?? null}, payment_id)
    where id = ${id} and status = any(${from})
    returning *`;
  return row ? toOrder(row) : undefined;
}

export async function setSmartockOrder(id: string, smartockOrder: string) {
  const sql = await db();
  await sql`update orders set smartock_order = ${smartockOrder} where id = ${id}`;
}

/** Ids of the products shown on the home page, in the order they were featured. */
export async function listFeatured() {
  const sql = await db();
  return (await sql`select product_id from featured_products order by created_at`).map((row) => row.productId as string);
}

export async function setFeatured(productId: string, featured: boolean) {
  const sql = await db();
  if (featured) await sql`insert into featured_products (product_id) values (${productId}) on conflict do nothing`;
  else await sql`delete from featured_products where product_id = ${productId}`;
}

export async function readSetting<T>(key: string) {
  const sql = await db();
  const [row] = await sql`select value from settings where key = ${key}`;
  return row?.value as T | undefined;
}

export async function writeSetting(key: string, value: unknown) {
  const sql = await db();
  await sql`insert into settings (key, value) values (${key}, ${sql.json(value as postgres.JSONValue)}) on conflict (key) do update set value = excluded.value`;
}
