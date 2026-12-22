import type { Metadata } from "next";
import { validResetToken } from "../../../customers";
import { ActionLink, SectionLabel } from "../../../ui";
import { ChoosePasswordForm, ResetRequestForm } from "../account-forms";

export const metadata: Metadata = { title: "Recuperar contraseña", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ResetPage({ searchParams }: Props) {
  const { token } = await searchParams;
  const link = typeof token === "string" ? token.slice(0, 100) : "";
  const valid = link !== "" && await validResetToken(link);
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <div className="section-intro">
            <SectionLabel>Mi cuenta</SectionLabel>
            <h1 id="page-title">{link ? "Contraseña nueva" : "¿Olvidaste tu contraseña?"}</h1>
            {!link && <p className="lead">Te enviamos un enlace a tu correo para elegir una nueva.</p>}
          </div>
          <div className="account-grid">
            {!link ? <ResetRequestForm /> : valid ? <ChoosePasswordForm token={link} /> : (
              <div>
                <p className="checkout-error" role="alert">El enlace venció o ya se usó.</p>
                <ActionLink href="/cuenta/recuperar" variant="dark">Pedir un enlace nuevo</ActionLink>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
