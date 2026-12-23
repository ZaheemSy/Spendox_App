import { getMeta, setMeta } from './db/repo';
import { IS_DEV_APP } from './flavor';
import { cleanDeviceCode, DEVICE_CODE_LENGTH, formatDeviceCode, readDeviceCode } from './licence/deviceCode';
import { getDeviceId } from './licence/deviceId';

/**
 * App activation. The code typed on the Activation page is kept in `meta.activation_code`
 * (device only: not in the backup, a restore keeps it). What a code allows is read from CODES
 * every time, so a trial ends by itself.
 * Two kinds: shared codes (5 characters, any phone, CODES) and device codes (20 characters, one phone,
 * `licence/deviceCode.ts`, made in the DEV app). The DEV app needs no code.
 */
export interface CodeInfo {
  /** Last moment the app can be used (local time), null = no end. */
  until: Date | null;
  label: string;
}

/**
 * Codes are kept only as a hash (see `codeHash`), so they cannot be read from the app files.
 * To add a code: run `codeHash('NEWCD')` once (e.g. in a test) and add its value here.
 */
const CODES: Record<string, CodeInfo> = {
  // Trial: ends 31 Dec 2026, 11:59 pm (phone's local time).
  '110ae8383a598c': { until: new Date(2026, 11, 31, 23, 59, 59), label: 'Trial' },
  // Trial: ends 28 Feb 2027, 11:59 pm (phone's local time).
  '076b97aefbdbd1': { until: new Date(2027, 1, 28, 23, 59, 59), label: 'Trial' },
};

/** 53-bit string hash (cyrb53) of the salted code, as 14 hex characters. */
export function codeHash(code: string): string {
  // The app's old name: part of every hash in CODES, changing it kills all shared codes.
  const str = 'zaimspend:' + code;
  let h1 = 0xdeadbeef ^ 7;
  let h2 = 0x41c6ce57 ^ 7;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

export const CODE_LENGTH = 5;

/** Uppercase, letters and numbers only, at most 5 characters. */
export function cleanCode(text: string): string {
  return text
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);
}

/** other-phone: a device code that was not made for this phone. not-longer: the licence in use lasts as long or longer. */
export type CodeCheck =
  | { ok: true; code: string; info: CodeInfo }
  | { ok: false; reason: 'wrong' | 'ended' | 'other-phone' | 'not-longer'; info?: CodeInfo };

export function checkCode(text: string, now = new Date(), deviceId = ''): CodeCheck {
  const isDevice = cleanDeviceCode(text).length === DEVICE_CODE_LENGTH;
  const code = isDevice ? formatDeviceCode(text) : cleanCode(text);
  let info: CodeInfo | undefined;
  if (isDevice) {
    const r = readDeviceCode(code, deviceId);
    if (!r) return { ok: false, reason: 'other-phone' };
    info = { until: r.until, label: r.until ? 'Licence' : 'Full version' };
  } else {
    info = CODES[codeHash(code)];
  }
  if (!info) return { ok: false, reason: 'wrong' };
  if (info.until && now.getTime() > info.until.getTime()) return { ok: false, reason: 'ended', info };
  return { ok: true, code, info };
}

/** 'active': app can be used; 'none': never activated; 'ended': the saved code has run out. */
export async function activationState(now = new Date()): Promise<'active' | 'none' | 'ended'> {
  return (await licence(now)).state;
}

/** The state with what the saved code allows (for Settings and the Activation page). */
export async function licence(now = new Date()): Promise<{ state: 'active' | 'none' | 'ended'; info?: CodeInfo }> {
  if (IS_DEV_APP) return { state: 'active', info: { until: null, label: 'Developer version' } };
  const saved = await getMeta('activation_code');
  if (!saved) return { state: 'none' };
  const r = checkCode(saved, await seenNow(now), await getDeviceId());
  return { state: r.ok ? 'active' : 'ended', info: r.info };
}

export async function activate(text: string, now = new Date()): Promise<CodeCheck> {
  const r = checkCode(text, await seenNow(now), await getDeviceId());
  if (r.ok) {
    // Never swap a licence for a shorter one by mistake.
    const cur = await licence(now);
    const curUntil = cur.info?.until;
    if (cur.state === 'active' && cur.info && (!curUntil || (r.info.until && r.info.until <= curUntil))) {
      return { ok: false, reason: 'not-longer', info: cur.info };
    }
  }
  if (r.ok) await setMeta('activation_code', r.code);
  return r;
}

/**
 * The latest time this phone has shown (kept in `meta.activation_seen`, device only, not in the backup).
 * Setting the phone's clock back does not bring an ended trial back.
 */
async function seenNow(now: Date): Promise<Date> {
  const seen = Number((await getMeta('activation_seen')) || 0);
  if (now.getTime() > seen) {
    await setMeta('activation_seen', String(now.getTime()));
    return now;
  }
  return new Date(seen);
}

export function formatUntil(d: Date): string {
  const day = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const h = d.getHours() % 12 || 12;
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${day}, ${h}:${m} ${d.getHours() < 12 ? 'am' : 'pm'}`;
}
