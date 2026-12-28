"use client";

import { startTransition, useActionState, useState, type ComponentPropsWithoutRef } from "react";
import { isCompany, parseRequest, requestRules, type RequestErrors, type RequestField } from "../../../access-rules";
import { requestAccess, type AccountState } from "../actions";

type Inputs = [field: RequestField, props: ComponentPropsWithoutRef<"input">][];

const blocks: [title: string, note: string, inputs: Inputs][] = [
  ["1. Datos personales", "El correo va a ser tu usuario para ingresar.", [
    ["firstName", { autoComplete: "given-name" }],
    ["lastName", { autoComplete: "family-name" }],
    ["dni", { inputMode: "numeric", placeholder: "Ej.: 30123456" }],
    ["phone", { type: "tel", autoComplete: "tel", placeholder: "Ej.: 341 555 0000" }],
    ["email", { type: "email", autoComplete: "email", className: "checkout-wide" }],
  ]],
  ["2. Domicilio", "", [
    ["address", { autoComplete: "street-address", className: "checkout-wide", placeholder: "Ej.: Córdoba 1234, piso 2" }],
    ["city", { autoComplete: "address-level2" }],
    ["province", { autoComplete: "address-level1" }],
    ["postalCode", { autoComplete: "postal-code", placeholder: "Ej.: 2000" }],
  ]],
  ["3. Facturación", "Opcional. Completala si querés facturar con tus datos fiscales.", [
    ["cuit", { inputMode: "numeric", placeholder: "Ej.: 20-30123456-3" }],
    ["taxCondition", {}],
    ["companyName", { autoComplete: "organization", className: "checkout-wide" }],
  ]],
];

export function RequestForm({ back }: { back: string }) {
  const [state, run, pending] = useActionState<AccountState, FormData>(requestAccess, {});
  const [checked, setChecked] = useState<RequestErrors>({});
  const [company, setCompany] = useState(false);
  const errors: RequestErrors = { ...state.errors, ...checked };

  return (
    <form className="contact-form contact-form--page request-form" method="post" noValidate
      onChange={(event) => {
        const { name, value } = event.target as unknown as HTMLInputElement;
        if (name === "cuit") setCompany(isCompany(value));
        if (name in errors) setChecked({ ...checked, [name]: undefined });
      }}
      onSubmit={(event) => {
        // Not action={…}: React empties the form after an action, and an error would wipe what the customer typed.
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const found = parseRequest((field) => data.get(field)).errors;
        setChecked(found);
        const [first] = Object.keys(found);
        if (first) (form.elements.namedItem(first) as HTMLElement).focus();
        else startTransition(() => run(data));
      }}>
      <input type="hidden" name="volver" value={back} />
      <p className="form-note">Los campos con * son obligatorios.</p>
      {blocks.map(([title, note, inputs]) => (
        <fieldset key={title} className="checkout-step">
          <legend>{title}</legend>
          {note && <p className="form-note">{note}</p>}
          <div className="contact-fields">
            {inputs.filter(([field]) => field !== "companyName" || company).map(([field, { className, ...input }]) => {
              const { label, max, ...rule }: { label: string; max: number; required?: boolean; options?: string[] } = requestRules[field];
              const error = errors[field];
              const props = { name: field, required: rule.required, "aria-invalid": Boolean(error), "aria-describedby": error && `${field}-error` };
              return (
                <label key={field} className={className}>
                  <span>{label} {rule.required && <b aria-hidden="true">*</b>}</span>
                  {rule.options ? (
                    <select {...props} autoComplete={input.autoComplete} defaultValue="">
                      <option value="">{rule.required ? "Elegí una opción" : "Sin especificar"}</option>
                      {rule.options.map((option) => <option key={option}>{option}</option>)}
                    </select>
                  ) : <input {...input} {...props} maxLength={max} />}
                  {error && <span className="field-error" id={`${field}-error`}>{error}</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      {state.error && <p className="checkout-error" role="alert">{state.error}</p>}
      <button className="button button--amber" type="submit" disabled={pending}>{pending ? "Enviando…" : "Solicitar acceso"}</button>
      <p className="form-note">Al enviar tu solicitud aceptás los <a href="/terminos">términos y condiciones</a>. ¿Ya tenés cuenta? <a href="/cuenta">Iniciá sesión</a>.</p>
    </form>
  );
}
