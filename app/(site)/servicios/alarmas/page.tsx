import type { Metadata } from "next";
import { HousePreview } from "../../../hero";
import { Breadcrumb, CtaBanner, NumberedCards } from "../../../page-parts";
import { Monitoring } from "../../../services";
import { ActionLink, SectionLabel } from "../../../ui";

export const metadata: Metadata = { title: "Alarma monitoreada para tu casa" };

export default function AlarmsPage() {
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb trail={[["Servicios", "/servicios"]]} current="Alarmas" />
          <div className="alarm-intro">
            <div className="section-intro">
              <SectionLabel>Alarmas contra robo y asalto</SectionLabel>
              <h1 id="page-title">Alarma monitoreada <em>para tu casa.</em></h1>
              <p className="lead">Diseñamos el sistema para tu casa, lo instalamos y lo monitoreamos. Si pasa algo, la central recibe la señal y actúa.</p>
              <ActionLink href="/contacto">Pedir relevamiento</ActionLink>
              <p className="intro-note">Rosario y la región · Instalación y servicio técnico de JALP</p>
            </div>
            <HousePreview />
          </div>
        </div>
      </section>
      <section className="page-section" aria-labelledby="includes-title">
        <div className="container">
          <SectionLabel>Tu sistema</SectionLabel>
          <h2 id="includes-title">Qué puede incluir tu alarma</h2>
          <NumberedCards cards={[
            ["Sensores y contactos", "Detectan movimiento o la apertura de puertas y ventanas."],
            ["Panel y pulsador", "El panel recibe los avisos del sistema. El pulsador permite dar aviso en una emergencia."],
            ["Monitoreo y soporte", "La central recibe señales las 24 horas. JALP instala y mantiene el equipo."],
          ]} />
        </div>
      </section>
      <Monitoring detail href="/contacto" />
      <CtaBanner />
    </div>
  );
}
