// Store access from end to end: the real server actions against a test Postgres, and the built site over HTTP.
// Emails and Mercado Pago are fakes. See "Desarrollo local" in the README.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { after as afterAll, before, test } from "node:test";
import postgres from "postgres";

const database = process.env.TEST_DATABASE_URL;
if (!database || !new URL(database).pathname.endsWith("_test")) {
  throw new Error("Falta TEST_DATABASE_URL, con una base que termine en _test: estas pruebas la vacían.");
}
const port = 3199;
const env = {
  DATABASE_URL: database, SITE_URL: "https://tienda.test", ADMIN_PASSWORD: "clave-del-panel", ADMIN_EMAIL: "interno@jalp.test",
  SMTP_HOST: "correo.test", SMTP_USER: "", MP_ACCESS_TOKEN: "TEST-1", MP_WEBHOOK_SECRET: "secreto", SMARTOCK_API_KEY: "", TRANSFER_ALIAS: "alias.de.prueba",
};
Object.assign(process.env, env);

// What Next gives the server code, reduced to what these actions use.
const jar = new Map();
let background = [];
let mails = [];
let mailDown = false;
globalThis.fakes = {
  "next/headers": {
    cookies: async () => ({ get: (name) => jar.has(name) ? { value: jar.get(name) } : undefined, set: (name, value) => jar.set(name, value), delete: (name) => jar.delete(name.name ?? name) }),
    headers: async () => new Headers(),
  },
  "next/navigation": { redirect: (to) => { throw Object.assign(new Error("redirect"), { to }); }, notFound: () => { throw new Error("404"); } },
  "next/server": { after: (work) => background.push(work()) },
  "next/cache": { revalidatePath() {}, revalidateTag() {} },
  nodemailer: { default: { createTransport: () => ({ sendMail: async (mail) => {
    if (mailDown) throw Object.assign(new Error(`550 rejected ${mail.to}`), { code: "EENVELOPE" });
    mails.push(mail);
  } }) } },
};
registerHooks({
  resolve(specifier, context, next) {
    const fake = globalThis.fakes[specifier];
    if (fake) {
      const names = Object.keys(fake).map((name) => `${name === "default" ? "export default" : `export const ${name} =`} globalThis.fakes[${JSON.stringify(specifier)}].${name};`);
      return { url: `data:text/javascript,${encodeURIComponent(names.join("\n"))}`, shortCircuit: true };
    }
    return next(/^\.\.?\//.test(specifier) && !/\.\w+$/.test(specifier) ? `${specifier}.ts` : specifier, context);
  },
});
const payments = new Map();
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith("https://api.mercadopago.com")) return realFetch(url, init);
  if (String(url).endsWith("/checkout/preferences")) return Response.json({ init_point: `https://mp.test/${JSON.parse(init.body).external_reference}` });
  return Response.json(payments.get(String(url).split("/").at(-1)));
};
const logs = [];
for (const level of ["info", "error"]) console[level] = (...parts) => logs.push(parts.map(String).join(" "));

const sql = postgres(database, { max: 2, transform: postgres.camel, onnotice: () => {} });
let account, admin, checkout, webhook, site;

const form = (values) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};
/** Runs an action and its background work. A redirect comes back as { to }. */
async function run(action, ...args) {
  const result = await action(...args).catch((error) => { if (error.to) return { to: error.to }; throw error; });
  await Promise.all(background.splice(0));
  return result;
}
const person = {
  firstName: "Ana", lastName: "Pérez", dni: "30.123.456", email: "ana@cliente.test", phone: "341 555-0000",
  address: "Córdoba 1234", city: "Rosario", province: "Santa Fe", postalCode: "2000", volver: "/equipos/camara",
};
const request = (changes) => run(account.requestAccess, {}, form({ ...person, ...changes }));
const signIn = (email, password) => { jar.delete("jalp-cliente"); return run(account.login, {}, form({ email, password })); };
const find = async (email) => (await sql`select * from customers where email = ${email}`)[0];
async function manage(email, action) {
  const session = new Map(jar);
  jar.clear();
  await run(admin.login, form({ name: "Juan Carlos", password: env.ADMIN_PASSWORD }));
  const result = await run(admin.manageCustomer, {}, form({ id: (await find(email)).id, action }));
  jar.clear();
  for (const [name, value] of session) jar.set(name, value);
  return result;
}
const lastLink = () => mails.at(-1).html.match(/contrasena#([\w-]+)/)?.[1];
const choose = (token, password) => run(account.choosePassword, {}, form({ token, password, password2: password }));
async function activeCustomer(name) {
  const email = `${name}@cliente.test`;
  await request({ email });
  await manage(email, "approve");
  jar.delete("jalp-cliente");
  await choose(lastLink(), "clave-segura-1");
  return email;
}
const buy = (payment = "mercadopago") => run(checkout.placeOrder, {}, form({ name: "Ana", phone: "3415550000", payment, delivery: "retiro", cart: '{"camara":2}', total: "179800" }));
const orders = async () => (await sql`select count(*)::int as n from orders`)[0].n;
const visit = (path, headers) => realFetch(`http://127.0.0.1:${port}${path}`, { redirect: "manual", headers });
const withSession = () => ({ cookie: `jalp-cliente=${jar.get("jalp-cliente")}` });
const secrets = /89\.900|89900|329\.000|329000|Cámara WiFi|Kit alarma|fotoeléctrico/;

before(async () => {
  // The database as it was before the approvals, with a customer who already bought.
  const { hashPassword } = await import("./accounts.ts");
  await sql.unsafe(`drop schema public cascade; create schema public;
    create table customers (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), name text not null, email text not null unique, phone text not null default '', password_hash text not null);
    create table customer_tokens (token_hash text primary key, customer_id uuid not null references customers on delete cascade, kind text not null, expires_at timestamptz not null);`);
  await sql`insert into customers (name, email, phone, password_hash) values ('Eva Anterior', 'eva@cliente.test', '3415551111', ${await hashPassword("clave-de-siempre")})`;
  account = await import("./(site)/cuenta/actions.ts");
  checkout = await import("./(site)/checkout/actions.ts");
  admin = await import("./admin/actions.ts");
  webhook = await import("./api/mercadopago/route.ts");
  await (await import("./orders.ts")).db();
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env: { ...process.env, ...env }, stdio: "ignore" });
  for (let tries = 0; ; tries++) {
    if (await visit("/terminos").then((response) => response.ok, () => false)) break;
    if (tries > 100) throw new Error("La web no arrancó. ¿Corriste npm run build?");
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
});

afterAll(async () => {
  site?.kill();
  await sql.end();
  await (await (await import("./orders.ts")).db()).end();
});

test("a visitor sees the public site, but no product or price", async () => {
  for (const path of ["/", "/servicios", "/contacto", "/nosotros", "/preguntas-frecuentes", "/cuenta", "/cuenta/solicitar"]) {
    const response = await visit(path);
    assert.equal(response.status, 200, path);
    assert.doesNotMatch(await response.text(), secrets, path);
  }
  for (const headers of [{}, { rsc: "1" }, { cookie: "jalp-cliente=inventada" }]) {
    for (const path of ["/equipos", "/equipos/camara", "/equipos/no-existe", "/checkout"]) {
      const response = await visit(headers.rsc ? `${path}?_rsc` : path, headers); // Next's own data requests.
      const body = await response.text();
      assert.ok(`${response.headers.get("location")} ${body}`.includes(`/cuenta?volver=${encodeURIComponent(path)}`), path);
      assert.doesNotMatch(body, secrets, path);
    }
  }
  for (const file of readdirSync(".next/static", { recursive: true })) {
    if (/\.js$/.test(file)) assert.doesNotMatch(readFileSync(`.next/static/${file}`, "utf8"), secrets, file);
  }
});

test("two requests with the same email make one, and only JALP can approve it", async () => {
  mails = [];
  assert.deepEqual((await request({ dni: "12", cuit: "20-30123456-1" })).errors, {
    dni: "Ingresá un DNI de 7 u 8 números.", cuit: "Revisá el CUIT: son 11 números y el último no coincide con el resto.",
  });
  const answers = await Promise.all([request(), request({ email: " ANA@cliente.test ", firstName: "Otra" })]);
  assert.deepEqual(answers, [{ to: "/cuenta/solicitar?enviada=1" }, { to: "/cuenta/solicitar?enviada=1" }]);
  const [{ n }] = await sql`select count(*)::int as n from customers where email = 'ana@cliente.test'`;
  assert.equal(n, 1);
  assert.deepEqual(mails.map((mail) => mail.to).sort(), ["ana@cliente.test", "interno@jalp.test"]);
  const { id, status, name } = await find("ana@cliente.test");
  assert.equal(status, "pending");
  assert.ok(mails.find((mail) => mail.to === "interno@jalp.test").html.includes(`/admin?ver=clientes&usuario=${id}`));

  await request({ firstName: "Intrusa" });
  assert.equal((await find("ana@cliente.test")).name, name);
  assert.equal(mails.length, 2);

  await signIn("eva@cliente.test", "clave-de-siempre");
  jar.set("jalp-admin", "inventada");
  assert.deepEqual(await run(admin.manageCustomer, {}, form({ id, action: "approve" })), { to: "/admin" });
  jar.delete("jalp-admin");
  assert.equal((await find("ana@cliente.test")).status, "pending");
});

test("approval, activation and back to the product; old, used and expired links don't work", async () => {
  jar.clear();
  assert.match((await manage("ana@cliente.test", "approve")).message, /Le enviamos el enlace/);
  assert.ok((await manage("ana@cliente.test", "approve")).error, "approving twice does nothing");
  const first = lastLink();
  let customer = await find("ana@cliente.test");
  assert.deepEqual([customer.status, customer.decidedBy, customer.decision], ["invited", "Juan Carlos", "approve"]);

  await manage("ana@cliente.test", "mail");
  const second = lastLink();
  assert.notEqual(first, second);
  assert.match((await choose(first, "clave-segura-1")).error, /venció o ya se usó/);
  await sql`update customer_tokens set expires_at = now() - interval '1 second' where kind = 'invite'`;
  assert.match((await choose(second, "clave-segura-1")).error, /venció o ya se usó/);

  // An expired link can be replaced from "Olvidé mi contraseña".
  await run(account.requestReset, {}, form({ email: "ana@cliente.test" }));
  const third = lastLink();
  assert.equal(await account.checkLink(third), "invite");
  assert.deepEqual(await choose(third, "clave-segura-1"), { to: "/equipos/camara" });
  assert.match((await choose(third, "otra-clave-22")).error, /venció o ya se usó/);
  customer = await find("ana@cliente.test");
  assert.equal(customer.status, "active");

  const product = await visit("/equipos/camara", withSession());
  assert.equal(product.status, 200);
  assert.match(await product.text(), /89\.900/);
  assert.deepEqual(await run(account.login, {}, form({ email: customer.email, password: "clave-segura-1", volver: "/equipos/camara" })), { to: "/equipos/camara" });
});

test("a failed email can be sent again without repeating the decision", async () => {
  await request({ email: "leo@cliente.test" });
  mailDown = true;
  assert.match((await manage("leo@cliente.test", "approve")).error, /no pudimos enviarle el correo/);
  mailDown = false;
  const { status, accessMailAt, decidedAt } = await find("leo@cliente.test");
  assert.deepEqual([status, accessMailAt], ["invited", null]);
  assert.match((await manage("leo@cliente.test", "mail")).message, /reenviamos/);
  const after = await find("leo@cliente.test");
  assert.ok(after.accessMailAt);
  assert.deepEqual(after.decidedAt, decidedAt);
});

test("an earlier customer keeps their data and waits for approval; a new password doesn't replace it", async () => {
  const email = "eva@cliente.test";
  assert.equal((await find(email)).status, "pending");
  assert.deepEqual(await signIn(email, "clave-de-siempre"), { to: "/cuenta" });
  assert.equal((await visit("/equipos", withSession())).status, 307);
  assert.match((await buy()).error, /no tiene acceso/);

  await run(account.requestReset, {}, form({ email }));
  assert.deepEqual(await choose(lastLink(), "clave-nueva-1"), { to: "/cuenta" });
  assert.equal((await find(email)).status, "pending");

  // The emailed link proved who they are: approving opens the store with the password they have.
  const { passwordHash } = await find(email);
  assert.match((await manage(email, "approve")).message, /ya puede ingresar/);
  assert.equal(lastLink(), undefined);
  assert.deepEqual([(await find(email)).status, (await find(email)).passwordHash], ["active", passwordHash]);
  assert.equal((await visit("/equipos", withSession())).status, 200);
});

test("pending, rejected and suspended accounts can't get in or buy", async () => {
  const total = await orders();
  await request({ email: "mal@cliente.test" });
  assert.match((await signIn("mal@cliente.test", "")).error, /no son correctos/);
  await manage("mal@cliente.test", "reject");
  mails = [];
  await run(account.requestReset, {}, form({ email: "mal@cliente.test" }));
  assert.equal(mails.length, 0);
  await request({ email: "mal@cliente.test" });
  assert.equal((await find("mal@cliente.test")).status, "rejected");

  const email = await activeCustomer("sol");
  assert.equal((await visit("/equipos", withSession())).status, 200);
  await manage(email, "suspend");
  assert.equal((await visit("/equipos", withSession())).status, 307, "the open session stops working");
  assert.match((await buy()).error, /sesión se cerró/);
  assert.match((await signIn(email, "clave-segura-1")).error, /no tiene acceso/);
  assert.equal(await orders(), total);

  await manage(email, "reactivate");
  assert.deepEqual(await signIn(email, "clave-segura-1"), { to: "/cuenta" });
  assert.equal((await visit("/equipos", withSession())).status, 200);
});

test("an approved customer buys, and the payment notice works without their session", async () => {
  await activeCustomer("rita");
  const { to, redirect } = await buy();
  const id = redirect?.split("/").at(-1) ?? to;
  const order = async () => (await sql`select * from orders where id = ${id}`)[0];
  assert.equal((await order()).status, "pending_payment");
  const owner = withSession();
  jar.clear();

  payments.set("555", { id: 555, status: "approved", external_reference: id, transaction_amount: 179800 });
  const notice = (v1) => run(webhook.POST, new Request("https://tienda.test/api/mercadopago?data.id=555&type=payment", { method: "POST", body: "{}", headers: { "x-request-id": "r", "x-signature": `ts=1,v1=${v1}` } }));
  assert.equal((await notice("falsa")).status, 401);
  assert.equal((await order()).status, "pending_payment");
  mails = [];
  const v1 = createHmac("sha256", "secreto").update("id:555;request-id:r;ts:1;").digest("hex");
  assert.equal((await notice(v1)).status, 200);
  assert.equal((await notice(v1)).status, 200);
  assert.equal((await order()).status, "paid");
  assert.deepEqual(mails.map((mail) => mail.to).sort(), ["interno@jalp.test", "rita@cliente.test"], "one notice each, not repeated");

  const visitor = await visit(`/pedido/${id}`);
  assert.equal(visitor.status, 307);
  assert.doesNotMatch(await visitor.text(), secrets);
  assert.match(await (await visit(`/pedido/${id}`, owner)).text(), /179\.800/);
  await activeCustomer("otro");
  assert.equal((await visit(`/pedido/${id}`, withSession())).status, 404);
  const mine = await buy("transfer");
  assert.equal((await visit(mine.redirect, withSession())).status, 200);
  await sql`update orders set status = 'pending_payment' where id = ${id}`;
  assert.deepEqual(await run(checkout.retryPayment, id), { to: `/pedido/${id}` }, "someone else's order isn't charged");
});

test("the panel takes 4 wrong passwords, then not even the right one; signing in starts the count again", async () => {
  jar.clear();
  const enter = async (password) => (await run(admin.login, form({ name: "Juan Carlos", password }))).to;
  for (let round = 0; round < 2; round++) {
    for (let tries = 0; tries < 3; tries++) assert.match(await enter("incorrecta"), /error=1/);
    assert.doesNotMatch(await enter(env.ADMIN_PASSWORD), /error/);
  }
  jar.clear();
  for (let tries = 0; tries < 4; tries++) assert.match(await enter("incorrecta"), /error=1/);
  assert.match(await enter(env.ADMIN_PASSWORD), /error=2/);
  assert.equal(jar.has("jalp-admin"), false);
  await sql`update attempts set reset_at = now() - interval '1 second'`;
  assert.doesNotMatch(await enter(env.ADMIN_PASSWORD), /error/, "it opens again when the wait is over");
  jar.clear();
});

test("repeated attempts are stopped, and logs carry no emails or links", async () => {
  let answer;
  for (let tries = 0; tries < 11; tries++) answer = await signIn("rita@cliente.test", "incorrecta");
  assert.match(answer.error, /demasiados intentos/);
  assert.match((await signIn("rita@cliente.test", "clave-segura-1")).error, /demasiados intentos/);
  for (let tries = 0; tries < 4; tries++) answer = await run(account.requestReset, {}, form({ email: `${randomUUID()}@cliente.test` }));
  assert.deepEqual(answer, { sent: true }, "an unknown email gets the same answer");
  for (let tries = 0; tries < 4; tries++) answer = await run(account.requestReset, {}, form({ email: "nadie@cliente.test" }));
  assert.match(answer.error, /demasiados intentos/);

  assert.ok(logs.length > 0);
  assert.doesNotMatch(logs.join("\n"), /@cliente|contrasena#/);
});
