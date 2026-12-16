export const contact = {
  phone: "(0341) 435-5257",
  phoneUrl: "tel:+543414355257",
  address: "Cafferata 346, Rosario",
  hours: "Lun a vie, 8:30 a 18:00",
  email: "jalp@jalpsecurity.com.ar",
  maps: "https://www.google.com/maps/search/?api=1&query=JALP+Security+Cafferata+346+Rosario",
  whatsapp: "https://wa.me/5493414355257",
};

export const navigation = [
  { label: "Soluciones", href: "#soluciones" },
  { label: "Monitoreo", href: "#monitoreo" },
  { label: "Equipos", href: "#equipos" },
  { label: "Empresa", href: "#empresa" },
  { label: "Contacto", href: "#contacto" },
  { label: "FAQ", href: "#preguntas-frecuentes" },
];

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number | null;
  artwork: string;
  description: string;
};

export const products: Product[] = [
  {
    id: "camara",
    name: "Cámara WiFi Full HD interior",
    category: "Cámaras",
    price: 89900,
    artwork: "wifi-camera",
    description: "Cámara para ambientes interiores, con conexión WiFi y video Full HD.",
  },
  {
    id: "kit-alarma",
    name: "Kit alarma inalámbrica hogar",
    category: "Alarmas",
    price: 329000,
    artwork: "alarm-kit",
    description: "Kit de alarma inalámbrica para el hogar. Instalación opcional.",
  },
  {
    id: "control-biometrico",
    name: "Control biométrico inteligente",
    category: "Accesos",
    price: null,
    artwork: "biometric-reader",
    description: "Control biométrico para gestionar el acceso a tu propiedad.",
  },
  {
    id: "sensor-humo",
    name: "Sensor de humo fotoeléctrico",
    category: "Incendio y gas",
    price: 42500,
    artwork: "smoke-sensor",
    description: "Sensor fotoeléctrico para la detección de humo.",
  },
];

const numberFormat = new Intl.NumberFormat("es-AR");

export function formatPrice(amount: number) {
  return "$ " + numberFormat.format(amount);
}

export function emailDraft(subject: string, body: string) {
  return `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
