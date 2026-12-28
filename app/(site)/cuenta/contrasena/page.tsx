import type { Metadata } from "next";
import { PasswordLink } from "./password-link";

export const metadata: Metadata = { title: "Tu contraseña", robots: { index: false }, referrer: "no-referrer" };

export default function PasswordPage() {
  return (
    <div className="interior">
      <section className="page-intro" aria-labelledby="page-title">
        <div className="container"><PasswordLink /></div>
      </section>
    </div>
  );
}
