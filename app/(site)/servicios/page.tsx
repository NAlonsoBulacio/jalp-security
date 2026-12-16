import type { Metadata } from "next";
import { services } from "../../content";
import { Breadcrumb, CtaBanner } from "../../page-parts";
import { Icon, SectionLabel } from "../../ui";

export const metadata: Metadata = { title: "Servicios" };

export default function ServicesPage() {
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb current="Servicios" />
          <div className="services-intro">
            <div className="section-intro">
              <SectionLabel>Servicios de seguridad</SectionLabel>
              <h1 id="page-title">Seguridad electrónica <em>para cada lugar.</em></h1>
              <p className="lead">Diseñamos, instalamos y mantenemos sistemas para casas, comercios, edificios y empresas de Rosario y la región.</p>
            </div>
            <div className="central-card">
              <SectionLabel>Central operativa</SectionLabel>
              <p className="central-score">24/365</p>
              <p>Monitoreo las 24 horas, todos los días del año.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="page-section" aria-labelledby="services-title">
        <div className="container">
          <h2 id="services-title">Encontrá el servicio que necesitás</h2>
          <p className="lead lead--small">Ocho servicios de seguridad con un mismo proveedor.</p>
          <ul className="service-grid">
            {services.map(([icon, title, description, href]) => (
              <li className={href ? "service-card service-card--featured" : "service-card"} key={icon}>
                <span className="service-icon"><Icon name={icon} /></span>
                <h3>{title}</h3>
                <p>{description}</p>
                <a className="card-link" href={href ?? "/contacto"} aria-label={`${href ? "Ver servicio" : "Consultar"}: ${title}`}>
                  {href ? "Ver servicio" : "Consultar"} <Icon name="arrow-small" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CtaBanner />
    </div>
  );
}
