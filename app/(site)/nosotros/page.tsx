import type { Metadata } from "next";
import { getContact } from "../../business";
import { emailDraft } from "../../content";
import { Breadcrumb, CtaBanner, NumberedCards } from "../../page-parts";
import { Reviews } from "../../reputation";
import { ActionLink, asset, Icon, SectionLabel } from "../../ui";

export const metadata: Metadata = { title: "Sobre nosotros" };

export default async function AboutPage() {
  const contact = await getContact();
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb current="Sobre nosotros" />
          <div className="about-intro">
            <div className="section-intro">
              <SectionLabel>Sobre nosotros</SectionLabel>
              <h1 id="page-title">Una empresa de acá, <em>con nombre y dirección.</em></h1>
              <p className="lead">Desde 2006, diseñamos, instalamos y mantenemos sistemas de seguridad para casas, comercios, edificios y empresas de Rosario y la región.</p>
              <ActionLink href="/servicios" variant="outline">Conocer los servicios</ActionLink>
            </div>
            <div className="brand-card">
              <Icon name="brand-arcs" className="brand-arcs" />
              <div className="brand-plate">
                <img src={asset("jalp-logo.png")} width={234} height={120} alt="JALP Security, seguridad y sistemas" />
              </div>
              <p><a href={contact.maps}>{contact.address}</a></p>
            </div>
          </div>
        </div>
      </section>
      <section className="page-section" aria-labelledby="work-title">
        <div className="container">
          <SectionLabel>Cómo trabajamos</SectionLabel>
          <h2 id="work-title">Primero miramos, <em>después proponemos.</em></h2>
          <NumberedCards cards={[
            ["Relevamos tu propiedad", "Un asesor visita el lugar para entender qué necesitás proteger."],
            ["Diseñamos e instalamos", "Te explicamos las opciones y armamos una propuesta según el lugar."],
            ["Monitoreamos y mantenemos", "La central opera las 24 horas, los 365 días. También brindamos servicio técnico."],
          ]} />
        </div>
      </section>
      <section className="page-section page-section--bone" id="trabaja-con-nosotros" aria-labelledby="jobs-title">
        <div className="container">
          <SectionLabel>Trabajá con nosotros</SectionLabel>
          <h2 id="jobs-title">¿Querés sumarte <em>al equipo?</em></h2>
          <p className="lead">Mandanos tu currículum a <a href={`mailto:${contact.email}`}>{contact.email}</a>. Adjuntá el archivo al correo antes de enviarlo.</p>
          <ActionLink
            className="jobs-action"
            variant="dark"
            href={emailDraft(contact.email, "Currículum: trabajá con nosotros", "Hola, quisiera sumarme a JALP Security. Adjunto mi currículum.\n\nNombre:\nTeléfono:\nPuesto de interés:")}
          >
            Enviar mi CV
          </ActionLink>
        </div>
      </section>
      <section className="reputation about-reviews" aria-labelledby="reviews-title">
        <div className="container">
          <div className="about-reviews-header">
            <div>
              <SectionLabel>Reseñas de Google</SectionLabel>
              <h2 id="reviews-title">Qué dicen nuestros clientes</h2>
            </div>
            <a className="about-score" href={contact.maps}>
              <strong>4,8</strong>
              <span>
                <span className="about-stars" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((star) => <Icon key={star} name="review-star" />)}
                </span>
                177 reseñas de clientes
              </span>
            </a>
          </div>
          <Reviews />
        </div>
      </section>
      <CtaBanner />
    </div>
  );
}
