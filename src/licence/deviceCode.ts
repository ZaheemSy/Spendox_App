/* eslint-disable no-bitwise */
import { DEVICE_CODE_KEY } from './key';
import { hmacSha256, utf8 } from './sha256';

/**
 * Device codes: one code works on one phone. XXXX-XXXX-XXXX-XXXX-XXXX (20 characters, Crockford base32 = 100 bits):
 *   20 bits: version (4) + last day (16, days since 2026-01-01; 0xFFFF = no end)
 *   80 bits: seal = HMAC-SHA256(key, "<DEVICE ID>|<the 20 bits>"), cut
 * This file only reads codes. Making them is in `developer/makeCode.ts`, which is not in the user APK.
 */
export const DEVICE_CODE_LENGTH = 20;
export const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no I, L, O, U
export const EPOCH = Date.UTC(2026, 0, 1);
export const DAY = 86400000;
export const UNLIMITED = 0xffff;
export const VERSION = 1;
const ID_LENGTH = 16;

const groups = (t: string) => t.replace(/(.{4})(?=.)/g, '$1-');

/** Capitals, no spaces / dashes, O → 0, I / L → 1. */
export const cleanDeviceCode = (t: string) =>
  t
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
export const formatDeviceCode = (t: string) => groups(cleanDeviceCode(t));

/** The code inside a pasted text: also when the whole message was copied. */
export function findDeviceCode(text: string): string {
  const m = text.match(/\b[0-9A-Z]{4}(?:-[0-9A-Z]{4}){4}\b/i);
  return formatDeviceCode(m ? m[0] : text);
}

const hexOnly = (id: string) => id.toUpperCase().replace(/[^0-9A-F]/g, '');
/** This phone's ID: some phones drop leading zeros, so it is filled up to 16. */
export const formatDeviceId = (id: string) => {
  const h = hexOnly(id);
  return h ? groups(h.padStart(ID_LENGTH, '0')) : '';
};
/** What the developer pasted: the ID inside a message, or the text itself. Not filled up, so a missing character shows. */
export function findDeviceId(text: string): string {
  const m = text.match(/\b[0-9A-F]{4}(?:[- ]?[0-9A-F]{4}){3}\b/i);
  return groups(hexOnly(m ? m[0] : text));
}
export const isFullDeviceId = (id: string) => hexOnly(id).length === ID_LENGTH;

export const bitsOf = (n: number, width: number) => Array.from({ length: width }, (_, i) => (n >>> (width - 1 - i)) & 1);

export function seal(deviceId: string, payload: number[]): number[] {
  const mac = hmacSha256(utf8(DEVICE_CODE_KEY), utf8(`${hexOnly(formatDeviceId(deviceId))}|${payload.join('')}`));
  return Array.from(mac.slice(0, 10)).flatMap(b => bitsOf(b, 8));
}

/** The last moment this code allows on this phone (`until` null = no end); null = not a code for this phone. */
export function readDeviceCode(code: string, deviceId: string): { until: Date | null } | null {
  const c = cleanDeviceCode(code);
  if (c.length !== DEVICE_CODE_LENGTH || !hexOnly(deviceId)) return null;
  const values = Array.from(c, ch => ALPHABET.indexOf(ch));
  if (values.includes(-1)) return null;
  const bits = values.flatMap(v => bitsOf(v, 5));
  const payload = bits.slice(0, 20);
  if (seal(deviceId, payload).join('') !== bits.slice(20).join('')) return null;
  if (parseInt(payload.slice(0, 4).join(''), 2) !== VERSION) return null;
  const day = parseInt(payload.slice(4).join(''), 2);
  if (day === UNLIMITED) return { until: null };
  const d = new Date(EPOCH + day * DAY);
  return { until: new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59) };
}
