/** Own currency of a book / independent wallet (v18), against a real in-memory SQLite (node:sqlite). */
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

import { initDb, PRIVATE_PETTY_ID } from '../src/db/database';
import * as repo from '../src/db/repo';
import * as parties from '../src/db/parties';
import { listLogs } from '../src/db/logs';
import { buildBooksDoc, buildBooksSheets, defaultBooksOptions, loadBooksReport } from '../src/reports/books';

let shop = '';
let india = '';
let trip = '';
let firm = '';

beforeAll(async () => {
  await initDb();
  shop = await repo.createBook('Shop');
  india = await repo.createBook('India', 'INR');
  trip = await repo.createPrivatePetty('Trip', 'USD');
  firm = await parties.createParty('firm', { name: 'Hotel' });
  await repo.addEntry({ kind: 'book', id: shop, type: 'in', amount: 10000, categoryId: null });
  await repo.addEntry({ kind: 'book', id: india, type: 'in', amount: 50000, categoryId: null });
  await repo.addEntry({ kind: 'book', id: india, type: 'out', amount: 7000, categoryId: 'cat_food', firmId: firm });
  await repo.addEntry({ kind: 'book', id: shop, type: 'out', amount: 2000, categoryId: 'cat_food', firmId: firm });
  await repo.addEntry({ kind: 'petty', id: trip, type: 'in', amount: 3000, categoryId: null });
});

test("a book's wallet has its book's currency; no own currency follows the app", async () => {
  const book = (await repo.getBook(india))!;
  expect(book.currency).toBe('INR');
  expect((await repo.getPettyWallet(book.pettyId))!.currency).toBe('INR');
  expect((await repo.getLedgerInfo({ kind: 'petty', id: book.pettyId }))!.currency).toBe('INR');
  expect((await repo.listPrivatePetties()).map(p => [p.id, p.currency])).toEqual([
    [PRIVATE_PETTY_ID, 'AED'],
    [trip, 'USD'],
  ]);

  await repo.setMeta('currency', 'EUR');
  expect((await repo.getBook(shop))!.currency).toBe('EUR');
  expect((await repo.getBook(india))!.currency).toBe('INR');
  await repo.setMeta('currency', 'AED');
});

test('totals over several books are one per currency, never added together', async () => {
  const bank = await repo.getBank();
  expect(bank.balances).toEqual([
    { currency: 'AED', amount: 8000 },
    { currency: 'INR', amount: 43000 },
  ]);
  expect(bank.balance).toBe(8000);
  expect(await repo.booksTotals('2000-01-01')).toEqual([
    { currency: 'AED', totalIn: 10000, totalOut: 2000, count: 2 },
    { currency: 'INR', totalIn: 50000, totalOut: 7000, count: 2 },
  ]);
  expect((await parties.getParty('firm', firm))!.totals.map(t => [t.currency, t.totalOut])).toEqual([
    ['AED', 2000],
    ['INR', 7000],
  ]);
  expect((await repo.listEntriesFor('firm_id', firm)).map(e => e.currency).sort()).toEqual(['AED', 'INR']);
});

test('reports keep currencies apart', async () => {
  const d = await loadBooksReport(defaultBooksOptions(), 'AED');
  expect(d.currencies).toEqual(['AED', 'INR', 'USD']);
  const doc = buildBooksDoc(d);
  expect(doc.stats).toBeUndefined();
  expect(doc.tables[0].rows.map(r => r.map(c => c.text).slice(1))).toEqual([
    ['100.00', '20.00', '80.00', '2'],
    ['500.00', '70.00', '430.00', '2'],
    ['30.00', '0.00', '30.00', '1'],
  ]);
  const [entries, totals] = buildBooksSheets(d);
  expect(entries.rows[0]).toContain('Currency');
  expect(entries.rows.every(r => r.length === entries.widths!.length)).toBe(true);
  expect(JSON.stringify(totals.rows)).toContain('Overall (INR)');

  // One book: its own currency, laid out as before
  const one = await loadBooksReport(defaultBooksOptions({ scope: 'pick', picked: [{ kind: 'book', id: india }] }), 'AED');
  expect(one.currencies).toEqual(['INR']);
  expect(buildBooksDoc(one).stats).toHaveLength(4);
  expect(buildBooksSheets(one)[0].rows[0]).not.toContain('Currency');
});

test('changing it later keeps the amounts, is logged, and survives backup and delete', async () => {
  await repo.updateBook(shop, 'Shop', 'SAR');
  expect(await repo.getBook(shop)).toMatchObject({ currency: 'SAR', balance: 8000 });
  await repo.updatePrivatePetty(trip, 'Trip 2', 'GBP');
  expect(await repo.getPettyWallet(trip)).toMatchObject({ name: 'Trip 2', currency: 'GBP' });
  const edits = (await listLogs()).filter(l => l.action === 'edited').map(l => l.detail);
  expect(edits).toEqual(['Name: Trip → Trip 2\nCurrency: USD → GBP', 'Currency: AED → SAR']);
  // Only a new name: the currency stays. null: back to the app's.
  await repo.updateBook(shop, 'Shop 2');
  expect((await repo.getBook(shop))!.currency).toBe('SAR');
  await repo.updateBook(shop, 'Shop 2', null);
  expect(await repo.getOwnCurrency({ kind: 'book', id: shop })).toBeNull();
  expect((await repo.getBook(shop))!.currency).toBe('AED');

  await repo.replaceAll(JSON.parse(JSON.stringify(await repo.exportAll())));
  expect((await repo.getBook(india))!.currency).toBe('INR');
  expect((await repo.getPettyWallet(trip))!.currency).toBe('GBP');

  await repo.deleteBook(india);
  const lines = (await listLogs()).filter(l => l.placeId === india && l.amount != null);
  expect(lines.length).toBeGreaterThan(0);
  expect(lines.every(l => l.currency === 'INR')).toBe(true);
});

test('a backup from before own currencies follows the app', async () => {
  const snap: any = JSON.parse(JSON.stringify(await repo.exportAll()));
  for (const t of ['books', 'petty_wallets', 'logs']) for (const r of snap[t]) delete r.currency;
  await repo.replaceAll(snap);
  expect((await repo.listBooks()).every(b => b.currency === 'AED')).toBe(true);
});
