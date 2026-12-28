"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { formatPrice } from "../../content";
import { useShop } from "../../shop";
import { ActionLink, Icon } from "../../ui";
import { placeOrder, type CheckoutState } from "./actions";

function Choice({ name, value, label, detail, checked, onChange }: {
  name: string; value: string; label: string; detail: string; checked: boolean; onChange: (value: string) => void;
}) {
  return (
    <label className="choice checkout-option">
      <input className="sr-only" type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} />
      <span><strong>{label}</strong><small>{detail}</small></span>
    </label>
  );
}

export function CheckoutForm({ customer, prices, mercadoPago, transfer }: {
  customer: { name: string; email: string; phone: string; address: string }; prices: Record<string, number>; mercadoPago: boolean; transfer: boolean;
}) {
  const shop = useShop();
  const { ready, clear } = shop;
  const lines = shop.lines.map((line) => ({ ...line, price: prices[line.id] ?? line.price }));
  const total = lines.reduce((sum, line) => sum + Math.round(line.price * 100) * line.quantity, 0) / 100;
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});
  const [delivery, setDelivery] = useState("retiro");
  // Kept here: the field goes away with "Retiro", and coming back must not undo what they typed.
  const [address, setAddress] = useState(customer.address);
  const [payment, setPayment] = useState(mercadoPago ? "mercadopago" : "transfer");

  useEffect(() => {
    if (!state.redirect) return;
    clear();
    window.location.href = state.redirect;
    // Only state.redirect: `clear` is a new function every render.
  }, [state.redirect]);

  if (!ready) return <p className="body-copy" role="status">Cargando tu carrito…</p>;
  if (lines.length === 0 && !state.redirect) {
    return (
      <div className="checkout-empty">
        <p className="body-copy">Tu carrito está vacío.</p>
        <ActionLink href="/equipos" variant="dark">Ver equipos</ActionLink>
      </div>
    );
  }

  const cart = JSON.stringify(Object.fromEntries(lines.map((line) => [line.id, line.quantity])));

  return (
    <form className="checkout-grid" method="post" onSubmit={(event) => {
      // Not action={…}: React empties the form after an action, and an error would wipe what the customer typed.
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      startTransition(() => action(data));
    }}>
      <div className="contact-form contact-form--page checkout-form">
        <input type="hidden" name="cart" value={cart} />
        <input type="hidden" name="total" value={total} />
        <fieldset className="checkout-step">
          <legend>1. Tus datos</legend>
          <div className="contact-fields">
            <label>
              <span>Nombre y apellido <b aria-hidden="true">*</b></span>
              <input name="name" autoComplete="name" maxLength={120} required defaultValue={customer.name} />
            </label>
            <label>
              <span>Teléfono <b aria-hidden="true">*</b></span>
              <input name="phone" type="tel" autoComplete="tel" placeholder="Ej.: 341 555 0000" maxLength={30} required defaultValue={customer.phone} />
            </label>
            <p className="checkout-wide form-note">Te enviamos la confirmación del pedido a <strong>{customer.email}</strong>, el correo de tu cuenta.</p>
          </div>
        </fieldset>

        <fieldset className="checkout-step">
          <legend>2. Entrega</legend>
          <div className="checkout-options">
            <Choice name="delivery" value="retiro" label="Retiro en el local" detail="Cafferata 346, Rosario. Sin costo." checked={delivery === "retiro"} onChange={setDelivery} />
            <Choice name="delivery" value="envio" label="Envío a domicilio" detail="Coordinamos el costo y el día con vos." checked={delivery === "envio"} onChange={setDelivery} />
          </div>
          {delivery === "envio" && (
            <div className="contact-fields">
              <label className="checkout-wide">
                <span>Dirección, localidad y código postal <b aria-hidden="true">*</b></span>
                <input name="address" autoComplete="street-address" maxLength={300} required placeholder="Ej.: Córdoba 1234, piso 2, Rosario, 2000" value={address} onChange={(event) => setAddress(event.target.value)} />
              </label>
            </div>
          )}
        </fieldset>

        <fieldset className="checkout-step">
          <legend>3. Pago</legend>
          <div className="checkout-options">
            {mercadoPago && <Choice name="payment" value="mercadopago" label="Mercado Pago" detail="Tarjetas de crédito, débito o dinero en cuenta." checked={payment === "mercadopago"} onChange={setPayment} />}
            {transfer && <Choice name="payment" value="transfer" label="Transferencia bancaria" detail="Te enviamos los datos. Confirmamos el pedido al acreditarse." checked={payment === "transfer"} onChange={setPayment} />}
          </div>
          {!mercadoPago && !transfer && <p className="checkout-error">Los pagos online no están disponibles por el momento.</p>}
        </fieldset>

        <label className="contact-message">
          <span>Notas <small>opcional</small></span>
          <textarea name="notes" rows={3} maxLength={1000} placeholder="Horarios para el envío, consultas sobre la instalación…" />
        </label>
      </div>

      <aside className="checkout-summary" aria-labelledby="summary-title">
        <h2 id="summary-title">Tu pedido</h2>
        <ul className="cart-lines">
          {lines.map((line) => (
            <li key={line.id}>
              <div>
                <strong>{line.name}</strong>
                <span>{line.quantity} × {formatPrice(line.price)}</span>
              </div>
              <strong>{formatPrice(line.price * line.quantity)}</strong>
            </li>
          ))}
        </ul>
        <p className="cart-total"><strong>Total</strong><strong>{formatPrice(total)}</strong></p>
        {delivery === "envio" && <p className="form-note">El envío se coordina y se cobra aparte.</p>}
        {state.error && <p className="checkout-error" role="alert">{state.error}</p>}
        <button className="button button--amber" type="submit" disabled={pending || (!mercadoPago && !transfer)}>
          {pending ? "Procesando…" : payment === "mercadopago" ? "Pagar con Mercado Pago" : "Confirmar pedido"} <Icon name="arrow-dark" />
        </button>
        <p className="form-note">Al confirmar aceptás los <a href="/terminos">términos y condiciones</a>.</p>
        <a className="checkout-back" href="/equipos">Seguir comprando</a>
      </aside>
    </form>
  );
}
