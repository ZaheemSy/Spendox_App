import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Text } from './AppText';
import { Icon } from './Icon';
import { colors, radius, shadow } from '../theme';
import { formatPlain } from '../utils/money';
import type { InOutRow } from './HomeBanner2';

/**
 * Home top card, design "uidb4": white card, two rings side by side (All books, Wallets).
 * The ring fills with how much of the added money was spent; the middle shows what is left; Added / Spent below.
 * One ring per currency (never added together); a common banknote graphic in place of the currency sign.
 * `HOME_BANNER` in HomeScreen.tsx picks the design.
 */
export function HomeBanner4({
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
      <View style={s.stripe} />
      <View style={s.head}>
        <Text style={s.title}>My money</Text>
        <Pressable onPress={onLogs} style={({ pressed }) => [s.btn, pressed && { opacity: 0.8 }]}>
          <Icon name="history" size={15} color={colors.primary} strokeWidth={2.6} />
          <Text style={s.btnText}>Logs</Text>
        </Pressable>
        <Pressable
          onPress={onCharts}
          accessibilityLabel="Charts"
          hitSlop={6}
          style={({ pressed }) => [s.btn, s.round, pressed && { opacity: 0.8 }]}
        >
          <Icon name="chart-pie" size={17} color={colors.primary} strokeWidth={2.6} />
        </Pressable>
      </View>
      <View style={s.cols}>
        <Side title="All books" icon="book-open" color={colors.purple} rows={books} onPress={onBooks} />
        <View style={s.divider} />
        <Side title="Wallets" icon="wallet" color={colors.warn} rows={wallets} onPress={onWallets} />
      </View>
    </View>
  );
}

function Side({
  title,
  icon,
  color,
  rows,
  onPress,
}: {
  title: string;
  icon: string;
  color: string;
  rows: InOutRow[];
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flex: 1, alignItems: 'center' }, pressed && { opacity: 0.75 }]}>
      <View style={s.sideHead}>
        <Icon name={icon} size={15} color={color} strokeWidth={2.6} />
        <Text style={s.sideTitle}>{title}</Text>
      </View>
      {rows.map((r, i) => (
        <View key={r.currency} style={[{ alignItems: 'center', alignSelf: 'stretch' }, i > 0 && { marginTop: 14 }]}>
          <Ring added={r.added} spent={r.spent} color={color} />
          <View style={s.pair}>
            <Small dot={colors.cashIn} label="Added" v={r.added} />
            <Small dot={colors.cashOut} label="Spent" v={r.spent} />
          </View>
        </View>
      ))}
    </Pressable>
  );
}

const SIZE = 112;
const STROKE = 11;

function Ring({ added, spent, color }: { added: number; spent: number; color: string }) {
  const r = (SIZE - STROKE) / 2;
  const c = 2 * Math.PI * r;
  const frac = added > 0 ? Math.min(1, spent / added) : spent > 0 ? 1 : 0;
  const left = added - spent;
  return (
    <View style={{ width: SIZE, height: SIZE, marginTop: 8 }}>
      <Svg width={SIZE} height={SIZE}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={r} stroke={color + '22'} strokeWidth={STROKE} fill="none" />
        {frac > 0 ? (
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={r}
            stroke={colors.cashOut}
            strokeWidth={STROKE}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c * frac} ${c}`}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        ) : null}
      </Svg>
      <View style={s.ringMid}>
        <Icon name="banknote" size={16} color={colors.sub} strokeWidth={2.4} />
        <Text style={[s.left, left < 0 && { color: colors.cashOut }]} numberOfLines={1} adjustsFontSizeToFit>
          {formatPlain(left)}
        </Text>
        <Text style={s.leftLabel}>left</Text>
      </View>
    </View>
  );
}

function Small({ dot, label, v }: { dot: string; label: string; v: number }) {
  return (
    <View style={s.small}>
      <View style={s.smallHead}>
        <View style={[s.dot, { backgroundColor: dot }]} />
        <Text style={s.smallLabel}>{label}</Text>
      </View>
      <Text style={s.smallValue} numberOfLines={1} adjustsFontSizeToFit>
        {formatPlain(v)}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, paddingTop: 20, marginBottom: 14, overflow: 'hidden', ...shadow },
  stripe: { position: 'absolute', top: 0, left: 0, right: 0, height: 6, backgroundColor: colors.primary },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  title: { flex: 1, fontSize: 18, fontWeight: '900', color: colors.text },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 34,
    marginLeft: 8,
  },
  round: { width: 34, paddingHorizontal: 0, justifyContent: 'center' },
  btnText: { fontSize: 14, fontWeight: '800', color: colors.primary, marginLeft: 6 },
  cols: { flexDirection: 'row' },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: 8 },
  sideHead: { flexDirection: 'row', alignItems: 'center' },
  sideTitle: { fontSize: 14, fontWeight: '900', color: colors.text, marginLeft: 5 },
  ringMid: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  left: { fontSize: 16, fontWeight: '900', color: colors.text, marginTop: 2 },
  leftLabel: { fontSize: 11, fontWeight: '700', color: colors.sub },
  pair: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 10 },
  small: { flex: 1, alignItems: 'center' },
  smallHead: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  smallLabel: { fontSize: 11, fontWeight: '700', color: colors.sub, marginLeft: 4 },
  smallValue: { fontSize: 13, fontWeight: '900', color: colors.text, marginTop: 1, paddingHorizontal: 2 },
});
