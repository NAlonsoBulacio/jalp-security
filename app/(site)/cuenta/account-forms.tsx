"use client";

import { startTransition, useActionState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { choosePassword, login, register, requestReset, type AccountState } from "./actions";

type Action = (state: AccountState, form: FormData) => Promise<AccountState>;

function AccountForm({ action, title, submit, children, after }: { action: Action; title: string; submit: string; children: ReactNode; after?: ReactNode }) {
  const [state, run, pending] = useActionState(action, {});
  if (state.sent) {
    return (
      <div className="contact-form contact-form--page account-form" role="status">
        <h2>Revisá tu correo</h2>
        <p className="body-copy">Si hay una cuenta con ese correo, te enviamos un enlace para elegir una contraseña nueva. Vale por una hora.</p>
      </div>
    );
  }
  return (
    <form className="contact-form contact-form--page account-form" method="post" onSubmit={(event) => {
      // Not action={…}: React empties the form after an action, and an error would wipe what the customer typed.
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      startTransition(() => run(data));
    }}>
      <h2>{title}</h2>
      <div className="contact-fields">{children}</div>
      {state.error && <p className="checkout-error" role="alert">{state.error}</p>}
      <button className="button button--dark" type="submit" disabled={pending}>{pending ? "Procesando…" : submit}</button>
      {after}
    </form>
  );
}

function Field({ label, ...input }: { label: string } & ComponentPropsWithoutRef<"input">) {
  return (
    <label className="checkout-wide">
      <span>{label} {input.required && <b aria-hidden="true">*</b>}</span>
      <input {...input} />
    </label>
  );
}

function NewPassword() {
  return (
    <>
      <Field label="Contraseña" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={200} required />
      <Field label="Repetí la contraseña" name="password2" type="password" autoComplete="new-password" minLength={8} maxLength={200} required />
    </>
  );
}

export function LoginForm({ back }: { back: string }) {
  return (
    <AccountForm action={login} title="Ya tengo cuenta" submit="Ingresar" after={<a className="checkout-back" href="/cuenta/recuperar">Olvidé mi contraseña</a>}>
      <input type="hidden" name="volver" value={back} />
      <Field label="Correo electrónico" name="email" type="email" autoComplete="email" maxLength={160} required />
      <Field label="Contraseña" name="password" type="password" autoComplete="current-password" maxLength={200} required />
    </AccountForm>
  );
}

export function RegisterForm({ back }: { back: string }) {
  return (
    <AccountForm action={register} title="Crear cuenta" submit="Crear cuenta"
      after={<p className="form-note">Al crear tu cuenta aceptás los <a href="/terminos">términos y condiciones</a>.</p>}>
      <input type="hidden" name="volver" value={back} />
      <Field label="Nombre y apellido" name="name" autoComplete="name" maxLength={120} required />
      <Field label="Correo electrónico" name="email" type="email" autoComplete="email" maxLength={160} required />
      <Field label="Teléfono" name="phone" type="tel" autoComplete="tel" placeholder="Ej.: 341 555 0000" maxLength={30} required />
      <NewPassword />
    </AccountForm>
  );
}

export function ResetRequestForm() {
  return (
    <AccountForm action={requestReset} title="Recuperar contraseña" submit="Enviar enlace">
      <Field label="Correo de tu cuenta" name="email" type="email" autoComplete="email" maxLength={160} required />
    </AccountForm>
  );
}

export function ChoosePasswordForm({ token }: { token: string }) {
  return (
    <AccountForm action={choosePassword} title="Elegí una contraseña nueva" submit="Guardar contraseña">
      <input type="hidden" name="token" value={token} />
      <NewPassword />
    </AccountForm>
  );
}
