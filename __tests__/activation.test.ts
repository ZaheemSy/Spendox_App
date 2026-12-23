/**
 * Activation codes, run against a real in-memory SQLite (node:sqlite).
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

// The real key is not in git.
jest.mock('../src/licence/key', () => ({ DEVICE_CODE_KEY: 'test key' }), { virtual: true });

import { initDb } from '../src/db/database';
import { activate, activationState, checkCode, cleanCode } from '../src/activation';

beforeAll(async () => {
  await initDb();
});

test('cleanCode uppercases and keeps 5 letters / numbers', () => {
  expect(cleanCode('ab-c9d')).toBe('ABC9D');
  expect(cleanCode('tr-ial!x')).toBe('TRIAL');
});

test('TRIAL ends 31 Dec 2026 23:59', () => {
  expect(checkCode('trial', new Date(2026, 11, 31, 23, 59, 0)).ok).toBe(true);
  expect(checkCode('trial', new Date(2027, 0, 1, 0, 0, 0))).toEqual(expect.objectContaining({ ok: false, reason: 'ended' }));
  expect(checkCode('ABCDE')).toEqual({ ok: false, reason: 'wrong' });
});

test('activation is saved and a trial runs out', async () => {
  expect(await activationState()).toBe('none');
  expect((await activate('abcde')).ok).toBe(false);
  expect(await activationState()).toBe('none');
  expect((await activate('trial', new Date(2026, 11, 2))).ok).toBe(true);
  expect(await activationState(new Date(2026, 11, 2))).toBe('active');
  expect(await activationState(new Date(2027, 0, 1))).toBe('ended');
});

test('a saved code that was removed locks the app; no shared code is without an end', async () => {
  const { setMeta } = require('../src/db/repo');
  await setMeta('activation_code', 'GONE1');
  expect(await activationState()).toBe('ended');
  const src = require('fs').readFileSync(require('path').join((globalThis as any).process.cwd(), 'src/activation.ts'), 'utf8');
  expect(src.slice(src.indexOf('const CODES'), src.indexOf('};'))).not.toContain('until: null');
});

test('codes are stored only as hashes', () => {
  const src = require('fs').readFileSync(require('path').join((globalThis as any).process.cwd(), 'src/activation.ts'), 'utf8');
  expect(src).not.toMatch(/TRIAL/);
});

test('setting the clock back does not bring an ended trial back', async () => {
  const { setMeta } = require('../src/db/repo');
  await setMeta('activation_code', 'TRIAL');
  expect(await activationState(new Date(2027, 0, 5))).toBe('ended');
  expect(await activationState(new Date(2026, 11, 10))).toBe('ended');
  expect((await activate('trial', new Date(2026, 11, 10))).ok).toBe(false);
});
