import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon } from './Icon';
import { radius, shadow } from '../theme';
import { formatPlain } from '../utils/money';
import type { InOutRow } from './HomeBanner2';

/**
 * Home top card, design "uidb3": dark purple card with a small table.
 * Columns Added · Spent · Left, rows All books and Wallets (independent); one row per currency, never added together.
 * A common banknote graphic sits in the header in place of the currency signs.
 * `HOME_BANNER` in HomeScreen.tsx picks the design.
 */
export function HomeBanner3({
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
        <View style={s.headIcon}>
          <Icon name="banknote" size={18} color="#FACC15" strokeWidth={2.4} />
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={s.title}>Money overview</Text>
          <Text style={s.sub}>All time</Text>
        </View>
        <Pressable onPress={onLogs} style={({ pressed }) => [s.btn, pressed && { opacity: 0.8 }]}>
          <Icon name="history" size={16} color="#FFFFFF" strokeWidth={2.6} />
          <Text style={s.btnText}>Logs</Text>
        </Pressable>
        <Pressable
          onPress={onCharts}
          accessibilityLabel="Charts"
          hitSlop={6}
          style={({ pressed }) => [s.btn, s.round, pressed && { opacity: 0.8 }]}
        >
          <Icon name="chart-pie" size={18} color="#FFFFFF" strokeWidth={2.6} />
        </Pressable>
      </View>

      <View style={s.table}>
        <View style={s.colHead}>
          <Text style={[s.colName, s.headText]} />
          <Text style={[s.col, s.headText, { color: IN }]}>Added</Text>
          <Text style={[s.col, s.headText, { color: OUT }]}>Spent</Text>
          <Text style={[s.col, s.headText]}>Left</Text>
        </View>
        <Section icon="book-open" title="All books" rows={books} onPress={onBooks} />
        <View style={s.divider} />
        <Section icon="wallet" title="Wallets" rows={wallets} onPress={onWallets} />
      </View>
    </View>
  );
}

function Section({ icon, title, rows, onPress }: { icon: string; title: string; rows: InOutRow[]; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.7 }}>
      {rows.map((r, i) => {
        const left = r.added - r.spent;
        return (
          <View key={r.currency} style={s.row}>
            <View style={[s.colName, s.nameRow]}>
              {i === 0 ? (
                <>
                  <Icon name={icon} size={14} color="#C4B5FD" strokeWidth={2.4} />
                  <Text style={s.name} numberOfLines={2}>
                    {title}
                  </Text>
                </>
              ) : null}
            </View>
            <Amount v={r.added} color={IN} />
            <Amount v={r.spent} color={OUT} />
            <Amount v={left} color={left < 0 ? OUT : '#FFFFFF'} bold />
          </View>
        );
      })}
    </Pressable>
  );
}

function Amount({ v, color, bold }: { v: number; color: string; bold?: boolean }) {
  return (
    <Text style={[s.col, s.amount, { color }, bold && { fontWeight: '900' }]} numberOfLines={1} adjustsFontSizeToFit>
      {formatPlain(v)}
    </Text>
  );
}

const IN = '#4ADE80';
const OUT = '#FB7185';

const s = StyleSheet.create({
  card: { backgroundColor: '#3B1E6E', borderRadius: radius.lg, padding: 16, marginBottom: 14, ...shadow },
  head: { flexDirection: 'row', alignItems: 'center' },
  headIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(250,204,21,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 17, fontWeight: '900', color: '#FFFFFF' },
  sub: { fontSize: 12, fontWeight: '700', color: '#C4B5FD', marginTop: 1 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 34,
    marginLeft: 8,
  },
  round: { width: 34, paddingHorizontal: 0, justifyContent: 'center' },
  btnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF', marginLeft: 6 },
  table: { marginTop: 14, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: radius.md, padding: 12 },
  colHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  headText: { fontSize: 12, fontWeight: '800', color: '#C4B5FD' },
  colName: { width: 78 },
  col: { flex: 1, textAlign: 'right' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  name: { flexShrink: 1, fontSize: 13, fontWeight: '800', color: '#FFFFFF', marginLeft: 5 },
  amount: { fontSize: 14, fontWeight: '800', marginLeft: 4 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.18)', marginVertical: 2 },
});
