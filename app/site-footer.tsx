"use client";

import { usePathname } from "next/navigation";
import { contact, contactHref, navigationFor } from "./content";
import { Animated } from "./design-motion";
import { ActionLink, asset, Icon } from "./ui";

export function SiteFooter() {
  const pathname = usePathname();
  const navigation = navigationFor(pathname);
  const links = navigation.slice(0, 4);
  if (pathname !== "/") links.push({ label: "Preguntas frecuentes", href: "/preguntas-frecuentes" });
  links.push({ label: "Trabajá con nosotros", href: "/nosotros#trabaja-con-nosotros" });
  const footerSystems = [
    ["Alarmas", "/servicios/alarmas"],
    ["Monitoreo 24 horas", navigation[1].href],
    ["Cámaras", "/equipos"],
    ["Control de accesos", "/servicios"],
    ["Incendio y gas", "/servicios"],
  ];

  return (
    <>
      <footer className="site-footer">
        <Icon name="footer-arcs" className="footer-arcs" />
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <a href="/"><img src={asset("jalp-logo.png")} width={140} height={72} alt="JALP Security, inicio" /></a>
              <p>Sistemas electrónicos de seguridad para casas, comercios, edificios y empresas de Rosario y la región.</p>
            </div>
            <nav aria-label="Navegación al pie">
              <h2>Navegación</h2>
              <ul>{links.map(({ label, href }) => <li key={label}><a href={href}>{label}</a></li>)}</ul>
            </nav>
            <nav aria-label="Sistemas">
              <h2>Sistemas</h2>
              <ul>{footerSystems.map(([label, href]) => <li key={label}><a href={href}>{label}</a></li>)}</ul>
            </nav>
            <div className="footer-contact">
              <h2>Contacto</h2>
              <address>
                <a href={contact.maps}>{contact.address}</a>
                <a href={contact.phoneUrl}>{contact.phone}</a>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
                <span>{contact.hours}</span>
              </address>
            </div>
          </div>
          <div className="footer-legal">
            <p>© 2026 JALP Security S.R.L.</p>
            <ul>
              <li>Instagram</li>
              <li><a href="https://www.facebook.com/139012689456808/">Facebook</a></li>
              <li><a href="https://ar.linkedin.com/in/jalpsecurity">LinkedIn</a></li>
              <li>Privacidad</li>
              <li>Términos</li>
            </ul>
          </div>
        </div>
      </footer>
      <div className="mobile-contact-bar">
        <ActionLink href={contact.phoneUrl} variant="outline">Llamar</ActionLink>
        <ActionLink href={contactHref(pathname)}>Pedir asesoramiento</ActionLink>
      </div>
      <div className="whatsapp-float">
        <Animated animation="whatsapp">
          <a href={contact.whatsapp} aria-label="Contactar a JALP Security por WhatsApp">
            <Icon name="whatsapp" />
          </a>
        </Animated>
      </div>
    </>
  );
}
