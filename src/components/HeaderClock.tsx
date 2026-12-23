import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { colors } from '../theme';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const two = (n: number) => String(n).padStart(2, '0');

function timeText(d: Date) {
  return `${two(d.getHours() % 12 || 12)}:${two(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
}

/** Home header, right of the logo: three pills, time (hh:mm AM), day (Saturday) and date (dd/mm/yyyy). Updates on the minute. */
/** The current time, updated on the minute. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const d = new Date();
      setNow(d);
      t = setTimeout(tick, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
    };
    tick();
    return () => clearTimeout(t);
  }, []);
  return now;
}

export function HeaderClock() {
  const now = useNow();
  return (
    <View style={s.row}>
      <View style={[s.pill, { backgroundColor: colors.primarySoft }]}>
        <Text style={[s.text, { color: colors.primary }]}>{timeText(now)}</Text>
      </View>
      <View style={[s.pill, { backgroundColor: '#FFE38A' }]}>
        <Text style={[s.text, { color: '#8C6A00' }]}>{DAYS[now.getDay()]}</Text>
      </View>
      <View style={[s.pill, { backgroundColor: colors.purpleSoft }]}>
        <Text style={[s.text, { color: colors.purple }]}>
          {two(now.getDate())}/{two(now.getMonth() + 1)}/{now.getFullYear()}
        </Text>
      </View>
    </View>
  );
}

/**
 * Home top card (design uidba2): the same time · day · date, inside the cream card instead of the header.
 * Big time, then day and date pills.
 */
export function CardClock() {
  const now = useNow();
  return (
    <View>
      <Text style={s.cardTime}>{timeText(now)}</Text>
      <View style={s.cardPills}>
        <View style={[s.pill, s.cardPill, { backgroundColor: '#FFE38A' }]}>
          <Text style={[s.text, { color: '#8C6A00' }]}>{DAYS[now.getDay()]}</Text>
        </View>
        <View style={[s.pill, s.cardPill, { backgroundColor: colors.purpleSoft, marginRight: 0 }]}>
          <Text style={[s.text, { color: colors.purple }]}>
            {two(now.getDate())}/{two(now.getMonth() + 1)}/{now.getFullYear()}
          </Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  cardTime: { fontSize: 30, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
  cardPills: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  cardPill: { marginLeft: 0, marginRight: 6, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', marginRight: 14 },
  pill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 6, marginLeft: 5 },
  text: { fontSize: 12, fontWeight: '800' },
});
