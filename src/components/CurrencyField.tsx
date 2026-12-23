import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';
import { CurrencyList } from './CurrencyList';
import { Icon } from './Icon';
import { useStore } from '../store/useStore';
import { currencyName } from '../utils/currencies';
import { currencySign } from '../utils/money';
import { colors, radius } from '../theme';

/** Currency of a book / independent wallet: a row that opens the currency list. value null = same as the app. */
export function CurrencyField({
  value,
  onChange,
  title,
}: {
  value: string | null;
  onChange: (code: string | null) => void;
  /** Title of the pop-up, e.g. "Book currency". */
  title: string;
}) {
  const app = useStore(s => s.currency);
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const code = value ?? app;
  const pick = (c: string | null) => {
    onChange(c);
    setOpen(false);
  };
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>Currency</Text>
      <Pressable onPress={() => setOpen(true)} accessibilityLabel="Change currency" style={({ pressed }) => [s.row, pressed && { opacity: 0.8 }]}>
        <View style={s.sign}>
          <Text style={s.signText} numberOfLines={1} adjustsFontSizeToFit>
            {currencySign(code)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.name} numberOfLines={1}>
            {currencyName(code)}
          </Text>
          <Text style={s.sub} numberOfLines={1}>
            {code}
            {value ? '' : '  ·  same as the app'}
          </Text>
        </View>
        <Text style={s.change}>Change</Text>
        <Icon name="chevron-right" size={18} color={colors.primary} />
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
          <View style={s.head}>
            <Text style={s.title}>{title}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={12} accessibilityLabel="Close">
              <Icon name="x" size={24} color={colors.text} />
            </Pressable>
          </View>
          <CurrencyList
            currency={code}
            note="Only the sign changes. The amounts stay the same: nothing is converted."
            onPick={c => pick(c)}
            followApp={{ currency: app, on: value === null, onPick: () => pick(null) }}
            bottom={insets.bottom}
          />
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13, color: colors.sub, marginBottom: 6, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#FFFDFB',
  },
  sign: {
    width: 38,
    height: 38,
    borderRadius: 19,
    paddingHorizontal: 4,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  signText: { fontSize: 16, fontWeight: '800', color: colors.primary },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12.5, color: colors.sub, marginTop: 1 },
  change: { fontSize: 14, fontWeight: '700', color: colors.primary, marginLeft: 8 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  title: { flex: 1, fontSize: 19, fontWeight: '900', color: colors.text },
});
