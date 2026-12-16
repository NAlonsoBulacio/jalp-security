import { ActionLink } from "./ui";

export function Breadcrumb({ trail, current }: { trail?: [label: string, href: string][]; current: string }) {
  return (
    <nav className="breadcrumb" aria-label="Ruta de navegación">
      <ol>
        {[["Inicio", "/"], ...(trail ?? [])].map(([label, href]) => <li key={label}><a href={href}>{label}</a></li>)}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}

export function NumberedCards({ cards }: { cards: [title: string, text: string][] }) {
  return (
    <ol className="numbered-cards">
      {cards.map(([title, text], index) => (
        <li key={title}>
          <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}

export function CtaBanner({
  title = "Empezá por un relevamiento, sin compromiso.",
  text = "Un asesor visita tu propiedad, te explica las opciones y te envía una propuesta.",
  action = "Pedir asesoramiento",
}: {
  title?: string;
  text?: string;
  action?: string;
}) {
  return (
    <section className="cta-banner" aria-labelledby="cta-title">
      <div className="container">
        <div>
          <h2 id="cta-title">{title}</h2>
          <p>{text}</p>
        </div>
        <ActionLink href="/contacto" variant="dark">{action}</ActionLink>
      </div>
    </section>
  );
}
