export const contact = {
  phone: "(0341) 435-5257",
  phoneUrl: "tel:+543414355257",
  address: "Cafferata 346, Rosario",
  hours: "Lun a vie, 8:30 a 18:00",
  email: "jalp@jalpsecurity.com.ar",
  maps: "https://www.google.com/maps/search/?api=1&query=JALP+Security+Cafferata+346+Rosario",
  whatsapp: "https://wa.me/5493414355257",
};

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
  name: string;
  /** Last words of the name, shown in italics on the product page. */
  emphasis: string;
  category: string;
  price: number | null;
  artwork: string;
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

export function emailDraft(subject: string, body: string) {
  return `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
