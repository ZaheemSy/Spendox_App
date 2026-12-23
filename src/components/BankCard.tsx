import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Bank } from '../db/repo';
import { colors, radius, shadow } from '../theme';
import { Icon } from './Icon';
import { CurrencyRows } from './CurrencyRows';

/** Books Bank card: total of all books, one block per currency. Always shown (no hide / lock, on purpose). */
export function BankCard({
  bank,
  onOpen,
}: {
  bank: Bank;
  /** Arrow of a currency. */
  onOpen: (currency: string) => void;
}) {
  return (
    <View style={s.card}>
      <View style={s.ring} />
      <View style={s.top}>
        <View style={s.badge}>
          <Icon name="landmark" size={18} color={colors.yellow} />
        </View>
        <Text style={s.name} numberOfLines={1}>
          {bank.name}
        </Text>
      </View>
      <Text style={s.label}>Total of all books</Text>
      <CurrencyRows
        rows={bank.totals.map(t => ({ currency: t.currency, balance: t.totalIn - t.totalOut, added: t.totalIn, spent: t.totalOut }))}
        onOpen={onOpen}
      />
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.bank, borderRadius: radius.lg, padding: 20, marginBottom: 12, overflow: 'hidden', ...shadow },
  ring: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 26,
    borderColor: 'rgba(255,255,255,0.07)',
    right: -50,
    top: -60,
  },
  top: { flexDirection: 'row', alignItems: 'center' },
  badge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  name: { flex: 1, color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  label: { color: '#AFC2D6', fontSize: 13, fontWeight: '600', marginTop: 16 },
});
