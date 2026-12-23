import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon } from './Icon';
import { colors, radius } from '../theme';
import { formatPlain } from '../utils/money';

export interface CurrencyRow {
  currency: string;
  balance: number;
  added: number;
  spent: number;
  /** Wallets: cash taken out that was not spent. */
  removed?: number;
}

/**
 * Inside the dark cards of the Bank page: one block per currency (never added together) with its balance, Added and
 * Spent, and an arrow that opens the charts of that currency. The currency code shows only when there are several.
 */
export function CurrencyRows({ rows, onOpen }: { rows: CurrencyRow[]; onOpen: (currency: string) => void }) {
  return (
    <>
      {rows.map((r, i) => (
        <Pressable
          key={r.currency}
          onPress={() => onOpen(r.currency)}
          accessibilityRole="button"
          accessibilityLabel={`See ${r.currency} spending`}
          style={({ pressed }) => [i > 0 ? s.next : s.first, pressed && { opacity: 0.75 }]}>
          <View style={s.top}>
            <Text style={[s.balance, r.balance < 0 && { color: '#FFD6D1' }]} numberOfLines={1} adjustsFontSizeToFit>
              {formatPlain(r.balance)}
            </Text>
            {rows.length > 1 ? <Text style={s.code}>{r.currency}</Text> : null}
            <View style={{ flex: 1 }} />
            <View style={s.arrow}>
              <Icon name="chevron-right" size={20} color="#FFFFFF" />
            </View>
          </View>
          <View style={s.stats}>
            <Stat label="Added" color={colors.cashIn} value={formatPlain(r.added)} />
            <View style={{ width: 8 }} />
            <Stat label="Spent" color={colors.cashOut} value={formatPlain(r.spent)} />
          </View>
          {r.removed ? <Text style={s.note}>Removed {formatPlain(r.removed)}</Text> : null}
        </Pressable>
      ))}
    </>
  );
}

function Stat({ label, color, value }: { label: string; color: string; value: string }) {
  return (
    <View style={s.stat}>
      <Text style={[s.statLabel, { color }]}>{label}</Text>
      <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  first: { marginTop: 4 },
  next: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.16)' },
  top: { flexDirection: 'row', alignItems: 'center' },
  balance: { flexShrink: 1, color: '#FFFFFF', fontSize: 28, fontWeight: '800', letterSpacing: 0.3 },
  code: {
    marginLeft: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.16)',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  arrow: {
    width: 34,
    height: 34,
    marginLeft: 8,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  stats: { flexDirection: 'row', marginTop: 10 },
  stat: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 10 },
  statLabel: { fontSize: 12, fontWeight: '700' },
  statValue: { fontSize: 15, fontWeight: '800', color: colors.text, marginTop: 2 },
  note: { color: '#D6E0EC', fontSize: 12, marginTop: 8 },
});
