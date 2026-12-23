import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon } from './Icon';
import { colors, radius, shadow } from '../theme';
import { formatMoney, formatPlain } from '../utils/money';
import { CurrencyTotals } from '../db/currency';

/**
 * Cash out · Cash in · Net for a month (all books together), with a bar showing how much of the cash in was spent.
 * Books in several currencies: one block per currency (never added together).
 * Used for "This month" on Home and for each month on the Months page.
 */
export function MonthCard({
  totals,
  currency,
  title,
  empty,
  onPress,
  moneyIcon,
}: {
  totals: CurrencyTotals[];
  /** Home: a common banknote graphic in place of the currency sign (+ the currency code when there are several). */
  moneyIcon?: boolean;
  /** Shown with 0 when there are no totals. */
  currency: string;
  /** Shown above the numbers, e.g. "Nov 2026". */
  title?: string;
  /** Text when the month has no entries. */
  empty?: string;
  onPress?: () => void;
}) {
  const list = totals.length ? totals : [{ currency, totalIn: 0, totalOut: 0 }];
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}>
      {title ? (
        <View style={s.head}>
          <Text style={s.title}>{title}</Text>
          {onPress ? <Icon name="chevron-right" size={18} color={colors.faint} /> : null}
        </View>
      ) : null}
      {list.map((t, i) => (
        <View key={t.currency} style={i > 0 && s.next}>
          {moneyIcon && list.length > 1 ? <Text style={s.code}>{t.currency}</Text> : null}
          <Totals {...t} empty={empty} moneyIcon={moneyIcon} />
        </View>
      ))}
    </Pressable>
  );
}

function Totals({ totalIn, totalOut, currency, empty, moneyIcon }: { totalIn: number; totalOut: number; currency: string; empty?: string; moneyIcon?: boolean }) {
  const net = totalIn - totalOut;
  const money = (v: number) => (moneyIcon ? formatPlain(v) : formatMoney(v, currency));
  const pct = totalIn > 0 ? Math.min(100, Math.round((totalOut / totalIn) * 100)) : 0;
  return (
    <>
      <View style={{ flexDirection: 'row' }}>
        <Stat icon="arrow-up-right" iconColor={colors.primary} label="Cash out" value={money(totalOut)} moneyIcon={moneyIcon} />
        <View style={s.divider} />
        <Stat icon="arrow-down-left" iconColor={colors.cashIn} label="Cash in" value={money(totalIn)} moneyIcon={moneyIcon} />
        <View style={s.divider} />
        <Stat
          icon="wallet"
          iconColor={colors.blue}
          label="Net"
          value={money(net)}
          valueColor={net < 0 ? colors.cashOut : colors.cashIn}
          moneyIcon={moneyIcon}
        />
      </View>
      <View style={s.progressRow}>
        <View style={s.track}>
          <View style={[s.fill, { width: `${Math.max(pct, totalOut > 0 ? 3 : 0)}%` }]} />
        </View>
        <Text style={s.progressText}>
          {totalIn > 0 ? `${pct}% of cash in` : totalOut > 0 ? 'No cash in' : empty ?? 'All books'}
        </Text>
      </View>
    </>
  );
}

function Stat({
  icon,
  iconColor,
  label,
  value,
  valueColor = colors.text,
  moneyIcon,
}: {
  icon: string;
  iconColor: string;
  label: string;
  value: string;
  valueColor?: string;
  moneyIcon?: boolean;
}) {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Icon name={icon} size={15} color={iconColor} strokeWidth={2.6} />
        <Text style={s.statLabel}>{label}</Text>
      </View>
      <View style={s.valueRow}>
        {moneyIcon ? <Icon name="banknote" size={16} color={valueColor} strokeWidth={2.4} /> : null}
        <Text style={[s.statValue, { color: valueColor }, moneyIcon && s.valueText]} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, marginBottom: 12, ...shadow },
  next: { marginTop: 14, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  code: {
    alignSelf: 'flex-start',
    marginBottom: 8,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.bankSoft,
    color: colors.bank,
    fontSize: 12,
    fontWeight: '800',
  },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  title: { flex: 1, fontSize: 16, fontWeight: '900', color: colors.text },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: 10 },
  statLabel: { fontSize: 13, color: colors.sub, fontWeight: '600', marginLeft: 4 },
  valueRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  valueText: { marginLeft: 4, flexShrink: 1 },
  statValue: { fontSize: 17, fontWeight: '900' },
  progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  track: { flex: 1, height: 12, borderRadius: 6, backgroundColor: '#F1ECE7', overflow: 'hidden', marginRight: 10 },
  fill: { height: 12, borderRadius: 6, backgroundColor: colors.primary },
  progressText: { fontSize: 12, color: colors.sub, fontWeight: '700' },
});
