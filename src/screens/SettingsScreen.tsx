import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Text } from '../components/AppText';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { getBank, renameBank } from '../db/repo';
import { dataChanged, useLiveQuery, useStore } from '../store/useStore';
import { formatUntil, licence } from '../activation';
import { checkDevPassword, DeveloperScreen } from '../flavor';
import { getPin, pinLabel, setPin } from '../pin';
import { Button, Card, Field, ListRow, Screen, SectionTitle } from '../components/ui';
import { colors } from '../theme';
import { currencySign } from '../utils/money';
import { currencyName } from '../utils/currencies';
import type { RootStackParamList } from '../navigation/types';

export function SettingsScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const currency = useStore(s => s.currency);
  const pinName = useLiveQuery(async () => {
    const p = await getPin();
    return p ? await pinLabel(p) : null;
  }, []);
  const lic = useLiveQuery(() => licence(), []);
  const [bankName, setBankName] = useState('');
  const [savedBankName, setSavedBankName] = useState('');

  useEffect(() => {
    getBank().then(b => {
      setBankName(b.name);
      setSavedBankName(b.name);
    });
  }, []);

  const saveBank = async () => {
    await renameBank(bankName);
    setSavedBankName(bankName.trim());
    await dataChanged();
  };

  return (
    <Screen>
      <SectionTitle>Data</SectionTitle>
      <View style={{ borderRadius: 14, overflow: 'hidden' }}>
        <ListRow
          icon="hard-drive"
          title="Backup & restore"
          subtitle="Saved in zaimspend-backup folder, share via WhatsApp"
          onPress={() => nav.navigate('Backup')}
        />
      </View>

      <SectionTitle>Bank account name</SectionTitle>
      <Card>
        <Field value={bankName} onChangeText={setBankName} placeholder="Main account" />
        <Button title="Save name" kind="secondary" onPress={saveBank} disabled={!bankName.trim() || bankName.trim() === savedBankName} />
      </Card>

      <SectionTitle>Currency settings</SectionTitle>
      <View style={{ borderRadius: 14, overflow: 'hidden' }}>
        <ListRow
          icon="coins"
          title={`Currency  ·  ${currencySign(currency)}`}
          subtitle={`${currencyName(currency)} (${currency}). Change the sign, by country or currency`}
          onPress={() => nav.navigate('Currency')}
        />
      </View>

      <SectionTitle>Start page</SectionTitle>
      <View style={{ borderRadius: 14, overflow: 'hidden' }}>
        <ListRow
          icon="pin"
          title={pinName ? `Opens on: ${pinName}` : 'Opens on: Home'}
          subtitle={pinName ? 'Tap to unpin and open on Home again' : 'Tap the pin at the top of a page to open the app there'}
          onPress={
            pinName
              ? async () => {
                  await setPin(null);
                  await dataChanged();
                }
              : undefined
          }
        />
      </View>

      <SectionTitle>Licence</SectionTitle>
      <View style={{ borderRadius: 14, overflow: 'hidden' }}>
        <ListRow
          icon="key"
          title={lic?.info?.label ?? 'Licence'}
          subtitle={lic?.info?.until ? `Works till ${formatUntil(lic.info.until)}. Tap to extend` : 'No end date'}
          onPress={lic?.info?.until ? () => nav.navigate('Activation', { extend: true }) : undefined}
        />
      </View>

      <SectionTitle>Widget</SectionTitle>
      <Card>
        <Text style={{ color: colors.sub, lineHeight: 20 }}>
          Long-press your home screen, open Widgets, choose Spendox and drop it on any page. It shows the book or wallet
          you used last for a quick entry.
        </Text>
      </Card>

      <Text style={{ color: colors.faint, textAlign: 'center', marginTop: 16 }}>Spendox v2.0  ·  data stays on this phone</Text>
      {DeveloperScreen ? <DeveloperDoor onOpen={() => nav.navigate('Developer')} /> : null}
    </Screen>
  );
}

/** DEV app only: 10 quick taps on the blank area at the bottom, then the password, open the code generator. */
function DeveloperDoor({ onOpen }: { onOpen: () => void }) {
  const taps = useRef({ n: 0, at: 0 });
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const tap = () => {
    const now = Date.now();
    taps.current = { n: now - taps.current.at > 3000 ? 1 : taps.current.n + 1, at: now };
    if (taps.current.n < 10) return;
    taps.current = { n: 0, at: 0 };
    setPassword('');
    setError(null);
    setOpen(true);
  };
  const check = async () => {
    if (!checkDevPassword || busy) return;
    setBusy(true);
    const wrong = await checkDevPassword(password).catch(e => String(e?.message ?? e));
    setBusy(false);
    setPassword('');
    setError(wrong);
    if (wrong) return;
    setOpen(false);
    onOpen();
  };

  return (
    <>
      <Pressable onPress={tap} style={{ height: 140 }} testID="developer-door" />
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: colors.overlay, padding: 24, paddingTop: 140 }}>
          <Card>
            <Field label="Developer password" value={password} onChangeText={setPassword} secureTextEntry autoFocus onSubmitEditing={check} />
            {error ? <Text style={{ color: colors.danger, fontWeight: '600', marginBottom: 10 }}>{error}</Text> : null}
            <Button title="Open" icon="lock-open" onPress={check} loading={busy} disabled={!password} />
            <Button title="Cancel" kind="ghost" onPress={() => setOpen(false)} />
          </Card>
        </View>
      </Modal>
    </>
  );
}
