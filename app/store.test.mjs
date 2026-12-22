import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { checkPassword, hashPassword, passwordError, safeReturn, validEmail, validPhone } from "./accounts.ts";
import { priceCart } from "./cart.ts";
import { businessDefaults, contactLinks, parseBusiness } from "./content.ts";
import { validMercadoPagoSignature, validSmartockSignature } from "./signatures.ts";

const products = [
  { id: "a", name: "Cámara", price: 1000.5, stock: 3 },
  { id: "b", name: "Sensor", price: 250 },
  { id: "c", name: "Control", price: null },
];

test("priceCart uses catalog prices and checks stock", () => {
  assert.deepEqual(priceCart({ a: 2, b: 1 }, products).total, 2251);
  assert.match(priceCart({ a: 4 }, products).error, /Solo quedan 3/);
  assert.match(priceCart({ c: 1 }, products).error, /no está disponible/);
  assert.match(priceCart({ zz: 1 }, products).error, /no está disponible/);
  assert.match(priceCart({ b: 0 }, products).error, /cantidades/);
  assert.match(priceCart({ b: 1.5 }, products).error, /cantidades/);
  assert.match(priceCart({}, products).error, /vacío/);
});

test("validMercadoPagoSignature accepts only Mercado Pago's HMAC", () => {
  const validSignature = validMercadoPagoSignature;
  const secret = "s3cret";
  const v1 = createHmac("sha256", secret).update("id:123;request-id:req-1;ts:1700;").digest("hex");
  assert.equal(validSignature(`ts=1700,v1=${v1}`, "req-1", "123", secret), true);
  assert.equal(validSignature(`ts=1700,v1=${v1}`, "req-1", "124", secret), false);
  assert.equal(validSignature(`ts=1701,v1=${v1}`, "req-1", "123", secret), false);
  assert.equal(validSignature(null, "req-1", "123", secret), false);
  assert.equal(validSignature("garbage", null, "123", secret), false);
});

test("validSmartockSignature checks the raw body", () => {
  const body = '{"event":"stock.updated","items":[]}';
  const signature = createHmac("sha256", "secreto").update(body).digest("hex");
  assert.equal(validSmartockSignature(body, signature, " secreto\n"), true);
  assert.equal(validSmartockSignature(body + " ", signature, "secreto"), false);
  assert.equal(validSmartockSignature(body, null, "secreto"), false);
});

test("priceCart keeps the Smartock variant", () => {
  const variants = [{ id: "v1", variantOf: "p1", name: "Llave", price: 100, stock: 5 }];
  assert.deepEqual(priceCart({ v1: 1 }, variants).items, [{ id: "v1", variantOf: "p1", name: "Llave", price: 100, quantity: 1 }]);
});

test("business form: builds links and rejects unsafe values", () => {
  const links = contactLinks(businessDefaults);
  assert.equal(links.phoneUrl, "tel:+543414355257");
  assert.equal(links.whatsapp, "https://wa.me/5493414355257");
  assert.match(links.maps, /query=JALP%20Security%20Cafferata%20346/);

  const form = (changes) => (field) => ({ ...businessDefaults, ...changes })[field];
  assert.deepEqual(parseBusiness(form({ address: "  San Martín   100 " })).business.address, "San Martín 100");
  assert.match(parseBusiness(form({ email: "" })).error, /Correo/);
  assert.match(parseBusiness(form({ email: "no-es-correo" })).error, /correo/);
  assert.match(parseBusiness(form({ facebook: "javascript:alert(1)" })).error, /https/);
  assert.match(parseBusiness(form({ whatsappNumber: "abc" })).error, /WhatsApp/);
  assert.equal(parseBusiness(form({ instagram: "" })).business.instagram, "");
});

test("accounts: passwords, emails and where to go after signing in", async () => {
  const stored = await hashPassword("clave-segura-1");
  assert.notEqual(await hashPassword("clave-segura-1"), stored, "each hash has its own salt");
  assert.equal(await checkPassword("clave-segura-1", stored), true);
  assert.equal(await checkPassword("clave-segura-2", stored), false);
  assert.equal(await checkPassword("x", "basura"), false);
  assert.match(passwordError("corta"), /al menos 8/);
  assert.equal(passwordError("suficiente"), undefined);

  assert.equal(validEmail("ana@ejemplo.com.ar"), true);
  for (const bad of ["ana", "ana@ejemplo", "a,b@c.com", "a@b.com,c@d.com", "Ana <a@b.com>", "a @b.com"]) assert.equal(validEmail(bad), false, bad);
  assert.equal(validPhone("341 555-0000"), true);
  assert.equal(validPhone("1234"), false);

  assert.equal(safeReturn("/checkout"), "/checkout");
  for (const bad of ["https://malo.com", "//malo.com", "/\\malo.com", undefined, ""]) assert.equal(safeReturn(bad), "/cuenta", String(bad));
});
