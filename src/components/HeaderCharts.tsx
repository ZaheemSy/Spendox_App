import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Text } from './AppText';
import { Icon } from './Icon';
import { colors } from '../theme';
import type { RootStackParamList } from '../navigation/types';

/** Home header, right of the logo (design uidba2): Report pill (the full books & wallets report) and round yellow Charts button. */
export function HeaderCharts() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <View style={s.row}>
      <Pressable
        onPress={() => nav.navigate('Report')}
        accessibilityRole="button"
        accessibilityLabel="Books and wallets report"
        hitSlop={4}
        style={({ pressed }) => [s.report, pressed && s.pressed]}>
        <Icon name="file-down" size={18} color={colors.primary} strokeWidth={2.4} />
        <Text style={s.reportText}>Report</Text>
      </Pressable>
      <Pressable
        onPress={() => nav.navigate('Charts')}
        accessibilityRole="button"
        accessibilityLabel="Charts"
        hitSlop={4}
        style={({ pressed }) => [s.charts, pressed && s.pressed]}>
        <Icon name="chart-pie" size={20} color={colors.text} strokeWidth={2.6} />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginRight: 14 },
  report: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
  },
  reportText: { marginLeft: 6, fontSize: 14, fontWeight: '800', color: colors.primary },
  charts: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.yellow,
  },
  pressed: { opacity: 0.85 },
});
