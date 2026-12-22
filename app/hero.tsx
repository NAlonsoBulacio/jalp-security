import type { CSSProperties } from "react";
import { getContact } from "./business";
import { Animated, type AnimationName } from "./design-motion";
import { CallbackForm } from "./contact-form";
import { ActionLink, Icon, ResponsiveArtwork, SectionLabel } from "./ui";

const planLayers: {
  animation: AnimationName;
  inset: string;
  artworkInset?: string;
}[] = [
  { animation: "planOutline", inset: "12.5% 7.44%", artworkInset: "-0.32% -0.17%" },
  { animation: "planLiving", inset: "12.5% 56.2% 38.89% 7.44%", artworkInset: "-0.5% -0.4%" },
  { animation: "planGarage", inset: "61.11% 7.44% 12.5% 66.94%", artworkInset: "-0.92% -0.56%" },
  { animation: "planHall", inset: "61.11% 33.06% 38.89% 61.98%", artworkInset: "-0.145cqw -2.92%" },
  { animation: "planEntry", inset: "84.52% 38.02% 12.5% 48.76%", artworkInset: "-8.16% -0.55% -7.07%" },
  { animation: "planCameraCone", inset: "18.06% 64.88% 43.06% 10.74%" },
  { animation: "planGarageCone", inset: "65.97% 10.74% 18.06% 71.49%" },
  { animation: "planCamera", inset: "15.97% 88.02% 79.86% 9.5%" },
  { animation: "planGarageSensor", inset: "79.86% 9.5% 15.97% 88.02%" },
  { animation: "planDoorSensor", inset: "85.42% 43.39% 10.42% 54.13%" },
  { animation: "planControl", inset: "28.82% 29.96% 64.93% 66.32%", artworkInset: "-3.89%" },
  { animation: "planControlLight", inset: "30.9% 31.2% 67.01% 67.56%" },
  { animation: "planKeypad", inset: "43.75% 56.2% 47.22% 40.5%" },
  { animation: "planKeypadSignal", inset: "41.67% 49.95% 45.14% 45.87%", artworkInset: "-1.84% -3.46%" },
];

const rooms = [
  { label: "Living", x: 60, y: 142, animation: "roomLiving" },
  { label: "Dormitorio", x: 60, y: 222, animation: "roomBedroom" },
  { label: "Cocina", x: 364, y: 50, animation: "roomKitchen" },
  { label: "Cochera", x: 340, y: 188, animation: "roomGarage" },
  { label: "Ingreso", x: 246, y: 222, animation: "roomEntry" },
] as const;

const events = [
  { time: "22:41", source: "Puerta de ingreso", status: "Cerrada", animation: "eventDoor" },
  { time: "22:41", source: "Sensor del living", status: "Sin movimiento", animation: "eventLiving" },
  { time: "22:40", source: "Central JALP", status: "Señal recibida", animation: "eventCentral" },
] as const;

export function HousePreview() {
  return (
    <Animated animation="house" className="house-card">
      <div className="house-header">
        <strong>Casa · sistema armado</strong>
        <span className="house-online">
          <Animated as="span" animation="online">
            <ResponsiveArtwork name="online-dot" mobile="online-dot-mobile" />
          </Animated>
          En línea
        </span>
      </div>
      <div className="house-plan" aria-label="Plano ilustrativo de una casa con sensores" role="img">
        {planLayers.map(({ animation, inset, artworkInset }, index) => (
          <Animated
            key={animation}
            animation={animation}
            className="plan-layer"
            style={{ inset, "--artwork-inset": artworkInset } as CSSProperties}
          >
            <ResponsiveArtwork name={`plan-${index + 1}`} mobile={`plan-mobile-${index + 1}`} />
          </Animated>
        ))}
        {rooms.map(({ label, x, y, animation }) => (
          <Animated
            key={label}
            animation={animation}
            className="plan-label"
            style={{ left: `${x / 4.84}%`, top: `${y / 2.88}%` }}
          >
            {label}
          </Animated>
        ))}
      </div>
      <ul className="house-events" aria-label="Eventos de ejemplo">
        {events.map(({ time, source, status, animation }) => (
          <li key={source}>
            <Animated animation={animation} className="house-event">
              <time>{time}</time>
              <span>{source}</span>
              {animation === "eventCentral" ? (
                <Animated as="span" animation="eventStatus" className="house-status house-status--received">
                  {status}
                </Animated>
              ) : <span className="house-status">{status}</span>}
            </Animated>
          </li>
        ))}
      </ul>
    </Animated>
  );
}

export async function Hero() {
  const contact = await getContact();
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <Animated animation="heroArcs" className="hero-arcs"><Icon name="hero-arcs" /></Animated>
        <div className="hero-ellipse-position" aria-hidden="true">
          <Animated animation="heroEllipse">
            <div className="hero-ellipse-rotation"><Icon name="hero-ellipse" /></div>
          </Animated>
        </div>
        <div className="container hero-grid">
          <div className="hero-message">
            <SectionLabel>Seguridad electrónica · Rosario, desde 2006</SectionLabel>
            <h1 id="hero-title">Tu casa y tu empresa, monitoreadas <em>las 24 horas.</em></h1>
            <p className="body-copy">
              Diseñamos, instalamos y mantenemos sistemas de alarma, cámaras y control de accesos. Nuestra central recibe cada señal, todos los días del año.
            </p>
            <div className="hero-actions">
              <ActionLink href="/contacto">Pedir asesoramiento</ActionLink>
              <ActionLink href="#monitoreo" variant="text">Ver cómo funciona</ActionLink>
            </div>
            <a href="#empresa" className="hero-rating">
              <Icon name="review-star" />
              <strong>4,8 en Google</strong>
              <span>· 177 reseñas de clientes</span>
            </a>
            <CallbackForm />
          </div>
          <HousePreview />
        </div>
      </section>
      <div className="container key-facts">
        <dl>
          <div><dt>En Rosario</dt><dd>Desde 2006</dd></div>
          <div><dt>Monitoreo</dt><dd>Los 365 días, las 24 horas</dd></div>
          <div><dt>Tu alarma comunica por</dt><dd>Línea, radio, GPRS e internet</dd></div>
          <div><dt>Estamos en</dt><dd><a href={contact.maps}>{contact.address.split(",")[0]}</a></dd></div>
        </dl>
      </div>
    </>
  );
}

const services = ["Alarmas", "Cámaras", "Control de accesos", "Incendio y gas", "Porteros", "Control de rondas", "Servicio técnico", "Monitoreo 24/365"];

export function ServiceTicker() {
  return (
    <div className="service-ticker">
      <span className="sr-only">{services.join(" · ")}</span>
      <div aria-hidden="true">
        <Animated animation="ticker" className="ticker-track">
          {[0, 1].map((copy) => (
            <div className="ticker-list" key={copy}>
              {services.map((service, index) => {
                const number = copy * services.length + index + 1;
                return (
                  <span className="ticker-item" key={service}>
                    {service}
                    <ResponsiveArtwork name={`ticker-${number}`} mobile={`ticker-mobile-${number}`} />
                  </span>
                );
              })}
            </div>
          ))}
        </Animated>
      </div>
    </div>
  );
}
