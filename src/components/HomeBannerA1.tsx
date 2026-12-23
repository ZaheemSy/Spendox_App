import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon } from './Icon';
import { colors } from '../theme';
import { formatPlain } from '../utils/money';

/**
 * Home top card, design "uidba1": the uidb1 banner (cream, boy picture, Logs / Charts top right), with All books and
 * Independent wallets each in their own small white card: coloured outline, icon badge, Added / Spent,
 * and how much of the added was spent as a big faded percent on the right. One row per currency (never added together); a common banknote
 * graphic in place of the currency sign. uidba2: the same two cards side by side above the banner (`stacked`). `HOME_BANNER` in HomeScreen.tsx picks the design.
 */
export function BannerPartA({
  icon,
  title,
  accent,
  rows,
  onPress,
  style,
  stacked,
}: {
  icon: string;
  title: string;
  /** Colour of the outline, badge and faded percent. */
  accent: string;
  rows: { currency: string; added: number; spent: number }[];
  onPress: () => void;
  style?: object;
  /** Narrow card (uidba2, two side by side): Spent under Added instead of next to it. */
  stacked?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [s.card, { borderColor: accent + '55' }, style, pressed && { opacity: 0.8 }]}
    >
      <View style={s.head}>
        <View style={[s.badge, { backgroundColor: accent }]}>
          <Icon name={icon} size={13} color="#FFFFFF" strokeWidth={2.6} />
        </View>
        <Text style={s.title} numberOfLines={stacked ? 2 : 1}>
          {title}
        </Text>
        <Icon name="chevron-right" size={16} color={colors.faint} />
      </View>
      {rows.map((r, i) => {
        const pct = r.added > 0 ? Math.min(100, Math.round((r.spent / r.added) * 100)) : 0;
        return (
          <View key={r.currency} style={i > 0 && s.next}>
            {/* How much of the added was spent: big faded number behind the amounts, on the right */}
            <View style={s.markBox} pointerEvents="none">
              <Text style={[s.mark, { color: accent }]} numberOfLines={1}>
                {pct}%
              </Text>
            </View>
            {stacked ? (
              <>
                <View style={s.row}>
                  <Money label="Added" icon="arrow-down-left" color={colors.cashIn} amount={r.added} />
                </View>
                <View style={s.row}>
                  <Money label="Spent" icon="arrow-up-right" color={colors.cashOut} amount={r.spent} />
                </View>
              </>
            ) : (
              <View style={s.row}>
                <Money label={i === 0 ? 'Added' : undefined} icon="arrow-down-left" color={colors.cashIn} amount={r.added} />
                <View style={s.split} />
                <Money label={i === 0 ? 'Spent' : undefined} icon="arrow-up-right" color={colors.cashOut} amount={r.spent} />
              </View>
            )}
          </View>
        );
      })}
    </Pressable>
  );
}

function Money({ label, icon, color, amount }: { label?: string; icon: string; color: string; amount: number }) {
  return (
    <View style={{ flex: 1 }}>
      {label ? (
        <View style={s.labelRow}>
          <Icon name={icon} size={12} color={color} strokeWidth={3} />
          <Text style={[s.label, { color }]}>{label}</Text>
        </View>
      ) : null}
      <View style={s.money}>
        <Icon name="banknote" size={13} color={colors.sub} strokeWidth={2.4} />
        <Text style={s.amount} numberOfLines={1} adjustsFontSizeToFit>
          {formatPlain(amount)}
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 9,
    paddingLeft: 11,
    paddingRight: 10,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  head: { flexDirection: 'row', alignItems: 'center' },
  badge: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, marginLeft: 7, fontSize: 13, fontWeight: '900', color: colors.text },
  next: { marginTop: 6, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  row: { flexDirection: 'row', marginTop: 6 },
  split: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: 8 },
  labelRow: { flexDirection: 'row', alignItems: 'center' },
  label: { fontSize: 11, fontWeight: '800', marginLeft: 3 },
  money: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  amount: { flexShrink: 1, marginLeft: 4, fontSize: 15, fontWeight: '900', color: colors.text },
  markBox: { position: 'absolute', top: 0, bottom: 0, right: -2, justifyContent: 'center' },
  mark: { fontSize: 44, fontWeight: '900', opacity: 0.13, letterSpacing: -1 },
});
