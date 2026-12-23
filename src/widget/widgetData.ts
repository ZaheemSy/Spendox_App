import { initDb } from '../db/database';
import { getCurrency, getLedgerSummary, getQuickLedger } from '../db/repo';
import type { SpendoxWidgetData } from './SpendoxWidget';

/** The widget shows the book / Perse used last for a quick entry (the first one by default). */
export async function loadWidgetData(): Promise<SpendoxWidgetData> {
  try {
    await initDb();
    const ledger = await getQuickLedger();
    if (!ledger) return { walletName: 'No book or wallet yet', currency: await getCurrency(), balance: 0, spentToday: 0 };
    const s = await getLedgerSummary(ledger);
    return { walletName: ledger.name, currency: ledger.currency, balance: s.balance, spentToday: s.outToday };
  } catch (e) {
    console.warn('widget data failed', e);
    return { walletName: 'Wallet', currency: 'AED', balance: 0, spentToday: 0 };
  }
}
