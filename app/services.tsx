import { contact } from "./content";
import { ContactForm } from "./contact-form";
import { Animated } from "./design-motion";
import { ActionLink, Icon, SectionLabel } from "./ui";

const cases = [
  {
    title: "Casas y departamentos",
    description: "Se activa fácil, avisa a tiempo y la seguís desde el celular.",
    systems: [
      "Alarma monitoreada contra robo y asalto",
      "Cámaras que ves desde el celular",
      "Detectores de humo y fuga de gas",
      "Pulsador de emergencia y controles",
    ],
    action: "Asesoramiento para mi casa",
  },
  {
    title: "Comercios y oficinas",
    description: "Para saber qué pasa con el local abierto y cerrado.",
    systems: ["Alarma monitoreada", "Cámaras y grabación digital", "Control de accesos", "Pulsador de emergencia"],
    action: "Asesoramiento para mi comercio",
  },
  {
    title: "Edificios y consorcios",
    description: "Ingresos, cocheras y espacios comunes con un solo proveedor.",
    systems: ["Control de accesos", "Cámaras en espacios comunes", "Porteros y video porteros", "Detección de incendio y gas"],
    action: "Asesoramiento para mi edificio",
  },
  {
    title: "Industrias y empresas",
    description: "Sistemas a medida, con mantenimiento programado.",
    systems: ["Monitoreo 24 horas", "Cámaras y grabación digital", "Control de rondas", "Detección de incendio y gas"],
    action: "Asesoramiento para mi empresa",
  },
];

const systemLabels = [
  ["siren", "Alarmas contra robo y asalto"],
  ["headset", "Monitoreo 24 horas"],
  ["camera", "Cámaras y grabación digital"],
  ["key", "Control de accesos"],
  ["fire", "Detección de incendio y gas"],
  ["intercom", "Porteros y video porteros"],
  ["route", "Control de rondas"],
  ["tool", "Servicio técnico"],
];

function DisclosureIcon() {
  return (
    <span className="disclosure-icon" aria-hidden="true">
      <Icon name="chevron-down" className="disclosure-down" />
      <Icon name="chevron-up" className="disclosure-up" />
    </span>
  );
}

export function Solutions() {
  return (
    <section className="section section--bone" id="soluciones" aria-labelledby="solutions-title">
      <div className="container">
        <div className="split-grid solutions-grid">
          <div className="section-intro solutions-intro">
            <SectionLabel>Soluciones</SectionLabel>
            <h2 id="solutions-title">Un sistema pensado para <em>cada lugar.</em></h2>
            <p className="body-copy">
              Antes de proponerte algo, un asesor releva tu propiedad. Estos son los casos que resolvemos todos los días.
            </p>
            <aside className="survey-card">
              <Icon className="survey-arcs" name="survey-arcs" />
              <div>
                <p className="survey-kicker">Seguridad &amp; sistemas</p>
                <h3>Primero miramos, después proponemos.</h3>
                <p>Un asesor releva tu propiedad antes de recomendarte un sistema.</p>
                <ActionLink href="#contacto" variant="dark">Pedir relevamiento</ActionLink>
              </div>
            </aside>
          </div>
          <div className="solution-cases">
            {cases.map(({ title, description, systems, action }, index) => (
              <details name="solution-cases" open={index === 0} className="solution-case" key={title}>
                <summary className="disclosure-summary">
                  <span className="case-heading">
                    <span className="case-title">{title}</span>
                    <span className="case-teaser">{description}</span>
                  </span>
                  <DisclosureIcon />
                </summary>
                <div className="case-details">
                  <p className="case-description">{description}</p>
                  <div className="case-panel">
                    <p>Un sistema típico incluye</p>
                    <ul>
                      {systems.map((system) => (
                        <li key={system}><Icon name="check" />{system}</li>
                      ))}
                    </ul>
                    <div className="case-actions">
                      <ActionLink href="#contacto">{action}</ActionLink>
                      <ActionLink href="#equipos" variant="text">
                        {index === 0 ? "Ver equipos para casa" : "Ver equipos"}
                      </ActionLink>
                    </div>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </div>
        <div className="systems-card">
          <div>
            <h3>También instalamos y mantenemos</h3>
            <p>Todo con el mismo proveedor y el mismo servicio técnico.</p>
          </div>
          <ul>
            {systemLabels.map(([icon, label]) => (
              <li key={icon}><Icon name={icon} />{label}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const steps = [
  {
    title: "Detecta",
    detail: "Un sensor, un pulsador o un detector de humo registra el evento en tu propiedad.",
    number: "monitorStepOne",
    text: "monitorTextOne",
  },
  {
    title: "Transmite",
    detail: "El panel envía la señal a la central por la vía que esté disponible.",
    number: "monitorStepTwo",
    text: "monitorTextTwo",
  },
  {
    title: "Verificamos",
    detail: "Un operador evalúa el evento y sigue el protocolo que acordamos con vos.",
    number: "monitorStepThree",
    text: "monitorTextThree",
  },
  {
    title: "Actuamos",
    detail: "Avisamos a tus contactos y damos intervención a las fuerzas de seguridad cuando corresponde.",
    number: "monitorStepFour",
    text: "monitorTextFour",
  },
] as const;

export function Monitoring() {
  return (
    <section className="section" id="monitoreo" aria-labelledby="monitor-title">
      <div className="container">
        <div className="wide-section-header monitor-heading">
          <div className="section-intro">
            <SectionLabel>Monitoreo</SectionLabel>
            <h2 id="monitor-title">Qué pasa cuando tu alarma <em>se dispara.</em></h2>
          </div>
          <p className="body-copy">Una alarma sin monitoreo solo hace ruido. Con monitoreo, alguien la recibe y actúa.</p>
        </div>
        <div className="monitor-panel">
          <div className="monitor-central">
            <div>
              <p className="monitor-score">24/365</p>
              <p className="monitor-caption">Una central recibiendo señales todos los días del año.</p>
            </div>
            <Animated animation="monitorAlert" className="monitor-notice">
              <div className="monitor-notice-icon"><Icon name="alert-signal" /></div>
              <div>
                <div className="monitor-notice-heading"><strong>Aviso de JALP</strong><span>ahora</span></div>
                <p>Se activó el sensor del living. Te estamos llamando para verificar.</p>
              </div>
            </Animated>
          </div>
          <ol className="monitor-steps">
            {steps.map(({ title, detail, number, text }, index) => (
              <li className="monitor-step" key={title}>
                <div className="monitor-step-marker">
                  <Animated as="span" animation={number} className="monitor-step-number">{index + 1}</Animated>
                </div>
                <Animated animation={text} className="monitor-step-copy">
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </Animated>
              </li>
            ))}
          </ol>
          <div className="monitor-foot">
            <p>Tu alarma comunica con la central por línea telefónica, radio, GPRS e internet.</p>
            <ActionLink href="#contacto" variant="outline-light">Sumar monitoreo a mi alarma</ActionLink>
          </div>
        </div>
      </div>
    </section>
  );
}

const questions = [
  [
    "¿Necesito una línea telefónica fija?",
    "No. Tu alarma también puede comunicar por radio, GPRS o internet. En el relevamiento definimos qué vía conviene para tu propiedad.",
  ],
  [
    "Ya tengo una alarma instalada. ¿Le puedo sumar monitoreo?",
    "Podemos revisar tu sistema actual para confirmar si es compatible y qué vía de comunicación conviene.",
  ],
  [
    "¿Trabajan fuera de Rosario?",
    "Atendemos en Rosario y la región. Escribinos con tu localidad para confirmar la cobertura.",
  ],
  [
    "¿Cómo sigue después de pedir asesoramiento?",
    "Un asesor te responde en horario comercial. Si hace falta, coordina una visita para relevar tu propiedad, explicarte las opciones y enviarte una propuesta.",
  ],
];

export function Faq() {
  return (
    <section className="section" id="preguntas-frecuentes" aria-labelledby="faq-title">
      <div className="container split-grid">
        <div className="section-intro">
          <SectionLabel>Preguntas frecuentes</SectionLabel>
          <h2 id="faq-title">Lo que más <em>nos preguntan.</em></h2>
          <p className="body-copy">Si tu duda no está acá, escribinos y te respondemos.</p>
          <ActionLink href="#contacto" variant="outline">Hacer una consulta</ActionLink>
        </div>
        <div className="faq-list">
          {questions.map(([question, answer], index) => (
            <details className="faq-item" name="frequent-questions" key={question} open={index === 0}>
              <summary className="disclosure-summary">{question}<DisclosureIcon /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function VisitBanner() {
  return (
    <section className="visit-banner" aria-labelledby="visit-title">
      <Animated animation="closingArcs" className="visit-arcs"><Icon name="closing-arcs" /></Animated>
      <div className="container visit-grid">
        <div>
          <h2 id="visit-title">Empezá por un relevamiento, <em>sin compromiso.</em></h2>
          <p>Un asesor visita tu propiedad, te explica las opciones y te envía una propuesta.</p>
        </div>
        <div className="visit-actions">
          <ActionLink href="#contacto" variant="dark">Pedir asesoramiento</ActionLink>
          <a href={contact.phoneUrl}>o llamá al {contact.phone}</a>
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  return (
    <section className="section" id="contacto" aria-labelledby="contact-title">
      <div className="container contact-grid">
        <div className="section-intro">
          <SectionLabel>Contacto</SectionLabel>
          <h2 id="contact-title">Hablemos de lo que necesitás <em>proteger.</em></h2>
          <p className="body-copy">Un asesor te responde en horario comercial y, si hace falta, coordina una visita. Sin compromiso.</p>
          <dl className="contact-details">
            <div><dt>Teléfono</dt><dd><a href={contact.phoneUrl}>{contact.phone}</a></dd></div>
            <div><dt>Dirección</dt><dd><a href={contact.maps}>{contact.address}</a></dd></div>
            <div><dt>Horario</dt><dd>{contact.hours}</dd></div>
            <div><dt>Email</dt><dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd></div>
          </dl>
          <p className="contact-company">JALP Security S.R.L. · En Rosario desde 2006</p>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
