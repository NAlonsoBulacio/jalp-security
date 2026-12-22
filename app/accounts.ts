// Customer account rules. No imports from the app, so the test can load this file with plain Node.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const keyLength = 64;

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => scrypt(password, salt, keyLength, (error, key) => error ? reject(error) : resolve(key)));
}

/** "salt:hash" in hex, with scrypt. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

export async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = await derive(password, Buffer.from(salt, "hex"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// No commas, quotes or brackets: the address goes straight into the mail "to" header.
export function validEmail(email: string) {
  return /^[^\s@,;<>"'()]+@[^\s@,;<>"'()]+\.[^\s@,;<>"'()]+$/.test(email);
}

export function validPhone(phone: string) {
  const digits = phone.replace(/\D/g, "").length;
  return digits >= 8 && digits <= 15;
}

export const minPasswordLength = 8;

export function passwordError(password: string) {
  if (password.length < minPasswordLength) return `La contraseña tiene que tener al menos ${minPasswordLength} caracteres.`;
  if (password.length > 200) return "La contraseña es demasiado larga.";
}

/** Where to go after signing in: only paths of this site, never another host. */
export function safeReturn(path: unknown) {
  const value = String(path ?? "");
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/cuenta";
}
