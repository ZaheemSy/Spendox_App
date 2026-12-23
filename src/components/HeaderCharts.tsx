import React from 'react';
import { Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Icon } from './Icon';
import { colors } from '../theme';
import type { RootStackParamList } from '../navigation/types';

/** Home header, right of the logo (design uidba2): round yellow Charts button. */
export function HeaderCharts() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <Pressable
      onPress={() => nav.navigate('Charts')}
      accessibilityLabel="Charts"
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: colors.yellow,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 14,
        },
        pressed && { opacity: 0.85 },
      ]}
    >
      <Icon name="chart-pie" size={20} color={colors.text} strokeWidth={2.6} />
    </Pressable>
  );
}
