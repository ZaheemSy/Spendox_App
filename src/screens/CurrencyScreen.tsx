import React from 'react';
import { getMeta, setMeta } from '../db/repo';
import { dataChanged, useLiveQuery, useStore } from '../store/useStore';
import { CurrencyList } from '../components/CurrencyList';

/**
 * Settings > Currency: the app's currency. Saved in meta `currency` (code) and `currency_country` (ISO country picked
 * from the Countries list, else ''). Books and wallets use it unless they have their own. Amounts are never converted.
 */
export function CurrencyScreen() {
  const currency = useStore(s => s.currency);
  const country = useLiveQuery(() => getMeta('currency_country'), []) ?? '';
  const pick = async (code: string, iso: string) => {
    await setMeta('currency', code);
    await setMeta('currency_country', iso);
    await dataChanged();
  };
  return (
    <CurrencyList
      currency={currency}
      country={country}
      note="Only the sign changes, nothing is converted. A book or wallet with its own currency keeps it."
      onPick={pick}
    />
  );
}
