/** Backup files: which ones the app accepts. */
jest.mock('@op-engineering/op-sqlite', () => ({ open: jest.fn() }));

import { parseBackup } from '../src/backup/backup';

const file = (app: string) =>
  JSON.stringify({
    app,
    format: 2,
    data: { categories: [], books: [], petty_wallets: [], entries: [], bank_txns: [] },
  });

test('a Spendox backup is accepted', () => {
  expect(parseBackup(file('spendox')).format).toBe(2);
});

test('a backup made before the rename (zaimspend) is still accepted', () => {
  expect(parseBackup(file('zaimspend')).format).toBe(2);
});

test('a file of another app is refused', () => {
  expect(() => parseBackup(file('other'))).toThrow('not a Spendox backup');
});
