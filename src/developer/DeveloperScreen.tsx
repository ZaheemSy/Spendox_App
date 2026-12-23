import React, { useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { DateField } from '../components/DateField';
import { Button, Card, Chip, Field, Screen, SectionTitle } from '../components/ui';
import { formatUntil } from '../activation';
import { findDeviceId, formatDeviceId, isFullDeviceId } from '../licence/deviceCode';
import { getDeviceId } from '../licence/deviceId';
import { SpendoxNative } from '../native/SpendoxNative';
import { colors } from '../theme';
import { startOfDay } from '../utils/date';
import { makeDeviceCode } from './makeCode';

/** DEV APK ONLY: the user's Device ID + no end / an end date → a code for that phone. Also used to extend. */
export function DeveloperScreen() {
  const [typed, setTyped] = useState('');
  const [unlimited, setUnlimited] = useState(false);
  const [lastDay, setLastDay] = useState<Date | null>(null);
  const [made, setMade] = useState<{ code: string; id: string; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [myId, setMyId] = useState('');

  useEffect(() => {
    getDeviceId().then(id => setMyId(formatDeviceId(id)));
  }, []);

  const id = findDeviceId(typed);
  const full = isFullDeviceId(id);
  // Any change makes the shown code out of date.
  const change = (fn: () => void) => {
    fn();
    setMade(null);
    setError(null);
    setCopied(false);
  };

  const generate = () => {
    try {
      if (!unlimited && !lastDay) throw new Error('Choose the last day, or No end date.');
      if (!unlimited && lastDay && lastDay < startOfDay()) throw new Error('The last day is in the past.');
      const end = unlimited || !lastDay ? null : new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate(), 23, 59, 59);
      setMade({ code: makeDeviceCode(id, end), id, label: end ? `Works till ${formatUntil(end)}` : 'No end date' });
      setError(null);
      setCopied(false);
    } catch (e: any) {
      setMade(null);
      setError(String(e?.message ?? e));
    }
  };

  const copy = async () => {
    if (!made) return;
    await SpendoxNative.copyText(made.code);
    setCopied(true);
  };

  return (
    <Screen>
      <View testID="spendox-code-generator" />
      <SectionTitle>1. User's Device ID</SectionTitle>
      <Card>
        <Field
          value={typed}
          onChangeText={t => change(() => setTyped(t))}
          placeholder="XXXX-XXXX-XXXX-XXXX"
          autoCapitalize="characters"
          autoCorrect={false}
        />
        {typed ? (
          <Text style={[s.check, { color: full ? colors.cashIn : colors.danger }]}>
            {full ? `✓ ${id}` : `${id || 'No ID found'} · needs 16 characters (0-9, A-F)`}
          </Text>
        ) : null}
        <Button
          title="Paste"
          icon="clipboard-paste"
          kind="secondary"
          onPress={async () => {
            const t = await SpendoxNative.pasteText().catch(() => '');
            change(() => setTyped(findDeviceId(t)));
          }}
        />
      </Card>

      <SectionTitle>2. How long</SectionTitle>
      <Card>
        <View style={s.chips}>
          <Chip label="Until a day" icon="calendar" selected={!unlimited} onPress={() => change(() => setUnlimited(false))} />
          <Chip label="No end date" icon="lock-open" selected={unlimited} onPress={() => change(() => setUnlimited(true))} />
        </View>
        {unlimited ? null : (
          <DateField label="Last day (till 11:59 pm)" value={lastDay} onChange={d => change(() => setLastDay(d))} optional placeholder="Choose" />
        )}
      </Card>

      {error ? <Text style={s.error}>{error}</Text> : null}
      <Button title="Generate code" icon="key" onPress={generate} disabled={!full} style={{ marginTop: 16 }} />

      {made ? (
        <Card style={{ marginTop: 16 }}>
          <Text style={s.madeFor}>For {made.id}</Text>
          <Text style={s.code} selectable>
            {made.code}
          </Text>
          <Text style={s.label}>{made.label}</Text>
          <View style={s.row}>
            <Button title={copied ? 'Copied' : 'Copy'} icon={copied ? 'check' : 'copy'} kind="secondary" onPress={copy} style={s.half} />
            <Button
              title="Send"
              icon="share"
              onPress={() =>
                Share.share({ message: `Your Spendox code:\n${made.code}\n\n${made.label}. Copy this message, then tap Paste in Spendox.` }).catch(() => {})
              }
              style={s.half}
            />
          </View>
        </Card>
      ) : null}

      <Text style={s.mine} selectable>
        This phone's Device ID: {myId || 'not available'}
      </Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  check: { fontWeight: '700', marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  error: { color: colors.danger, fontWeight: '700', marginTop: 14 },
  madeFor: { color: colors.sub, fontSize: 13, textAlign: 'center' },
  code: { fontSize: 19, fontWeight: '800', color: colors.text, textAlign: 'center', marginVertical: 12 },
  label: { color: colors.cashIn, fontWeight: '700', textAlign: 'center', marginBottom: 14 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  mine: { color: colors.faint, textAlign: 'center', marginTop: 20 },
});
