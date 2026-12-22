import type { Metadata } from "next";
import { ContactForm } from "../../contact-form";
import { getContact } from "../../business";
import { Breadcrumb, NumberedCards } from "../../page-parts";
import { SectionLabel } from "../../ui";

export const metadata: Metadata = { title: "Contacto" };

export default async function ContactPage() {
  const contact = await getContact();
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb current="Contacto" />
          <div className="contact-page-grid">
            <div className="section-intro">
              <SectionLabel>Contacto</SectionLabel>
              <h1 id="page-title">Hablemos de lo que <em>necesitás proteger.</em></h1>
              <p className="lead">Un asesor te responde en horario comercial y, si hace falta, coordina una visita. Sin compromiso.</p>
              <dl className="contact-details">
                <div><dt>Teléfono</dt><dd><a href={contact.phoneUrl}>{contact.phone}</a></dd></div>
                <div><dt>Dirección</dt><dd><a href={contact.maps}>{contact.address}</a></dd></div>
                <div><dt>Horario</dt><dd>{contact.hours}</dd></div>
                <div><dt>Email</dt><dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd></div>
              </dl>
              <div className="support-card">
                <SectionLabel>Ya soy cliente</SectionLabel>
                <h2>¿Necesitás servicio técnico?</h2>
                <p>Antes de completar el formulario, elegí «Ya soy cliente: servicio técnico». Contanos qué está pasando con tu sistema.</p>
              </div>
            </div>
            <ContactForm page />
          </div>
        </div>
      </section>
      <section className="page-section" aria-labelledby="next-title">
        <div className="container">
          <SectionLabel>Después de enviar</SectionLabel>
          <h2 id="next-title">Cómo sigue tu consulta</h2>
          <NumberedCards cards={[
            ["Leemos tu mensaje", "Contanos si querés un sistema nuevo o si necesitás ayuda con uno que ya tenés."],
            ["Te contactamos", "Un asesor te responde en horario comercial, de lunes a viernes de 8:30 a 18:00."],
            ["Definimos el próximo paso", "Si hace falta, coordinamos una visita para conocer tu propiedad o revisar tu sistema."],
          ]} />
        </div>
      </section>
    </div>
  );
}
