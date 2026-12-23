import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { currencySign } from '../utils/money';

/**
 * Big faded currency sign on the right of a book / wallet card, behind its text. Put it first inside the card (or the part
 * of it to cover). Longer signs ("CA$", a bare code) are drawn smaller so they stay on the right side.
 */
export function CurrencyMark({ currency, color }: { currency: string; color: string }) {
  const sign = currencySign(currency);
  const size = sign.length === 1 ? 92 : sign.length === 2 ? 68 : 50;
  return (
    <View
      style={s.box}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Text style={[s.sign, { color, fontSize: size }]} numberOfLines={1} allowFontScaling={false}>
        {sign}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { position: 'absolute', top: 0, bottom: 0, right: 30, justifyContent: 'center' },
  sign: { fontWeight: '900', opacity: 0.12, includeFontPadding: false },
});
