import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon } from './Icon';
import { CurrencyMark } from './CurrencyMark';
import { colors, radius, shadow } from '../theme';
import { formatPlain } from '../utils/money';
import type { CurrencyMoney } from '../db/currency';

export interface CurrencyCard extends CurrencyMoney {
  /** 'books' = purple, 'wallets' = yellow. */
  scope: 'books' | 'wallets';
}

const LOOK = {
  books: { icon: 'book-open', title: 'All books', balance: 'Balance', accent: colors.purple },
  wallets: { icon: 'wallet', title: 'Independent wallets', balance: 'Left', accent: colors.warn },
};
const GAP = 10;
/** Side padding of `Screen`: the row runs to the screen edges, so the next card peeks in. */
const EDGE = 16;

/**
 * One card per currency (never added together) with its balance, Added and Spent, swiped sideways. A single card takes
 * the full width. Used on Home (books, then wallets), Books and Wallet. Tap = the charts of that currency.
 */
export function CurrencyCards({ cards, onOpen }: { cards: CurrencyCard[]; onOpen: (c: CurrencyCard) => void }) {
  const [w, setW] = useState(0);
  const one = cards.length === 1;
  const cardW = one ? w : Math.round(w * 0.86);
  return (
    <View style={s.wrap} onLayout={e => setW(e.nativeEvent.layout.width)}>
      {w > 0 ? (
        <ScrollView
          horizontal
          scrollEnabled={!one}
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardW + GAP}
          decelerationRate="fast"
          style={s.scroll}
          contentContainerStyle={s.content}>
          {cards.map(c => {
            const look = LOOK[c.scope];
            return (
              <Pressable
                key={`${c.scope}:${c.currency}`}
                onPress={() => onOpen(c)}
                accessibilityRole="button"
                accessibilityLabel={`${look.title}, ${c.currency}: see spending`}
                style={({ pressed }) => [s.card, { width: cardW, borderColor: look.accent + '55' }, pressed && s.pressed]}>
                <CurrencyMark currency={c.currency} color={look.accent} />
                <View style={s.row}>
                  <View style={[s.badge, { backgroundColor: look.accent }]}>
                    <Icon name={look.icon} size={13} color="#FFFFFF" strokeWidth={2.6} />
                  </View>
                  <Text style={s.title} numberOfLines={1}>
                    {look.title}
                  </Text>
                  <Text style={s.code}>{c.currency}</Text>
                  <View style={s.fill} />
                  <Icon name="chevron-right" size={18} color={colors.faint} />
                </View>
                <View style={[s.row, s.figures]}>
                  <Figure label={look.balance} value={c.balance} color={c.balance < 0 ? colors.cashOut : colors.text} />
                  <Figure label="Added" value={c.added} color={colors.cashIn} />
                  <Figure label="Spent" value={c.spent} color={colors.cashOut} />
                </View>
                {c.removed > 0 ? <Text style={s.note}>Removed {formatPlain(c.removed)}</Text> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

function Figure({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={s.figure}>
      <Text style={s.label}>{label}</Text>
      <Text style={[s.value, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {formatPlain(value)}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { minHeight: 104, marginBottom: 8 },
  scroll: { marginHorizontal: -EDGE, flexGrow: 0 },
  content: { paddingHorizontal: EDGE, paddingBottom: 6, gap: GAP, alignItems: 'stretch' },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, padding: 14, ...shadow },
  pressed: { opacity: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1 },
  title: { flexShrink: 1, marginLeft: 8, fontSize: 14, fontWeight: '800', color: colors.text },
  code: {
    marginHorizontal: 6,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.bankSoft,
    color: colors.bank,
    fontSize: 12,
    fontWeight: '800',
  },
  figures: { marginTop: 12 },
  figure: { flex: 1, paddingRight: 6 },
  label: { fontSize: 11, fontWeight: '600', color: colors.sub },
  value: { fontSize: 16, fontWeight: '900', marginTop: 2 },
  note: { fontSize: 12, color: colors.sub, marginTop: 8 },
});
