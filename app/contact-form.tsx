"use client";

import { useEffect, useState, type FormEvent } from "react";
import { emailDraft } from "./content";
import { Icon } from "./ui";

const purposes = ["Quiero un sistema nuevo", "Ya soy cliente: servicio técnico", "Otra consulta"];
const properties = ["Casa", "Comercio", "Edificio", "Empresa"];
const interests = ["Alarma", "Cámaras", "Accesos", "Incendio y gas", "Porteros", "Servicio técnico"];

function validPhone(input: HTMLInputElement) {
  const number = input.value.trim();
  const digits = number.replace(/\D/g, "").length;
  const valid = /^\+?[\d().\s-]+$/.test(number) && digits >= 8 && digits <= 15;
  input.setCustomValidity(valid ? "" : "Ingresá un número de teléfono con característica.");
  return input.reportValidity();
}

export function CallbackForm() {
  const [draftOpened, setDraftOpened] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const phone = event.currentTarget.elements.namedItem("callback-phone") as HTMLInputElement;
    if (!validPhone(phone)) return;
    window.location.href = emailDraft("Pedido de llamada", `Hola, quisiera que me llamen al ${phone.value.trim()}. Gracias.`);
    setDraftOpened(true);
  }

  return (
    <form className="callback-form" onSubmit={submit}>
      <label htmlFor="callback-phone">¿Preferís que te llamemos? Dejanos tu número.</label>
      <div className="callback-input">
        <input
          id="callback-phone"
          name="callback-phone"
          type="tel"
          autoComplete="tel"
          placeholder="Ej.: 341 555 0000"
          maxLength={24}
          required
          onInput={(event) => event.currentTarget.setCustomValidity("")}
        />
        <button className="button button--dark button--compact" type="submit">Te llamamos</button>
      </div>
      <p className="form-note" role="status">
        {draftOpened ? "Enviá el borrador desde tu aplicación de correo." : "Respondemos en horario comercial. Sin compromiso."}
      </p>
    </form>
  );
}

export function SupportLink({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <a
      href="#contacto"
      onClick={() => {
        window.dispatchEvent(new Event("jalp:customer-support"));
        onNavigate?.();
      }}
    >
      Soporte para clientes
    </a>
  );
}

function Choices({
  legend,
  name,
  items,
  defaults,
  multiple = false,
  selected,
  onSelect,
}: {
  legend: string;
  name: string;
  items: string[];
  defaults?: string[];
  multiple?: boolean;
  selected?: string;
  onSelect?: (value: string) => void;
}) {
  return (
    <fieldset className="choices">
      <legend>
        {legend}
        {multiple && <span>Podés marcar varios</span>}
      </legend>
      <div className="choice-list">
        {items.map((item) => (
          <label key={item} className="choice">
            <input
              className="sr-only"
              type={multiple ? "checkbox" : "radio"}
              name={name}
              value={item}
              checked={selected === undefined ? undefined : item === selected}
              defaultChecked={defaults?.includes(item)}
              onChange={onSelect ? () => onSelect(item) : undefined}
            />
            <span>{item}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ContactForm() {
  const [purpose, setPurpose] = useState(purposes[0]);
  const [draftOpened, setDraftOpened] = useState(false);

  useEffect(() => {
    const selectSupport = () => setPurpose(purposes[1]);
    window.addEventListener("jalp:customer-support", selectSupport);
    return () => window.removeEventListener("jalp:customer-support", selectSupport);
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const phone = form.elements.namedItem("phone") as HTMLInputElement;
    if (!validPhone(phone)) return;

    const fields = new FormData(form);
    const name = String(fields.get("name") ?? "").trim();
    const message = String(fields.get("message") ?? "").trim();
    if (!name) {
      const field = form.elements.namedItem("name") as HTMLInputElement;
      field.setCustomValidity("Ingresá tu nombre y apellido.");
      field.reportValidity();
      return;
    }
    const body = [
      `Nombre: ${name}`,
      `Teléfono: ${phone.value.trim()}`,
      `Consulta: ${fields.get("purpose")}`,
      `Propiedad: ${fields.get("property")}`,
      `Intereses: ${fields.getAll("interest").join(", ") || "A definir"}`,
      message && `\n${message}`,
    ].filter(Boolean).join("\n");
    window.location.href = emailDraft("Consulta desde la web de JALP Security", body);
    setDraftOpened(true);
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <Choices legend="¿En qué te ayudamos?" name="purpose" items={purposes} selected={purpose} onSelect={setPurpose} />
      <Choices legend="¿Qué querés proteger?" name="property" items={properties} defaults={["Casa"]} />
      <Choices legend="¿Qué te interesa?" name="interest" items={interests} defaults={["Alarma", "Cámaras"]} multiple />
      <div className="contact-fields">
        <label>
          <span>Nombre y apellido <b aria-hidden="true">*</b></span>
          <input name="name" autoComplete="name" placeholder="Laura Giménez" maxLength={120} required onInput={(event) => event.currentTarget.setCustomValidity("")} />
        </label>
        <label>
          <span>Teléfono <b aria-hidden="true">*</b></span>
          <input name="phone" type="tel" autoComplete="tel" placeholder="341 555 0000" maxLength={24} aria-describedby="contact-phone-help" required onInput={(event) => event.currentTarget.setCustomValidity("")} />
          <span className="form-note" id="contact-phone-help">Con característica, sin 0 ni 15.</span>
        </label>
      </div>
      <label className="contact-message">
        <span>Mensaje <small>opcional</small></span>
        <textarea name="message" rows={4} maxLength={1200} placeholder="Contanos brevemente qué necesitás" />
      </label>
      <div className="contact-submit">
        <button className="button button--dark" type="submit">
          Enviar consulta <Icon name="arrow-light" />
        </button>
        <p className="form-note" role="status">
          {draftOpened ? "Enviá el borrador desde tu aplicación de correo." : "Te respondemos en horario comercial. Enviá la consulta desde tu correo."}
        </p>
      </div>
    </form>
  );
}
