"use client";

import { startTransition, useActionState, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { choosePassword, login, requestReset, type AccountState } from "./actions";

type Action = (state: AccountState, form: FormData) => Promise<AccountState>;

function AccountForm({ action, title, submit, children, after }: { action: Action; title: string; submit: string; children: ReactNode; after?: ReactNode }) {
  const [state, run, pending] = useActionState(action, {});
  if (state.sent) {
    return (
      <div className="contact-form contact-form--page account-form" role="status">
        <h2>Revisá tu correo</h2>
        <p className="body-copy">Si hay una cuenta con ese correo, te enviamos un enlace para elegir tu contraseña.</p>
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

function PasswordField({ label, ...input }: { label: string } & ComponentPropsWithoutRef<"input">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="checkout-wide password-field">
      <Field {...input} label={label} type={shown ? "text" : "password"} maxLength={200} required />
      <button type="button" aria-pressed={shown} onClick={() => setShown(!shown)}>Mostrar contraseña</button>
    </div>
  );
}

function NewPassword() {
  return (
    <>
      <PasswordField label="Contraseña" name="password" autoComplete="new-password" minLength={8} />
      <PasswordField label="Repetí la contraseña" name="password2" autoComplete="new-password" minLength={8} />
    </>
  );
}

export function LoginForm({ back }: { back: string }) {
  return (
    <AccountForm action={login} title="Ya tengo cuenta" submit="Iniciar sesión" after={<a className="checkout-back" href="/cuenta/recuperar">Olvidé mi contraseña</a>}>
      <input type="hidden" name="volver" value={back} />
      <Field label="Correo electrónico" name="email" type="email" autoComplete="email" maxLength={160} required />
      <PasswordField label="Contraseña" name="password" autoComplete="current-password" />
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

export function ChoosePasswordForm({ token, submit }: { token: string; submit: string }) {
  return (
    <AccountForm action={choosePassword} title="Elegí tu contraseña" submit={submit}>
      <input type="hidden" name="token" value={token} />
      <NewPassword />
    </AccountForm>
  );
}
