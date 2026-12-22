import type { Metadata } from "next";
import { getContact } from "../../business";
import { faqTopics } from "../../content";
import { Breadcrumb, CtaBanner } from "../../page-parts";
import { SectionLabel } from "../../ui";

export const metadata: Metadata = { title: "Preguntas frecuentes" };

const number = (index: number) => String(index + 1).padStart(2, "0");

export default async function FaqPage() {
  const contact = await getContact();
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb current="Preguntas frecuentes" />
          <div className="section-intro">
            <SectionLabel>Ayuda</SectionLabel>
            <h1 id="page-title">Preguntas frecuentes</h1>
            <p className="lead">Respuestas sobre alarmas, monitoreo, instalación y equipos de seguridad.</p>
          </div>
        </div>
      </section>
      <div className="page-section">
        <div className="container faq-page">
          <nav className="faq-index" aria-labelledby="index-title">
            <p className="section-label" id="index-title"><img className="icon" src="/figma/signal.svg" alt="" />En esta página</p>
            <ol>
              {faqTopics.map(({ id, title }, index) => (
                <li key={id}><a href={`#${id}`}><span aria-hidden="true">{number(index)}</span>{title}</a></li>
              ))}
            </ol>
          </nav>
          <div className="faq-topics">
            {faqTopics.map(({ id, title, questions }, index) => (
              <section key={id} id={id} aria-labelledby={`${id}-title`}>
                <h2 id={`${id}-title`}><span aria-hidden="true">{number(index)}</span>{title}</h2>
                {questions.map(([question, answer]) => (
                  <div key={question}>
                    <h3>{question}</h3>
                    <p>{answer}</p>
                  </div>
                ))}
              </section>
            ))}
          </div>
        </div>
      </div>
      <CtaBanner
        title="¿No encontraste tu respuesta?"
        text={`Escribinos o llamá al ${contact.phone}. Te respondemos en horario comercial.`}
        action="Ir a contacto"
      />
    </div>
  );
}
