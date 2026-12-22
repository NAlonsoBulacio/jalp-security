"use client";

import { useActionState } from "react";
import { businessLabels, type BusinessInfo } from "../content";
import { saveBusinessForm, type BusinessFormState } from "./actions";

type Field = keyof BusinessInfo;

const groups: [title: string, note: string, fields: [Field, type: string, help?: string][]][] = [
  ["Datos del negocio", "Se muestran en toda la web, en los términos y condiciones y en los correos de la tienda.", [
    ["legalName", "text", "Aparece en los términos y condiciones y al pie de la web."],
    ["phone", "tel", "Como querés que se vea. Ej.: (0341) 435-5257."],
    ["whatsappNumber", "tel", "Solo números, con 549 y la característica, sin 0 ni 15. Ej.: 5493414355257."],
    ["email", "email", "También es a donde llegan las respuestas a los correos de la tienda."],
    ["address", "text", "El link a Google Maps se arma con esta dirección."],
    ["hours", "text"],
  ]],
  ["Redes sociales", "Dirección completa del perfil. Si dejás una vacía, no se muestra.", [
    ["instagram", "url"],
    ["facebook", "url"],
    ["linkedin", "url"],
  ]],
  ["Datos para transferencias", "Se le muestran al cliente que paga por transferencia. Si dejás todo vacío, no se ofrece pagar por transferencia.", [
    ["transferAlias", "text"],
    ["transferCbu", "text"],
    ["transferHolder", "text"],
    ["transferCuit", "text"],
    ["transferBank", "text"],
  ]],
];

const required = new Set<Field>(["legalName", "phone", "whatsappNumber", "email", "address", "hours"]);

export function BusinessForm({ business }: { business: BusinessInfo }) {
  const [state, action, pending] = useActionState<BusinessFormState, FormData>(saveBusinessForm, { values: business });
  return (
    <form action={action} className="admin-business">
      {groups.map(([title, note, fields]) => (
        <fieldset key={title} className="checkout-step">
          <legend>{title}</legend>
          <p className="form-note">{note}</p>
          <div className="contact-fields">
            {fields.map(([field, type, help]) => (
              <label key={field}>
                <span>{businessLabels[field]}{required.has(field) && <b aria-hidden="true"> *</b>}</span>
                <input name={field} type={type} defaultValue={state.values[field]} maxLength={200} required={required.has(field)}
                  placeholder={type === "url" ? "https://" : undefined} aria-describedby={help ? `${field}-help` : undefined} />
                {help && <span className="form-note" id={`${field}-help`}>{help}</span>}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="admin-business-submit">
        <button className="button button--dark" type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</button>
        <p role="status" className={state.error ? "checkout-error" : "form-note"}>
          {state.error ?? (state.saved ? "Listo: los cambios ya se ven en la web." : "")}
        </p>
      </div>
    </form>
  );
}
