import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon } from './Icon';
import { colors, radius, shadow } from '../theme';

/** The picture is 3:1 with a plain cream left side; it is pinned to the right and the card's cream fills the rest. */
const ART = require('../assets/perse-hero.png');
const ART_RATIO = 1290 / 430;
const CREAM = '#FCF1CB';
const ART_SHARE = 0.36;

/** Top card of the Perse list: total left in all Perses (one line per currency), on the "boy with a wallet" picture. */
export function PerseHero({ label, amounts, sub }: { label: string; amounts: string[]; sub: string }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  // The drawing is the right 49% of the picture. Keep it within the right ART_SHARE of the card, so the amount has room.
  const artH = Math.min(box.h, (box.w * ART_SHARE) / (ART_RATIO * 0.49));
  return (
    <View style={s.card} onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {artH ? <Image source={ART} style={[s.art, { height: artH, width: artH * ART_RATIO }]} resizeMode="cover" /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Icon name="wallet" size={16} color={colors.warn} />
        <Text style={s.label}>{label}</Text>
      </View>
      {amounts.map((a, i) => (
        <Text key={a} style={[s.amount, i > 0 && s.more]} numberOfLines={1} adjustsFontSizeToFit>
          {a}
        </Text>
      ))}
      <Text style={s.sub}>{sub}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: CREAM,
    borderRadius: radius.lg,
    padding: 20,
    paddingRight: '38%',
    marginBottom: 14,
    overflow: 'hidden',
    minHeight: 150,
    ...shadow,
  },
  art: { position: 'absolute', right: 0, bottom: 0 },
  label: { color: colors.sub, fontSize: 13, fontWeight: '800', marginLeft: 6 },
  amount: { color: colors.text, fontSize: 28, fontWeight: '900', marginTop: 6 },
  more: { fontSize: 20, marginTop: 2 },
  sub: { color: colors.sub, fontSize: 12, marginTop: 6, lineHeight: 17 },
});
