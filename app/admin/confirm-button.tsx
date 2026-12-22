"use client";

import type { ReactNode } from "react";

/** Submit button that asks before an action the customer gets an email about. */
export function ConfirmButton({ name, value, question, className, children }: {
  name: string; value: string; question: string; className: string; children: ReactNode;
}) {
  return (
    <button className={className} type="submit" name={name} value={value} onClick={(event) => { if (!confirm(question)) event.preventDefault(); }}>
      {children}
    </button>
  );
}
