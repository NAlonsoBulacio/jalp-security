import { after } from "next/server";
import nodemailer, { type Transporter } from "nodemailer";
import { getContact, getTransferDetails } from "./business";
import { formatPrice, type Contact } from "./content";
import { siteUrl, type Order } from "./orders";

let transport: Transporter | undefined;

/** False when there is no SMTP server; throws when the server fails. Logs never carry the recipient or the content. */
async function send(to: string, subject: string, html: string, replyTo: string) {
  if (!process.env.SMTP_HOST) {
    console.info(`[correo] SMTP sin configurar, no se envió «${subject}»`);
    return false;
  }
  const port = Number(process.env.SMTP_PORT || 465);
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 10_000, // The admin panel waits for the invites to go out.
  });
  await transport.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, replyTo, to, subject, html });
  console.info(`[correo] enviado «${subject}»`);
  return true;
}

/** Only the code: the error's text carries the recipient's address. */
export function logMailError(error: unknown) {
  const { code, responseCode, name } = error as { code?: string; responseCode?: number; name?: string };
  console.error("[correo] no se pudo enviar", code ?? name, responseCode ?? "");
}

function escape(text: string) {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

const font = "font-family:Arial,Helvetica,sans-serif;";

function button(href: string, label: string) {
  return `<a href="${href}" style="${font}display:inline-block;padding:14px 26px;border-radius:999px;background:#f9b129;color:#171717;font-weight:bold;font-size:15px;text-decoration:none">${label}</a>`;
}

function rows(pairs: [string, string][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${font}font-size:14px;border-collapse:collapse">${pairs.map(([label, value]) => `
    <tr><td style="padding:8px 0;border-bottom:1px solid #e2ddd2;color:#5d584e">${label}</td><td style="padding:8px 0;border-bottom:1px solid #e2ddd2;text-align:right;font-weight:bold">${value}</td></tr>`).join("")}</table>`;
}

function itemsTable(order: Order) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${font}font-size:14px;border-collapse:collapse;margin:8px 0 4px">
    ${order.items.map((item) => `<tr>
      <td style="padding:10px 0;border-bottom:1px solid #e2ddd2">${item.quantity} × ${escape(item.name)}</td>
      <td style="padding:10px 0;border-bottom:1px solid #e2ddd2;text-align:right;white-space:nowrap">${formatPrice(item.price * item.quantity)}</td>
    </tr>`).join("")}
    <tr><td style="padding:12px 0;font-weight:bold">Total</td><td style="padding:12px 0;text-align:right;font-weight:bold;font-size:17px">${formatPrice(order.total)}</td></tr>
  </table>`;
}

function deliveryText(order: Order, contact: Contact) {
  return order.delivery === "envio" ? `Envío a ${escape(order.address)}` : `Retiro en ${contact.address}`;
}

function layout(contact: Contact, title: string, body: string) {
  return `<!doctype html><html lang="es"><body style="margin:0;padding:0;background:#f4f1ea">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ea"><tr><td align="center" style="padding:32px 16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden">
      <tr><td style="background:#ffffff;padding:24px 32px 20px"><img src="${siteUrl}/figma/jalp-logo.png" alt="JALP Security" height="44" style="display:block;height:44px"></td></tr>
      <tr><td style="height:4px;background:#f9b129;font-size:0;line-height:0">&nbsp;</td></tr>
      <tr><td style="${font}padding:32px;color:#171717;font-size:15px;line-height:1.55">
        <h1 style="${font}margin:0 0 16px;font-size:24px;line-height:1.2">${title}</h1>
        ${body}
      </td></tr>
      <tr><td style="${font}padding:20px 32px;background:#171717;color:#b8b2a6;font-size:12.5px;line-height:1.6">
        ${contact.legalName} · ${contact.address}<br>${contact.phone} · <a href="mailto:${contact.email}" style="color:#f9b129">${contact.email}</a><br>${contact.hours}<br>
        <a href="${siteUrl}/terminos" style="color:#b8b2a6">Términos y condiciones</a>
      </td></tr>
    </table>
  </td></tr></table></body></html>`;
}

function orderLink(order: Order) {
  return `<p style="margin:24px 0 0">${button(`${siteUrl}/pedido/${order.id}`, "Ver mi pedido")}</p>`;
}

function hello({ name }: { name: string }) {
  return paragraph(`Hola ${escape(name.split(" ")[0])},`);
}

function paragraph(text: string) {
  return `<p style="margin:0 0 16px">${text}</p>`;
}

const customerMail = {
  created: (order: Order, contact: Contact, transfer: [string, string][]) => [
    `Pedido #${order.number}: datos para transferir`,
    layout(contact, `Recibimos tu pedido #${order.number}`, `${hello(order)}
      <p style="margin:0 0 16px">Para confirmarlo, transferí <strong>${formatPrice(order.total)}</strong> a esta cuenta:</p>
      ${rows(transfer)}
      <p style="margin:16px 0">Después, respondé este correo con el comprobante o envialo por WhatsApp. Cuando lo acreditemos, te avisamos.</p>
      ${itemsTable(order)}
      <p style="margin:8px 0 0;color:#5d584e;font-size:14px">${deliveryText(order, contact)}</p>
      ${orderLink(order)}`),
  ],
  paid: (order: Order, contact: Contact, transfer: [string, string][]) => [
    `Pago confirmado: pedido #${order.number}`,
    layout(contact, "¡Gracias por tu compra!", `${hello(order)}
      <p style="margin:0 0 16px">Confirmamos el pago de tu pedido <strong>#${order.number}</strong>. ${order.delivery === "envio"
        ? "Te contactamos para coordinar el envío."
        : `Te avisamos cuando esté listo para retirar en ${contact.address}.`}</p>
      ${itemsTable(order)}
      <p style="margin:8px 0 0;color:#5d584e;font-size:14px">${deliveryText(order, contact)}</p>
      <p style="margin:16px 0 0">¿Querés que lo instalemos? Respondé este correo y lo coordinamos.</p>
      ${orderLink(order)}`),
  ],
  shipped: (order: Order, contact: Contact, transfer: [string, string][]) => [
    order.delivery === "envio" ? `Tu pedido #${order.number} está en camino` : `Tu pedido #${order.number} está listo para retirar`,
    layout(contact, order.delivery === "envio" ? "Tu pedido está en camino" : "Tu pedido está listo", `${hello(order)}
      <p style="margin:0 0 16px">${order.delivery === "envio"
        ? `Despachamos tu pedido <strong>#${order.number}</strong> a ${escape(order.address)}.`
        : `Podés retirar tu pedido <strong>#${order.number}</strong> en ${contact.address}, ${contact.hours.toLowerCase()}.`}</p>
      ${itemsTable(order)}
      <p style="margin:16px 0 0">Cualquier duda, respondé este correo o llamanos al ${contact.phone}.</p>`),
  ],
  cancelled: (order: Order, contact: Contact, transfer: [string, string][]) => [
    `Pedido #${order.number} cancelado`,
    layout(contact, `Cancelamos tu pedido #${order.number}`, `${hello(order)}
      <p style="margin:0 0 16px">Tu pedido fue cancelado. Si ya habías pagado, nos comunicamos para la devolución.</p>
      ${itemsTable(order)}
      <p style="margin:16px 0 0">Si creés que es un error, respondé este correo o llamanos al ${contact.phone}.</p>`),
  ],
} satisfies Record<string, (order: Order, contact: Contact, transfer: [string, string][]) => string[]>;

function adminMail(order: Order, contact: Contact, headline: string) {
  return layout(contact, headline, `
    ${rows([
      ["Cliente", escape(order.name)],
      ["Correo", escape(order.email)],
      ["Teléfono", escape(order.phone)],
      ["Pago", order.paymentMethod === "transfer" ? "Transferencia" : "Mercado Pago"],
      ["Entrega", deliveryText(order, contact)],
    ])}
    ${order.notes ? `<p style="margin:16px 0 0"><strong>Notas:</strong> ${escape(order.notes)}</p>` : ""}
    ${itemsTable(order)}
    <p style="margin:24px 0 0">${button(`${siteUrl}/admin`, "Abrir el panel")}</p>`);
}

/** Emails the customer (and the store, for new sales) after the response is sent; a mail failure never breaks the order. */
// Edited in the admin panel: escaped before it goes into the HTML.
function escapeContact(raw: Contact) {
  return Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, escape(value)])) as Contact;
}

export function notify(event: keyof typeof customerMail, order: Order) {
  after(async () => {
    const [raw, transfer] = await Promise.all([getContact(), getTransferDetails()]);
    const contact = escapeContact(raw);
    const [subject, html] = customerMail[event](order, contact, transfer.map(([label, value]) => [label, escape(value)]));
    const admin = process.env.ADMIN_EMAIL || raw.email;
    const jobs = [send(order.email, subject, html, raw.email)];
    if (event === "created") jobs.push(send(admin, `Nuevo pedido #${order.number} por transferencia`, adminMail(order, contact, `Nuevo pedido #${order.number}: esperando transferencia`), raw.email));
    if (event === "paid" && order.paymentMethod === "mercadopago") jobs.push(send(admin, `Nueva venta #${order.number} con Mercado Pago`, adminMail(order, contact, `Nueva venta #${order.number}: pago aprobado`), raw.email));
    for (const result of await Promise.allSettled(jobs)) {
      if (result.status === "rejected") logMailError(result.reason);
    }
  });
}

type Recipient = { id: string; name: string; email: string };

const accountMail = {
  request: (customer: Recipient, contact: Contact) => [
    "Recibimos tu solicitud",
    layout(contact, "Recibimos tu solicitud", `${hello(customer)}${paragraph("El equipo de JALP Security va a revisar tus datos. Te avisaremos por correo cuando puedas ingresar a la tienda.")}`),
  ],
  invite: (customer: Recipient, contact: Contact, link: string) => [
    "Activá tu cuenta de JALP Security",
    layout(contact, "Aprobamos tu acceso a la tienda", `${hello(customer)}${paragraph("Para activar tu cuenta, creá tu contraseña. El enlace vale por 72 horas y se puede usar una sola vez.")}
      <p style="margin:24px 0">${button(link, "Crear mi contraseña")}</p>
      <p style="margin:0;color:#5d584e;font-size:14px">Si el enlace venció, pedí uno nuevo desde «Olvidé mi contraseña».</p>`),
  ],
  approved: (customer: Recipient, contact: Contact) => [
    "Ya podés ingresar a la tienda",
    layout(contact, "Ya podés ingresar a la tienda", `${hello(customer)}${paragraph("Tu cuenta de JALP Security tiene acceso a la tienda. Ingresá con tu correo y la contraseña de siempre.")}
      <p style="margin:24px 0 0">${button(`${siteUrl}/cuenta?volver=/equipos`, "Ingresar a la tienda")}</p>`),
  ],
  reset: (customer: Recipient, contact: Contact, link: string) => [
    "Restablecé tu contraseña",
    layout(contact, "Restablecé tu contraseña", `${hello(customer)}${paragraph("Pediste una contraseña nueva para tu cuenta. El enlace vale por una hora y se puede usar una sola vez.")}
      <p style="margin:24px 0">${button(link, "Elegir contraseña nueva")}</p>
      <p style="margin:0;color:#5d584e;font-size:14px">Si no lo pediste, ignorá este correo: tu contraseña no cambia.</p>`),
  ],
} satisfies Record<string, (customer: Recipient, contact: Contact, link: string) => string[]>;

/** Sends an account email now. False when there is no SMTP server. */
export async function mailAccount(event: keyof typeof accountMail, customer: Recipient, link = "") {
  const raw = await getContact();
  const [subject, html] = accountMail[event](customer, escapeContact(raw), link);
  return send(customer.email, subject, html, raw.email);
}

/** Sends an account email after the response, like the order emails. */
export function notifyAccount(event: keyof typeof accountMail, customer: Recipient, link: string) {
  after(() => mailAccount(event, customer, link).catch(logMailError));
}

/** Confirms a new access request to the customer and tells the store, after the response. */
export function notifyRequest(customer: Recipient) {
  after(async () => {
    const raw = await getContact();
    const html = layout(escapeContact(raw), "Nueva solicitud de acceso", `${paragraph(`<strong>${escape(customer.name)}</strong> pidió acceso a la tienda. Revisá sus datos para aprobar o rechazar la solicitud.`)}
      <p style="margin:24px 0 0">${button(`${siteUrl}/admin?ver=clientes&usuario=${customer.id}`, "Ver la solicitud")}</p>`);
    const jobs = [mailAccount("request", customer), send(process.env.ADMIN_EMAIL || raw.email, "Nueva solicitud de acceso a la tienda", html, raw.email)];
    for (const result of await Promise.allSettled(jobs)) {
      if (result.status === "rejected") logMailError(result.reason);
    }
  });
}
