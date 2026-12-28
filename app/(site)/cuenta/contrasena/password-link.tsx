"use client";

import { useEffect, useState } from "react";
import { ActionLink, SectionLabel } from "../../../ui";
import { ChoosePasswordForm } from "../account-forms";
import { checkLink } from "../actions";

const texts = {
  loading: ["Tu contraseña", "Revisando el enlace…"],
  invite: ["Activá tu cuenta", "JALP Security aprobó tu acceso a la tienda. Creá tu contraseña para empezar a comprar."],
  reset: ["Contraseña nueva", "Elegí una contraseña nueva para tu cuenta."],
  expired: ["El enlace ya no funciona", "Venció, ya se usó o te enviamos uno más nuevo. Podés pedir otro con el correo de tu cuenta."],
  failed: ["Tu contraseña", "No pudimos revisar el enlace. Recargá la página en unos minutos."],
};

/** Activation and reset links: the secret comes after # in the address, where only the browser sees it. */
export function PasswordLink() {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<keyof typeof texts>("loading");

  useEffect(() => {
    const read = () => {
      const secret = window.location.hash.slice(1);
      setToken(secret);
      checkLink(secret).then((kind) => setStatus(kind ?? "expired"), () => setStatus("failed"));
    };
    read();
    // Opening a newer link in the same tab only changes the hash.
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const [title, text] = texts[status];
  return (
    <>
      <div className="section-intro">
        <SectionLabel>Mi cuenta</SectionLabel>
        <h1 id="page-title">{title}</h1>
        <p className="lead" role="status">{text}</p>
        {status === "expired" && <ActionLink href="/cuenta/recuperar" variant="dark">Pedir un enlace nuevo</ActionLink>}
      </div>
      {(status === "invite" || status === "reset") && (
        <div className="account-grid"><ChoosePasswordForm token={token} submit={status === "invite" ? "Activar mi cuenta" : "Guardar contraseña"} /></div>
      )}
    </>
  );
}
