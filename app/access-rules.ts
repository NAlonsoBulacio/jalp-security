// Access request rules, shared by the form and the server. No imports from the app, so the test can load this file with plain Node.

export type CustomerStatus = "pending" | "invited" | "active" | "rejected" | "suspended";

export const customerStatusLabels: Record<CustomerStatus, string> = {
  pending: "Pendiente",
  invited: "Aprobada, falta activar",
  active: "Activa",
  rejected: "Rechazada",
  suspended: "Suspendida",
};

// No commas, quotes or brackets: the address goes straight into the mail "to" header.
export function validEmail(email: string) {
  return /^[^\s@,;<>"'()]+@[^\s@,;<>"'()]+\.[^\s@,;<>"'()]+$/.test(email);
}

export function validPhone(phone: string) {
  const digits = phone.replace(/\D/g, "").length;
  return digits >= 8 && digits <= 15;
}

const compact = (text: string) => text.replace(/[\s.-]/g, "");

function validCuit(cuit: string) {
  if (!/^\d{11}$/.test(cuit)) return false;
  const sum = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((total, weight, index) => total + weight * Number(cuit[index]), 0);
  return (11 - (sum % 11)) % 11 === Number(cuit[10]);
}

/** Companies have a CUIT that starts with 30, 33 or 34. */
export function isCompany(cuit: string) {
  return /^3[034]/.test(compact(cuit));
}

const provinces = [
  "Buenos Aires", "Ciudad Autónoma de Buenos Aires", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos",
  "Formosa", "Jujuy", "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis",
  "Santa Cruz", "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán",
];

type Rule = {
  label: string;
  required?: boolean;
  max: number;
  options?: string[];
  clean?: (value: string) => string;
  valid?: (value: string) => boolean;
  error?: string;
};

/** What the access request asks for, in the order of the form. Change what is required or valid here: the form and the server both use it. */
export const requestRules = {
  firstName: { label: "Nombre", required: true, max: 60 },
  lastName: { label: "Apellido", required: true, max: 60 },
  dni: { label: "DNI", required: true, max: 12, clean: compact, valid: (dni) => /^\d{7,8}$/.test(dni), error: "Ingresá un DNI de 7 u 8 números." },
  email: { label: "Correo electrónico", required: true, max: 160, clean: (email) => email.toLowerCase(), valid: validEmail, error: "Ingresá un correo válido." },
  phone: { label: "Celular", required: true, max: 30, valid: validPhone, error: "Ingresá un celular con característica." },
  address: { label: "Dirección", required: true, max: 160 },
  city: { label: "Localidad", required: true, max: 80 },
  province: { label: "Provincia", required: true, max: 40, options: provinces },
  postalCode: { label: "Código postal", required: true, max: 10, clean: (code) => compact(code).toUpperCase(), valid: (code) => /^(\d{4}|[A-Z]\d{4}[A-Z]{3})$/.test(code), error: "Ingresá un código postal válido. Ej.: 2000." },
  cuit: { label: "CUIT", max: 16, clean: compact, valid: validCuit, error: "Revisá el CUIT: son 11 números y el último no coincide con el resto." },
  taxCondition: { label: "Condición frente al IVA", max: 40, options: ["Consumidor final", "Monotributista", "Responsable inscripto", "Exento"] },
  companyName: { label: "Razón social", max: 160 },
} satisfies Record<string, Rule>;

export type RequestField = keyof typeof requestRules;
export type AccessRequest = Record<RequestField, string>;
export type RequestErrors = Partial<Record<RequestField, string>>;

export function parseRequest(get: (field: string) => unknown) {
  const request = {} as AccessRequest;
  const errors: RequestErrors = {};
  for (const [field, rule] of Object.entries(requestRules) as [RequestField, Rule][]) {
    const text = String(get(field) ?? "").replace(/\s+/g, " ").trim();
    const value = rule.clean ? rule.clean(text) : text;
    if (!value && rule.required) errors[field] = "Completá este dato.";
    else if (value.length > rule.max) errors[field] = "Es demasiado largo.";
    else if (value && rule.options && !rule.options.includes(value)) errors[field] = "Elegí una opción de la lista.";
    else if (value && rule.valid && !rule.valid(value)) errors[field] = rule.error;
    request[field] = value;
  }
  if (!isCompany(request.cuit)) {
    request.companyName = "";
    delete errors.companyName;
  }
  return { request, errors };
}
