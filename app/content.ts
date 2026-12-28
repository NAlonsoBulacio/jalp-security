/** Business data edited in the admin panel (business.ts); these apply until it is saved there. */
export const businessDefaults = {
  legalName: "JALP Security S.R.L.",
  phone: "(0341) 435-5257",
  whatsappNumber: "5493414355257",
  email: "jalp@jalpsecurity.com.ar",
  address: "Cafferata 346, Rosario",
  hours: "Lun a vie, 8:30 a 18:00",
  instagram: "",
  facebook: "https://www.facebook.com/139012689456808/",
  linkedin: "https://ar.linkedin.com/in/jalpsecurity",
  // Empty here: business.ts takes them from TRANSFER_* until they are saved in the panel.
  transferAlias: "",
  transferCbu: "",
  transferHolder: "",
  transferCuit: "",
  transferBank: "",
};

export type BusinessInfo = typeof businessDefaults;
export type Contact = ReturnType<typeof contactLinks>;

export const businessLabels: Record<keyof BusinessInfo, string> = {
  legalName: "Razón social",
  phone: "Teléfono",
  whatsappNumber: "WhatsApp",
  email: "Correo",
  address: "Dirección",
  hours: "Horario de atención",
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  transferAlias: "Alias",
  transferCbu: "CBU / CVU",
  transferHolder: "Titular",
  transferCuit: "CUIT",
  transferBank: "Banco",
};

const required = new Set(["legalName", "phone", "whatsappNumber", "email", "address", "hours"]);
const urls = new Set(["instagram", "facebook", "linkedin"]);

/** Checks the business form from the admin panel; the values end up in links and emails. */
export function parseBusiness(get: (field: string) => unknown): { business: BusinessInfo } | { error: string } {
  const business = { ...businessDefaults };
  for (const field of Object.keys(businessDefaults) as (keyof BusinessInfo)[]) {
    const value = String(get(field) ?? "").replace(/\s+/g, " ").trim();
    if (value.length > 200) return { error: `«${businessLabels[field]}» es demasiado largo.` };
    if (!value && required.has(field)) return { error: `Completá «${businessLabels[field]}».` };
    business[field] = value;
  }
  const phoneDigits = business.phone.replace(/\D/g, "").length;
  if (phoneDigits < 8 || phoneDigits > 15) return { error: "El teléfono no parece válido." };
  if (!/^\+?[\d\s-]{10,20}$/.test(business.whatsappNumber)) return { error: "El WhatsApp tiene que ser solo números, con 549 y la característica." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(business.email)) return { error: "El correo no parece válido." };
  for (const field of urls) {
    const value = business[field as keyof BusinessInfo];
    if (value && !/^https:\/\/[^\s"'<>]+$/.test(value)) return { error: "Las redes tienen que ser direcciones completas, que empiecen con https://." };
  }
  return { business };
}

/** The business data plus the links built from it. */
export function contactLinks(info: BusinessInfo) {
  const digits = info.phone.replace(/\D/g, "");
  return {
    ...info,
    // Argentine numbers are written with a leading 0 for the area code: (0341) → +54 341.
    phoneUrl: `tel:+${digits.startsWith("54") ? digits : `54${digits.replace(/^0/, "")}`}`,
    maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`JALP Security ${info.address}`)}`,
    whatsapp: `https://wa.me/${info.whatsappNumber.replace(/\D/g, "")}`,
  };
}

/** Ventanilla Única Federal claim form; Res. 274/2021 requires a link to it. */
export const consumerClaimsUrl = "https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario";

// The home design labels the first item "Soluciones" and scrolls to its own monitoring section.
export function navigationFor(pathname: string) {
  const home = pathname === "/";
  return [
    { label: home ? "Soluciones" : "Servicios", href: "/servicios" },
    { label: "Monitoreo", href: home ? "#monitoreo" : "/servicios/alarmas#monitoreo" },
    { label: "Equipos", href: "/equipos" },
    { label: "Empresa", href: "/nosotros" },
    { label: "Contacto", href: "/contacto" },
    { label: "FAQ", href: "/preguntas-frecuentes" },
  ];
}

export function contactHref(pathname: string) {
  return pathname === "/contacto" ? "#formulario" : "/contacto";
}

export type Product = {
  id: string;
  /** Smartock product id when `id` is one of its variants. */
  variantOf?: string;
  name: string;
  /** Last words of the name, shown in italics on the product page. */
  emphasis: string;
  category: string;
  /** null when the product can't be bought online (no price or no stock). */
  price: number | null;
  /** Units available; undefined when the catalog doesn't report stock. */
  stock?: number;
  /** Local drawing in /public/figma (the built-in catalog). */
  artwork?: string;
  /** Photo URL from Smartock. */
  image?: string;
  description: string;
  specs?: [string, string][];
};

export const products: Product[] = [
  {
    id: "camara",
    name: "Cámara WiFi Full HD interior",
    emphasis: "Full HD interior",
    category: "Cámaras",
    price: 89900,
    artwork: "wifi-camera",
    description: "Cámara para ambientes interiores, con conexión WiFi y video Full HD.",
    specs: [["Uso", "Interior"], ["Conexión", "WiFi"], ["Video", "Full HD"]],
  },
  {
    id: "kit-alarma",
    name: "Kit alarma inalámbrica hogar",
    emphasis: "inalámbrica hogar",
    category: "Alarmas",
    price: 329000,
    artwork: "alarm-kit",
    description: "Kit de alarma inalámbrica para el hogar. Instalación opcional.",
  },
  {
    id: "control-biometrico",
    name: "Control biométrico inteligente",
    emphasis: "inteligente",
    category: "Accesos",
    price: null,
    artwork: "biometric-reader",
    description: "Control biométrico para gestionar el acceso a tu propiedad.",
  },
  {
    id: "sensor-humo",
    name: "Sensor de humo fotoeléctrico",
    emphasis: "fotoeléctrico",
    category: "Incendio y gas",
    price: 42500,
    artwork: "smoke-sensor",
    description: "Sensor fotoeléctrico para la detección de humo.",
  },
];

export const services: [icon: string, title: string, description: string, href?: string][] = [
  ["siren", "Alarmas contra robo y asalto", "Sensores y avisos para proteger tu propiedad.", "/servicios/alarmas"],
  ["headset", "Monitoreo 24 horas", "Nuestra central recibe señales todos los días del año."],
  ["camera", "Cámaras y grabación digital", "Registrá lo que pasa y revisalo desde el celular."],
  ["key", "Control de accesos", "Gestioná el ingreso a edificios, oficinas y cocheras."],
  ["fire", "Detección de incendio y gas", "Detectores para advertir humo o fugas de gas."],
  ["intercom", "Porteros y video porteros", "Identificá a quien llama antes de abrir."],
  ["route", "Control de rondas", "Registrá recorridos y puntos de control."],
  ["tool", "Servicio técnico", "Mantenimiento y asistencia para tu sistema."],
];

export const faqTopics: { id: string; title: string; questions: [string, string][] }[] = [
  {
    id: "alarmas-y-monitoreo",
    title: "Alarmas y monitoreo",
    questions: [
      ["¿Necesito una línea telefónica fija?", "No. Tu alarma también puede comunicar por radio, GPRS o internet. En el relevamiento definimos qué vía conviene para tu propiedad."],
      ["Ya tengo una alarma instalada. ¿Le puedo sumar monitoreo?", "Podemos revisar tu sistema actual para confirmar si es compatible y qué vía de comunicación conviene."],
      ["¿Qué pasa cuando se dispara mi alarma?", "El panel envía una señal a la central. Un operador la verifica, sigue el protocolo que acordamos con vos y avisa a tus contactos o a las fuerzas de seguridad cuando corresponde."],
    ],
  },
  {
    id: "asesoramiento-e-instalacion",
    title: "Asesoramiento e instalación",
    questions: [
      ["¿Cómo sigue después de pedir asesoramiento?", "Un asesor te responde en horario comercial. Si hace falta, coordina una visita para relevar tu propiedad, explicarte las opciones y enviarte una propuesta."],
      ["¿Trabajan fuera de Rosario?", "Atendemos en Rosario y la región. Escribinos con tu localidad para confirmar la cobertura."],
      ["¿Para qué tipo de propiedades ofrecen sistemas?", "Trabajamos con casas y departamentos, comercios y oficinas, edificios y consorcios, industrias y empresas."],
    ],
  },
  {
    id: "equipos-y-soporte",
    title: "Equipos y soporte",
    questions: [
      ["¿Puedo comprar un equipo sin instalación?", "Sí. La instalación es opcional. Si necesitás ayuda para elegir o instalar un equipo, consultanos."],
      ["Ya soy cliente, ¿cómo pido servicio técnico?", "En el formulario de contacto, elegí «Ya soy cliente: servicio técnico» y contanos qué está pasando con tu sistema."],
    ],
  },
];

const numberFormat = new Intl.NumberFormat("es-AR");

export function formatPrice(amount: number) {
  return "$ " + numberFormat.format(amount);
}

export function emailDraft(email: string, subject: string, body: string) {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// Lowercase without accents, so "electronica" finds "ELECTRÓNICA".
export function plain(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** True when every word of the query appears in the text. */
export function matchesSearch(text: string, query: string) {
  return plain(query).split(/\s+/).filter(Boolean).every((word) => plain(text).includes(word));
}
