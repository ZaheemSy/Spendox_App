/**
 * Device codes (one phone, extendable), run against a real in-memory SQLite (node:sqlite).
 */
jest.mock('@op-engineering/op-sqlite', () => {
  const { DatabaseSync } = require('node:sqlite');
  return {
    open: () => {
      const d = new DatabaseSync(':memory:');
      const execute = async (sql: string, params: any[] = []) => ({ rows: d.prepare(sql).all(...params) });
      return {
        execute,
        transaction: async (fn: (tx: any) => Promise<void>) => {
          d.exec('BEGIN');
          try {
            await fn({ execute });
            d.exec('COMMIT');
          } catch (e) {
            d.exec('ROLLBACK');
            throw e;
          }
        },
      };
    },
  };
});
// The real key and password are not in git.
jest.mock('../src/licence/key', () => ({ DEVICE_CODE_KEY: 'test key' }), { virtual: true });
jest.mock('../src/licence/deviceId', () => ({ getDeviceId: async () => 'a3f9c2e17b44d0e8' }));
jest.mock(
  '../src/developer/password',
  () => {
    const c = require('crypto');
    const f = (b: any) => c.createHash('sha256').update(b).digest();
    const S = 'salt';
    let h = f(S + 'pässword');
    for (let i = 0; i < 5000; i++) h = f((globalThis as any).Buffer.concat([h, (globalThis as any).Buffer.from(S)]));
    return { PASSWORD_SALT: S, PASSWORD_HASH: h.toString('hex') };
  },
  { virtual: true },
);

import { initDb } from '../src/db/database';
import { setMeta } from '../src/db/repo';
import { activate, activationState, licence } from '../src/activation';
import { cleanDeviceCode, findDeviceCode, findDeviceId, formatDeviceId, readDeviceCode } from '../src/licence/deviceCode';
import { hex, hmacSha256, sha256, utf8 } from '../src/licence/sha256';
import { makeDeviceCode } from '../src/developer/makeCode';
import { checkDevPassword } from '../src/developer/devAuth';

const crypto = require('crypto');
const PHONE = 'a3f9c2e17b44d0e8';
const OTHER = 'b1c2d3e4f5a6b7c8';

beforeAll(async () => {
  await initDb();
});
beforeEach(async () => {
  await setMeta('activation_code', '');
  await setMeta('activation_seen', '0');
});

test('SHA-256 and HMAC match Node', () => {
  for (const t of ['', 'abc', 'x'.repeat(55), 'y'.repeat(56), 'z'.repeat(64), 'Spendox ✓'.repeat(20)]) {
    expect(hex(sha256(utf8(t)))).toBe(crypto.createHash('sha256').update(t).digest('hex'));
    for (const k of ['key', 'k'.repeat(100)]) {
      expect(hex(hmacSha256(utf8(k), utf8(t)))).toBe(crypto.createHmac('sha256', k).update(t).digest('hex'));
    }
  }
});

test('a code works only on its phone and carries its last day', () => {
  const code = makeDeviceCode(PHONE, new Date(2027, 1, 28));
  expect(code).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){4}[0-9A-HJKMNP-TV-Z]{4}$/);
  expect(readDeviceCode(code, PHONE)).toEqual({ until: new Date(2027, 1, 28, 23, 59, 59) });
  expect(readDeviceCode(code.toLowerCase().replace(/-/g, ' '), PHONE)).not.toBeNull();
  expect(readDeviceCode(code, OTHER)).toBeNull();
  expect(readDeviceCode(code, '')).toBeNull();
  expect(readDeviceCode(makeDeviceCode(PHONE, null), PHONE)).toEqual({ until: null });
});

test('changing any character breaks the code', () => {
  const c = cleanDeviceCode(makeDeviceCode(PHONE, new Date(2027, 1, 28)));
  for (let i = 0; i < c.length; i++) {
    expect(readDeviceCode(c.slice(0, i) + (c[i] === 'A' ? 'B' : 'A') + c.slice(i + 1), PHONE)).toBeNull();
  }
});

test('finds the ID and the code inside a whole message', () => {
  const id = formatDeviceId(PHONE);
  expect(findDeviceId(`My Spendox Device ID: ${id}`)).toBe(id);
  const code = makeDeviceCode(PHONE, null);
  expect(findDeviceCode(`Your Spendox code:\n${code}\n\nNo end date. Copy this message`)).toBe(code);
  expect(() => makeDeviceCode('A3F9-C2E1-7B44-D0', null)).toThrow('16 characters');
  expect(formatDeviceId('3f9c2e17b44d0e8')).toBe('03F9-C2E1-7B44-D0E8');
});

test('activate, end, extend; clock back does not help', async () => {
  const jan = makeDeviceCode(PHONE, new Date(2027, 0, 31));
  const mar = makeDeviceCode(PHONE, new Date(2027, 2, 31));
  expect(await activate(makeDeviceCode(OTHER, null), new Date(2027, 0, 5))).toEqual({ ok: false, reason: 'other-phone' });
  expect((await activate(jan, new Date(2027, 0, 5))).ok).toBe(true);
  expect(await activationState(new Date(2027, 0, 31, 23, 59))).toBe('active');
  expect(await activationState(new Date(2027, 1, 1))).toBe('ended');
  expect(await activationState(new Date(2027, 0, 5))).toBe('ended');
  expect(await activate(jan, new Date(2027, 0, 5))).toEqual(expect.objectContaining({ ok: false, reason: 'ended' }));
  expect((await activate(mar, new Date(2027, 1, 2))).ok).toBe(true);
  expect((await licence(new Date(2027, 1, 2))).info?.until).toEqual(new Date(2027, 2, 31, 23, 59, 59));
});

test('extending early works, a shorter or equal code is refused and keeps the licence', async () => {
  const now = new Date(2027, 0, 5);
  const mar = makeDeviceCode(PHONE, new Date(2027, 2, 31));
  expect((await activate(mar, now)).ok).toBe(true);
  for (const c of [mar, makeDeviceCode(PHONE, new Date(2027, 0, 31))]) {
    expect(await activate(c, now)).toEqual(expect.objectContaining({ ok: false, reason: 'not-longer' }));
  }
  expect((await activate(makeDeviceCode(PHONE, new Date(2027, 5, 30)), now)).ok).toBe(true);
  expect((await activate(makeDeviceCode(PHONE, null), now)).ok).toBe(true);
  expect(await activate(mar, now)).toEqual(expect.objectContaining({ ok: false, reason: 'not-longer' }));
  expect(await activationState(new Date(2050, 0, 1))).toBe('active');
});

test('developer password: right, wrong, locked for an hour after 5', async () => {
  const t = Date.UTC(2027, 0, 1);
  expect(await checkDevPassword('pässword', t)).toBeNull();
  for (let i = 4; i > 0; i--) expect(await checkDevPassword('no', t)).toBe(`Wrong password. ${i} left.`);
  expect(await checkDevPassword('no', t)).toContain('Locked');
  expect(await checkDevPassword('pässword', t)).toContain('Try again in 60 min');
  expect(await checkDevPassword('pässword', t + 3600001)).toBeNull();
});

test('the source is the user version', () => {
  const src = require('fs').readFileSync(require('path').join((globalThis as any).process.cwd(), 'src/flavor.ts'), 'utf8');
  expect(src).toContain('IS_DEV_APP: boolean = false');
  expect(src).not.toMatch(/from '\.\/developer/);
});
