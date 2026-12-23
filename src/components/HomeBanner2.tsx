import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon } from './Icon';
import { colors, radius, shadow } from '../theme';
import { formatPlain } from '../utils/money';

export type InOutRow = { currency: string; added: number; spent: number };

/**
 * Home top card, design "uidb2": header (Overview · Logs · Charts) and two white boxes side by side,
 * All books and Independent wallets, each with Added / Spent and a bar of how much of the added was spent.
 * One block per currency (never added together); a common banknote graphic in place of the currency sign.
 * Design "uidb1" is the banner in HomeScreen.tsx; `HOME_BANNER` there picks which one shows.
 */
export function HomeBanner2({
  books,
  wallets,
  onBooks,
  onWallets,
  onLogs,
  onCharts,
}: {
  books: InOutRow[];
  wallets: InOutRow[];
  onBooks: () => void;
  onWallets: () => void;
  onLogs: () => void;
  onCharts: () => void;
}) {
  return (
    <View style={s.card}>
      <View style={s.head}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Overview</Text>
          <Text style={s.sub}>All time</Text>
        </View>
        <Pressable onPress={onLogs} style={({ pressed }) => [s.pill, pressed && { opacity: 0.85 }]}>
          <Icon name="history" size={16} color={colors.text} strokeWidth={2.6} />
          <Text style={s.pillText}>Logs</Text>
        </Pressable>
        <Pressable
          onPress={onCharts}
          accessibilityLabel="Charts"
          hitSlop={6}
          style={({ pressed }) => [s.pill, s.round, pressed && { opacity: 0.85 }]}
        >
          <Icon name="chart-pie" size={18} color={colors.text} strokeWidth={2.6} />
        </Pressable>
      </View>
      <View style={s.boxes}>
        <Box icon="book-open" iconBg={colors.purple} title="All books" rows={books} onPress={onBooks} />
        <Box icon="wallet" iconBg={colors.warn} title="Wallets" rows={wallets} onPress={onWallets} />
      </View>
    </View>
  );
}

function Box({
  icon,
  iconBg,
  title,
  rows,
  onPress,
}: {
  icon: string;
  iconBg: string;
  title: string;
  rows: InOutRow[];
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.box, pressed && { opacity: 0.85 }]}>
      <View style={s.boxHead}>
        <View style={[s.boxIcon, { backgroundColor: iconBg }]}>
          <Icon name={icon} size={14} color="#FFFFFF" strokeWidth={2.6} />
        </View>
        <Text style={s.boxTitle} numberOfLines={1}>
          {title}
        </Text>
        <Icon name="chevron-right" size={16} color={colors.faint} />
      </View>
      {rows.map((r, i) => {
        const pct = r.added > 0 ? Math.min(100, Math.round((r.spent / r.added) * 100)) : 0;
        return (
          <View key={r.currency} style={i > 0 && s.next}>
            <Line icon="arrow-down-left" color={colors.cashIn} label="Added" amount={r.added} />
            <Line icon="arrow-up-right" color={colors.cashOut} label="Spent" amount={r.spent} />
            <View style={s.track}>
              <View style={[s.fill, { width: `${Math.max(pct, r.spent > 0 ? 4 : 0)}%` }]} />
            </View>
            <Text style={s.pct}>{r.added > 0 ? `${pct}% spent` : r.spent > 0 ? 'Nothing added' : 'No entries yet'}</Text>
          </View>
        );
      })}
    </Pressable>
  );
}

function Line({ icon, color, label, amount }: { icon: string; color: string; label: string; amount: number }) {
  return (
    <View style={s.line}>
      <View style={s.lineHead}>
        <Icon name={icon} size={13} color={color} strokeWidth={2.8} />
        <Text style={[s.lineLabel, { color }]}>{label}</Text>
      </View>
      <View style={s.money}>
        <Icon name="banknote" size={15} color={colors.text} strokeWidth={2.4} />
        <Text style={s.amount} numberOfLines={1} adjustsFontSizeToFit>
          {formatPlain(amount)}
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#FEF3CB', borderRadius: radius.lg, padding: 14, marginBottom: 14, ...shadow },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '900', color: colors.text },
  sub: { fontSize: 12, fontWeight: '700', color: '#4B5563', marginTop: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FACC15',
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 36,
    marginLeft: 8,
  },
  round: { width: 36, paddingHorizontal: 0, justifyContent: 'center' },
  pillText: { fontSize: 14, fontWeight: '800', color: colors.text, marginLeft: 6 },
  boxes: { flexDirection: 'row', gap: 10 },
  box: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: radius.md, padding: 12 },
  boxHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  boxIcon: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  boxTitle: { flex: 1, fontSize: 14, fontWeight: '900', color: colors.text, marginLeft: 6 },
  next: { marginTop: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  line: { marginTop: 4 },
  lineHead: { flexDirection: 'row', alignItems: 'center' },
  lineLabel: { fontSize: 12, fontWeight: '800', marginLeft: 3 },
  money: { flexDirection: 'row', alignItems: 'center', marginTop: 1 },
  amount: { flexShrink: 1, marginLeft: 5, fontSize: 17, fontWeight: '900', color: colors.text },
  track: { height: 6, borderRadius: 3, backgroundColor: '#F1ECE7', overflow: 'hidden', marginTop: 10 },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  pct: { fontSize: 11, fontWeight: '700', color: colors.sub, marginTop: 4 },
});
