/**
 * Currency of a book / wallet. `books.currency` and `petty_wallets.currency` (v18) hold a code, or NULL = the app's
 * currency (Settings > Currency). A book's wallet always has its book's currency. Amounts are never converted, so
 * amounts of different currencies are never added together: totals over several books / wallets are one per currency.
 */

/** SQL: the app's own currency. */
export const APP_CURRENCY_SQL = "COALESCE((SELECT value FROM meta WHERE key = 'currency'), 'AED')";

/** SQL: the currency code of a ledger, given the SQL for its kind ('book' | 'petty') and id. Anything else: the app's. */
export const currencySql = (kind: string, id: string) => `COALESCE(
  CASE ${kind}
    WHEN 'book' THEN (SELECT cb.currency FROM books cb WHERE cb.id = ${id})
    WHEN 'petty' THEN (SELECT CASE WHEN cw.book_id IS NULL THEN cw.currency ELSE cb.currency END
                       FROM petty_wallets cw LEFT JOIN books cb ON cb.id = cw.book_id WHERE cw.id = ${id})
  END, ${APP_CURRENCY_SQL})`;

export interface CurrencyTotals {
  currency: string;
  totalIn: number;
  totalOut: number;
  count: number;
}

export interface CurrencyAmount {
  currency: string;
  amount: number;
}

/** The app's currency first, then by code. */
export function mainFirst<T extends { currency: string }>(list: T[], main: string): T[] {
  return [...list].sort((a, b) =>
    a.currency === b.currency ? 0 : a.currency === main ? -1 : b.currency === main ? 1 : a.currency < b.currency ? -1 : 1,
  );
}

/** One sum per currency, the app's currency first. Never empty: with no items it is 0 in the app's currency. */
export function sumByCurrency<T extends { currency: string }>(items: T[], main: string, amount: (x: T) => number): CurrencyAmount[] {
  const map = new Map<string, number>();
  for (const x of items) map.set(x.currency, (map.get(x.currency) ?? 0) + amount(x));
  if (!map.size) map.set(main, 0);
  return mainFirst([...map].map(([currency, sum]) => ({ currency, amount: sum })), main);
}

export interface CurrencyMoney {
  currency: string;
  balance: number;
  added: number;
  spent: number;
  /** Wallets: cash taken out that was not spent. */
  removed: number;
}

/** Balance, added and spent of books / wallets, one per currency (app's first, never empty, never added together). */
export function moneyByCurrency(
  items: { currency: string; balance: number; totalIn: number; totalOut: number; removed?: number }[],
  main: string,
): CurrencyMoney[] {
  return sumByCurrency(items, main, x => x.balance).map(({ currency, amount }) => {
    const own = items.filter(x => x.currency === currency);
    return {
      currency,
      balance: amount,
      added: own.reduce((n, x) => n + x.totalIn, 0),
      spent: own.reduce((n, x) => n + x.totalOut, 0),
      removed: own.reduce((n, x) => n + (x.removed ?? 0), 0),
    };
  });
}
