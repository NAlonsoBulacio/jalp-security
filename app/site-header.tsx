"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";
import { logout } from "./(site)/cuenta/actions";
import { useContact } from "./contact-context";
import { contactHref, navigationFor } from "./content";
import { SupportLink } from "./contact-form";
import { CartButton } from "./shop";
import { ActionLink, asset, Icon } from "./ui";

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <a href="/" className="site-logo" onClick={onNavigate}>
      <img src={asset("jalp-logo.png")} width={118} height={60} alt="JALP Security, inicio" />
    </a>
  );
}

const menuOrder = [0, 1, 2, 3, 5, 4];

export function SiteHeader({ customerName }: { customerName?: string }) {
  const contact = useContact();
  const pathname = usePathname();
  const navigation = navigationFor(pathname);
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" as const : undefined);
  const cta = contactHref(pathname);
  const menu = useRef<HTMLDialogElement>(null);
  const closeMenu = () => menu.current?.close();

  return (
    <header>
      <a className="skip-link" href="#contenido">Ir al contenido</a>
      <div className="utility-bar">
        <div className="container utility-inner">
          <p className="operational">
            <Icon name="operating-dot" />
            <span className="desktop-operational">Central operativa · 24 h, los 365 días</span>
            <span className="mobile-operational">Central operativa 24/365</span>
          </p>
          <div className="utility-details">
            <a className="utility-desktop" href={contact.maps}>{contact.address}</a>
            <span className="utility-desktop">{contact.hours}</span>
            <a className="utility-desktop" href="/cuenta" aria-current={current("/cuenta")}>{customerName ? `Hola, ${customerName}` : "Mi cuenta"}</a>
            {customerName && <form className="utility-desktop" action={logout}><button type="submit">Cerrar sesión</button></form>}
            <SupportLink />
          </div>
        </div>
      </div>
      <div className="header-main">
        <div className="container header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Navegación principal">
            {navigation.map(({ label, href }) => <a key={label} href={href} aria-current={current(href)}>{label}</a>)}
          </nav>
          <div className="header-actions">
            <a className="header-phone" href={contact.phoneUrl}>{contact.phone}</a>
            <CartButton />
            <ActionLink className="header-cta button--compact" href={cta} arrow={false}>Pedir asesoramiento</ActionLink>
            <button
              className="circle-button circle-button--dark open-menu"
              type="button"
              aria-label="Abrir menú"
              aria-haspopup="dialog"
              onClick={() => menu.current?.showModal()}
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </div>
      <dialog className="mobile-menu" ref={menu} aria-label="Menú de navegación">
        <div className="mobile-menu-header">
          <Brand onNavigate={closeMenu} />
          <div className="header-actions">
            <CartButton onOpen={closeMenu} />
            <button className="circle-button circle-button--dark" type="button" aria-label="Cerrar menú" onClick={closeMenu}>
              <Icon name="close" />
            </button>
          </div>
        </div>
        <nav aria-label="Navegación móvil" className="mobile-menu-nav">
          {menuOrder.map((index) => {
            const item = navigation[index];
            return (
              <a href={item.href} key={item.label} onClick={closeMenu} aria-current={current(item.href)}>
                {item.label === "FAQ" ? "Preguntas frecuentes" : item.label}
                <Icon name="menu-arrow" />
              </a>
            );
          })}
          <a href="/cuenta" onClick={closeMenu} aria-current={current("/cuenta")}>{customerName ? `Mi cuenta: ${customerName}` : "Mi cuenta"}<Icon name="menu-arrow" /></a>
          {customerName && <form action={logout}><button type="submit" onClick={closeMenu}>Cerrar sesión</button></form>}
        </nav>
        <div className="mobile-menu-contact">
          <ActionLink href={cta} onClick={closeMenu}>Pedir asesoramiento</ActionLink>
          <ActionLink href={contact.phoneUrl} variant="outline">Llamar al {contact.phone}</ActionLink>
          <div>
            <SupportLink onNavigate={closeMenu} />
            <p>{contact.address} · {contact.hours}</p>
          </div>
        </div>
      </dialog>
    </header>
  );
}
