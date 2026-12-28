"use client";

import { useActionState, type ReactNode } from "react";
import { customerStatusLabels, type CustomerStatus } from "../access-rules";
import { manageCustomer, type CustomerActionState } from "./actions";
import { ConfirmButton } from "./confirm-button";

type Row = { id: string; name: string; email: string; phone: string; status: CustomerStatus; mailFailed: boolean; date: string; purchases: string };

const compact = "button button--compact";

function Actions({ row: { name, status, mailFailed } }: { row: Row }) {
  return (
    <>
      {status === "pending" && (
        <>
          <button className={`${compact} button--amber`} type="submit" name="action" value="approve">Aprobar</button>
          <ConfirmButton className={`${compact} button--outline`} name="action" value="reject"
            question={`¿Rechazar la solicitud de ${name}? No va a poder ingresar a la tienda y no se puede deshacer desde el panel.`}>Rechazar</ConfirmButton>
        </>
      )}
      {(status === "invited" || mailFailed) && (
        <button className={`${compact} button--dark`} type="submit" name="action" value="mail">{status === "invited" ? "Reenviar invitación" : "Reenviar correo"}</button>
      )}
      {(status === "invited" || status === "active") && (
        <ConfirmButton className={`${compact} button--outline`} name="action" value="suspend"
          question={`¿Suspender el acceso de ${name}? Se cierran sus sesiones y no va a poder ver la tienda ni comprar.`}>Suspender</ConfirmButton>
      )}
      {status === "suspended" && <button className={`${compact} button--dark`} type="submit" name="action" value="reactivate">Reactivar</button>}
    </>
  );
}

/** The list and the detail share this: the result shows on top, so it stays when the customer leaves the filtered list. `children` is the detail, or what an empty list says. */
export function CustomersPanel({ rows, detail = false, children }: { rows: Row[]; detail?: boolean; children: ReactNode }) {
  const [state, action, pending] = useActionState<CustomerActionState, FormData>(manageCustomer, {});
  return (
    <div className="admin-customers">
      <p role="status" className={state.error && !pending ? "checkout-error" : "admin-notice"}>{pending ? "Procesando…" : state.error ?? state.message}</p>
      {rows.length > 0 && (
        <ul>
          {rows.map((row) => (
            <li key={row.id}>
              <div>
                <strong>{detail ? row.name : <a href={`/admin?ver=clientes&usuario=${row.id}`}>{row.name}</a>}</strong>
                <span><a href={`mailto:${row.email}`}>{row.email}</a> · <a href={`tel:${row.phone}`}>{row.phone}</a></span>
                <span>{[row.date, row.purchases].filter(Boolean).join(" · ")}</span>
                {row.mailFailed && <span className="admin-mail-failed">El correo de acceso no salió.</span>}
              </div>
              <span className={`admin-status admin-status--${row.status}`}>{customerStatusLabels[row.status]}</span>
              <form action={action} aria-label={`Acciones de ${row.name}`}>
                <input type="hidden" name="id" value={row.id} />
                <fieldset disabled={pending}><Actions row={row} /></fieldset>
              </form>
            </li>
          ))}
        </ul>
      )}
      {(detail || rows.length === 0) && children}
    </div>
  );
}
