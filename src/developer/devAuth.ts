import { getMeta, setMeta } from '../db/repo';
import { hex, sha256, utf8 } from '../licence/sha256';
import { PASSWORD_HASH, PASSWORD_SALT } from './password';

/** DEV APK ONLY. Password of the Developer page: only a salted, stretched hash is kept (scripts/set-dev-password.sh). */
const MAX_TRIES = 5;
const LOCK_MS = 60 * 60 * 1000;

export function hashPassword(password: string, salt: string): string {
  const saltBytes = utf8(salt);
  let h = sha256(utf8(salt + password));
  const buf = new Uint8Array(h.length + saltBytes.length);
  buf.set(saltBytes, h.length);
  for (let i = 0; i < 5000; i++) {
    buf.set(h);
    h = sha256(buf);
  }
  return hex(h);
}

/** null = right password, otherwise what to show. 5 wrong tries lock it for 1 hour. */
export async function checkDevPassword(password: string, now = Date.now()): Promise<string | null> {
  if (!PASSWORD_HASH) return 'No password set yet. Run scripts/set-dev-password.sh on the Mac and build again.';
  const lockedUntil = Number((await getMeta('dev_locked_until')) || 0);
  if (lockedUntil > now) return `Too many wrong tries. Try again in ${Math.ceil((lockedUntil - now) / 60000)} min.`;
  if (hashPassword(password, PASSWORD_SALT) === PASSWORD_HASH) {
    await setMeta('dev_tries', '0');
    return null;
  }
  const tries = Number((await getMeta('dev_tries')) || 0) + 1;
  if (tries >= MAX_TRIES) {
    await setMeta('dev_tries', '0');
    await setMeta('dev_locked_until', String(now + LOCK_MS));
    return 'Too many wrong tries. Locked for 1 hour.';
  }
  await setMeta('dev_tries', String(tries));
  return `Wrong password. ${MAX_TRIES - tries} left.`;
}
