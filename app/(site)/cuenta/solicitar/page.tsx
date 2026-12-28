import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeReturn } from "../../../accounts";
import { currentCustomer } from "../../../customers";
import { Breadcrumb } from "../../../page-parts";
import { ActionLink, SectionLabel } from "../../../ui";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Solicitar acceso", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function RequestPage({ searchParams }: Props) {
  const query = await searchParams;
  if (await currentCustomer()) redirect("/cuenta");
  const sent = query.enviada === "1";
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container">
          <Breadcrumb trail={[["Acceso a la tienda", "/cuenta"]]} current="Solicitar acceso" />
          <div className="section-intro">
            <SectionLabel>Tienda JALP</SectionLabel>
            <h1 id="page-title">{sent ? "Recibimos tu solicitud" : "Solicitar acceso"}</h1>
            <p className="lead">
              {sent ? "El equipo de JALP Security va a revisar tus datos. Te avisaremos por correo cuando puedas ingresar a la tienda."
                : "Completá tus datos para que nuestro equipo pueda revisar tu solicitud."}
            </p>
            {sent && <ActionLink href="/" variant="dark">Volver al inicio</ActionLink>}
          </div>
          {!sent && <RequestForm back={safeReturn(query.volver, "/equipos")} />}
        </div>
      </section>
    </div>
  );
}
