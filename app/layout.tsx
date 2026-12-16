import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/archivo/standard.css";
import "@fontsource-variable/archivo/standard-italic.css";
import "./globals.css";
import "./animations.css";

export const metadata: Metadata = {
  title: { default: "JALP Security | Alarmas y monitoreo en Rosario", template: "%s | JALP Security" },
  description:
    "Sistemas electrónicos de seguridad para casas, comercios, edificios y empresas. Instalación, mantenimiento y monitoreo las 24 horas en Rosario y la región.",
  icons: { icon: "/figma/jalp-logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  );
}
