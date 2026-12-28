import type { Metadata } from "next";
import { SectionLabel } from "../../../ui";
import { ResetRequestForm } from "../account-forms";

export const metadata: Metadata = { title: "Recuperar contraseña", robots: { index: false } };

export default function ResetPage() {
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <div className="section-intro">
            <SectionLabel>Mi cuenta</SectionLabel>
            <h1 id="page-title">¿Olvidaste tu contraseña?</h1>
            <p className="lead">Te enviamos un enlace a tu correo para elegir una nueva.</p>
          </div>
          <div className="account-grid"><ResetRequestForm /></div>
        </div>
      </section>
    </div>
  );
}
