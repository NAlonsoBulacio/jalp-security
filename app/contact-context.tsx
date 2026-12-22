"use client";

import { createContext, use, type ReactNode } from "react";
import type { Contact } from "./content";

const ContactContext = createContext<Contact | null>(null);

/** The business contact data from the admin panel, for client components. */
export function ContactProvider({ contact, children }: { contact: Contact; children: ReactNode }) {
  return <ContactContext value={contact}>{children}</ContactContext>;
}

export function useContact() {
  const contact = use(ContactContext);
  if (!contact) throw new Error("useContact necesita un ContactProvider");
  return contact;
}
