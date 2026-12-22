import type { Metadata } from "next";
import { CallbackForm, LeadForm } from "../contact-form";
import { getContact } from "../business";
import { Animated } from "../design-motion";
import { HousePreview } from "../hero";
import { Reputation } from "../reputation";
import { Faq, Monitoring } from "../services";
import { ActionLink, asset, Icon, SectionLabel } from "../ui";

export const metadata: Metadata = { title: "Alarmas para casa en Rosario" };

const perks = [
  "Monitoreo las 24 horas, los 365 días",
  "Instalación y servicio técnico de JALP",
  "Tu alarma comunica por línea, radio, GPRS o internet",
];

const included = [
  ["siren", "Alarma con sensores", "En puertas, ventanas y ambientes, con sirena y teclado."],
  ["camera", "Cámaras", "Las ves desde el celular, estés donde estés."],
  ["fire", "Detectores de humo y gas", "Aviso temprano, también cuando no hay nadie."],
  ["panic", "Pulsador de emergencia", "Para pedir ayuda sin hacer ruido."],
];

export default async function HomeAlarmsLanding() {
  const contact = await getContact();
  return (
    <div className="landing">
      <header className="landing-header">
        <div className="container">
          <img src={asset("jalp-logo.png")} width={118} height={60} alt="JALP Security" />
          <a href={contact.phoneUrl}>
            <span>Llamanos</span>
            <span className="landing-phone-icon"><Icon name="phone" /></span>
            <strong>{contact.phone}</strong>
          </a>
        </div>
      </header>
      <main>
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="container landing-hero-grid">
            <div className="section-intro">
              <SectionLabel>Alarmas monitoreadas · Rosario y la región</SectionLabel>
              <h1 id="landing-title">Alarma monitoreada para tu casa, <em>en Rosario.</em></h1>
              <p className="body-copy">Diseñamos el sistema para tu casa, lo instalamos y lo monitoreamos. Si pasa algo, la central recibe la señal y actúa.</p>
              <ul className="landing-perks">
                {perks.map((perk) => <li key={perk}><span><Icon name="check" /></span>{perk}</li>)}
              </ul>
              <p className="hero-rating">
                <Icon name="review-star" />
                <strong>4,8 en Google</strong>
                <span>· 177 reseñas de clientes</span>
              </p>
            </div>
            <LeadForm />
          </div>
        </section>
        <section className="section section--bone" aria-labelledby="includes-title">
          <div className="container landing-includes">
            <HousePreview />
            <div className="section-intro">
              <SectionLabel>Qué incluye</SectionLabel>
              <h2 id="includes-title">Un sistema pensado para <em>tu casa.</em></h2>
              <ul>
                {included.map(([icon, title, text]) => (
                  <li key={icon}>
                    <span><Icon name={icon} /></span>
                    <div><h3>{title}</h3><p>{text}</p></div>
                  </li>
                ))}
              </ul>
              <div className="landing-includes-action">
                <ActionLink href="#formulario">Pedir asesoramiento</ActionLink>
                <p>El sistema final se define en el relevamiento.</p>
              </div>
            </div>
          </div>
        </section>
        <Monitoring href="#formulario" />
        <Reputation />
        <Faq href="#formulario" />
        <section className="visit-banner landing-closing" aria-labelledby="closing-title">
          <Animated animation="closingArcs" className="visit-arcs"><Icon name="closing-arcs" /></Animated>
          <div className="container visit-grid">
            <div>
              <h2 id="closing-title">Empezá por un relevamiento, <em>sin compromiso.</em></h2>
              <p>Un asesor visita tu propiedad, te explica las opciones y te envía una propuesta.</p>
            </div>
            <CallbackForm id="closing-phone" label="¿Te llamamos?" placeholder="Tu teléfono" action="Llamame" />
          </div>
        </section>
      </main>
      <footer className="landing-footer">
        <div className="container">
          <p>© 2026 {contact.legalName} · {contact.address} · {contact.phone}</p>
          <ul><li>Privacidad</li><li>Términos</li></ul>
        </div>
      </footer>
      <div className="whatsapp-float">
        <Animated animation="whatsapp">
          <a href={contact.whatsapp} aria-label="Contactar a JALP Security por WhatsApp">
            <Icon name="whatsapp" />
          </a>
        </Animated>
      </div>
    </div>
  );
}
