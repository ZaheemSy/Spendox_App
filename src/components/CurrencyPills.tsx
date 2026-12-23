import React, { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';
import { Icon } from './Icon';
import { Chip, SearchBar } from './ui';
import { currencyMatches } from './CurrencyList';
import { useKeyboardLift } from './useKeyboardLift';
import { CurrencyAmount } from '../db/currency';
import { currencyName } from '../utils/currencies';
import { currencySign, formatMoney } from '../utils/money';
import { colors, radius } from '../theme';

/** More currencies than this: an "All" pill comes first and opens the searchable list. */
const MAX_PILLS = 4;

/**
 * Charts: one pill per currency in a row that scrolls sideways (to the chosen one by itself). `items` = only the
 * currencies of the chosen period, with their total there.
 */
export function CurrencyPills({ items, value, onChange }: { items: CurrencyAmount[]; value: string; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const row = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const spots = useRef<Record<string, number>>({});
  const show = (code: string) => {
    const x = spots.current[code];
    if (x !== undefined) row.current?.scrollTo({ x: Math.max(0, x - 60), animated: true });
  };
  const pick = (code: string) => {
    setOpen(false);
    onChange(code);
    show(code);
  };
  return (
    <>
      <ScrollView
        ref={row}
        horizontal
        showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => show(value)}
        style={s.row}>
        {items.length > MAX_PILLS ? <Chip label="All" icon="search" color={colors.bank} onPress={() => setOpen(true)} /> : null}
        {items.map(({ currency: c }) => (
          <View key={c} onLayout={e => (spots.current[c] = e.nativeEvent.layout.x)}>
            <Chip label={`${currencySign(c)}  ${c}`} color={colors.bank} selected={value === c} onPress={() => onChange(c)} />
          </View>
        ))}
      </ScrollView>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Sheet items={items} value={value} onPick={pick} onClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}

/** Its own component, so the search is empty each time it opens. */
function Sheet({ items, value, onPick, onClose }: { items: CurrencyAmount[]; value: string; onPick: (code: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const lift = useKeyboardLift();
  const insets = useSafeAreaInsets();
  const list = items.filter(i => currencyMatches(i.currency, q));
  return (
    <Pressable style={[s.overlay, { paddingBottom: lift.padding }]} onPress={onClose} onLayout={lift.onLayout}>
      <Pressable style={[s.sheet, { paddingBottom: 16 + insets.bottom }]} onPress={() => {}}>
        <View style={s.head}>
          <Text style={s.title}>Currencies ({items.length})</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
            <Icon name="x" size={22} color={colors.text} />
          </Pressable>
        </View>
        <SearchBar value={q} onChange={setQ} placeholder="Search currency" />
        <ScrollView keyboardShouldPersistTaps="handled" style={s.list}>
          {list.map(({ currency: c, amount }) => (
            <Pressable key={c} onPress={() => onPick(c)} style={[s.item, c === value && s.itemOn]}>
              <View style={s.sign}>
                <Text style={s.signText} numberOfLines={1} adjustsFontSizeToFit>
                  {currencySign(c)}
                </Text>
              </View>
              <View style={s.fill}>
                <Text style={s.name} numberOfLines={1}>
                  {currencyName(c)}
                </Text>
                <Text style={s.sub}>{c}</Text>
              </View>
              <Text style={s.amount}>{formatMoney(amount, c)}</Text>
              <View style={s.tick}>{c === value ? <Icon name="check" size={18} color={colors.bank} strokeWidth={2.6} /> : null}</View>
            </Pressable>
          ))}
          {list.length === 0 ? <Text style={s.empty}>Nothing matches "{q.trim()}".</Text> : null}
        </ScrollView>
      </Pressable>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexGrow: 0, marginBottom: 8 },
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end', paddingTop: 40 },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 16, maxHeight: '100%' },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  title: { flex: 1, fontSize: 19, fontWeight: '900', color: colors.text },
  list: { maxHeight: 420, flexShrink: 1 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, paddingHorizontal: 8, borderRadius: radius.md },
  itemOn: { backgroundColor: colors.bankSoft },
  sign: {
    width: 38,
    height: 38,
    borderRadius: 19,
    paddingHorizontal: 4,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bankSoft,
  },
  signText: { fontSize: 16, fontWeight: '800', color: colors.bank },
  fill: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12.5, color: colors.sub, marginTop: 1 },
  amount: { fontSize: 14.5, fontWeight: '800', color: colors.text, marginLeft: 8 },
  tick: { width: 24, alignItems: 'flex-end' },
  empty: { textAlign: 'center', color: colors.sub, paddingVertical: 24 },
});
