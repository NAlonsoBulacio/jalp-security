import type { Metadata } from "next";
import { getContact } from "../../business";
import { consumerClaimsUrl, type Contact } from "../../content";
import { Breadcrumb } from "../../page-parts";
import { SectionLabel } from "../../ui";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: "Condiciones de compra en la tienda online de JALP Security: pagos, entregas, arrepentimiento y garantía.",
};

const sections = (contact: Contact): [id: string, title: string, paragraphs: string[]][] => [
  ["vendedor", "Quién vende", [
    `${contact.legalName}, con domicilio en ${contact.address}. Teléfono ${contact.phone}, correo ${contact.email}. Atención ${contact.hours.toLowerCase()}.`,
  ]],
  ["precios", "Precios y stock", [
    "Los precios están expresados en pesos argentinos y son los vigentes al momento de confirmar el pedido. La compra queda sujeta a la disponibilidad de stock.",
    "Si un producto se agota entre la confirmación y el pago, te avisamos y te ofrecemos otro producto o el reintegro del total.",
  ]],
  ["pagos", "Formas de pago", [
    "Mercado Pago: tarjetas de crédito, débito o dinero en cuenta. El pedido se confirma cuando Mercado Pago aprueba el pago.",
    "Transferencia bancaria: te enviamos los datos de la cuenta por correo y en la página del pedido. El pedido se confirma cuando se acredita la transferencia. Si no se acredita en 72 horas, podemos cancelar el pedido.",
  ]],
  ["entregas", "Entregas", [
    `Retiro sin costo en ${contact.address}, ${contact.hours.toLowerCase()}. Te avisamos por correo cuando el pedido esté listo.`,
    "Envío a domicilio: el costo y el día se coordinan con vos después de confirmar el pago, y no están incluidos en el total de la web.",
    "La instalación es un servicio opcional que se cotiza aparte.",
  ]],
  ["arrepentimiento", "Derecho de arrepentimiento", [
    "Podés revocar la compra dentro de los 10 días corridos desde la entrega del producto o desde la compra, lo que ocurra último, sin dar explicaciones (art. 34 de la Ley 24.240 y art. 1110 del Código Civil y Comercial).",
    `Para hacerlo, escribinos a ${contact.email} con tu nombre y el número de pedido.`,
    "El producto tiene que devolverse sin uso y con su embalaje. Los gastos de devolución corren por nuestra cuenta y el reintegro se hace por el mismo medio de pago.",
  ]],
  ["garantia", "Garantía", [
    "Los productos nuevos tienen la garantía legal de la Ley 24.240 por defectos de fabricación, además de la garantía del fabricante cuando corresponda. Para usarla, escribinos con tu número de pedido.",
  ]],
  ["datos", "Datos personales", [
    "Usamos tus datos solo para revisar tu solicitud de acceso a la tienda, procesar el pedido, coordinar la entrega y avisarte el estado de la compra. No los compartimos con terceros, salvo con Mercado Pago para procesar el pago.",
  ]],
];

export default async function TermsPage() {
  const contact = await getContact();
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb current="Términos y condiciones" />
          <div className="section-intro">
            <SectionLabel>Tienda JALP</SectionLabel>
            <h1 id="page-title">Términos y <em>condiciones</em></h1>
            <p className="lead">Condiciones de las compras hechas en la tienda online de JALP Security.</p>
          </div>
        </div>
      </section>
      <section className="page-section" aria-label="Condiciones de compra">
        <div className="container">
          <div className="legal-text">
          {sections(contact).map(([id, title, paragraphs]) => (
            <div key={id} id={id}>
              <h2>{title}</h2>
              {paragraphs.map((text) => <p key={text}>{text}</p>)}
            </div>
          ))}
          <div id="reclamos">
            <h2>Reclamos</h2>
            <p>Si tenés un problema con tu compra, escribinos a {contact.email}. También podés hacer un reclamo ante <a href={consumerClaimsUrl}>Defensa de las y los Consumidores</a>.</p>
          </div>
          </div>
        </div>
      </section>
    </div>
  );
}
