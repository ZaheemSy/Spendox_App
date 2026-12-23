import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Linking, Modal, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../components/AppText';
import { activate, CODE_LENGTH, CodeCheck, CodeInfo, cleanCode, formatUntil, licence } from '../activation';
import { cleanDeviceCode, DEVICE_CODE_LENGTH, findDeviceCode, formatDeviceId } from '../licence/deviceCode';
import { getDeviceId } from '../licence/deviceId';
import { SpendoxNative } from '../native/SpendoxNative';
import { Button } from '../components/ui';
import { Icon } from '../components/Icon';
import { colors, radius, shadow } from '../theme';
import type { RootScreenProps } from '../navigation/types';

/**
 * First page on a new phone, again when the licence has ended, and from Settings to extend it (`extend`).
 * Takes a device code (20 characters, for this phone only) or a shared code (5 characters).
 */
export function ActivationScreen({ navigation, route }: RootScreenProps<'Activation'>) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CodeCheck | null>(null);
  const [tried, setTried] = useState('');
  const ended = route.params?.ended;
  const extend = route.params?.extend;
  const [deviceCode, setDeviceCode] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [copied, setCopied] = useState(false);
  const [current, setCurrent] = useState<CodeInfo | undefined>();

  useEffect(() => {
    getDeviceId().then(id => setDeviceId(formatDeviceId(id)));
    licence().then(l => setCurrent(l.info));
  }, []);

  const submit = async (value: string) => {
    if (busy) return;
    setBusy(true);
    try {
      setTried(value);
      setResult(await activate(value));
    } finally {
      setBusy(false);
    }
  };

  const onContinue = () => {
    setResult(null);
    navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
  };

  const paste = async () => setDeviceCode(findDeviceCode(await SpendoxNative.pasteText().catch(() => '')));
  const copyId = async () => {
    await SpendoxNative.copyText(deviceId);
    setCopied(true);
  };
  const deviceLength = cleanDeviceCode(deviceCode).length;
  const action = ended || extend ? 'Extend' : 'Activate';

  const deviceCard = (
    <View style={s.card}>
      <Text style={s.cardTitle}>Code for this phone</Text>
      <Text style={s.cardText}>Send your Device ID to the developer. You get a 20-character code back: paste it here.</Text>
      <View style={s.idBox}>
        <Text style={s.idLabel}>Your Device ID</Text>
        <Text style={s.id} selectable>
          {deviceId || 'Not available'}
        </Text>
        <View style={s.row}>
          <Button medium title={copied ? 'Copied' : 'Copy'} icon={copied ? 'check' : 'copy'} kind="secondary" disabled={!deviceId} onPress={copyId} style={s.half} />
          <Button medium
            title="Send"
            icon="share"
            kind="secondary"
            disabled={!deviceId}
            onPress={() => Share.share({ message: `My Spendox Device ID: ${deviceId}` }).catch(() => {})}
            style={s.half}
          />
        </View>
      </View>
      <TextInput
        value={deviceCode}
        onChangeText={setDeviceCode}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        keyboardType="visible-password"
        placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
        placeholderTextColor={colors.faint}
        accessibilityLabel="Code for this phone"
        style={s.deviceInput}
      />
      <Text style={s.count}>
        {deviceLength} / {DEVICE_CODE_LENGTH}
      </Text>
      <View style={s.row}>
        <Button medium title="Paste" icon="clipboard-paste" kind="secondary" onPress={paste} style={s.half} />
        <Button medium
          title={action}
          icon="lock-open"
          onPress={() => submit(deviceCode)}
          loading={busy}
          disabled={deviceLength !== DEVICE_CODE_LENGTH}
          style={s.half}
        />
      </View>
    </View>
  );

  const shortCard = (
    <View style={s.card}>
      {ended || extend ? <Text style={[s.cardTitle, { marginBottom: 12 }]}>Or a 5-character code</Text> : null}
      <TextInput
        value={code}
        onChangeText={t => setCode(cleanCode(t))}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        keyboardType="visible-password"
        maxLength={CODE_LENGTH}
        placeholder="XXXXX"
        placeholderTextColor={colors.faint}
        onSubmitEditing={() => code.length === CODE_LENGTH && submit(code)}
        returnKeyType="done"
        accessibilityLabel="5-character code"
        style={s.input}
      />
      <View style={s.dots}>
        {Array.from({ length: CODE_LENGTH }).map((_, i) => (
          <View key={i} style={[s.dot, i < code.length && s.dotOn]} />
        ))}
      </View>
      <Button medium title={action} icon="lock-open" onPress={() => submit(code)} loading={busy} disabled={code.length < CODE_LENGTH} />
    </View>
  );

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Image source={require('../assets/spendox-logo.png')} style={s.logo} resizeMode="contain" />
      <View style={s.badge}>
        <Icon name={extend ? 'key' : 'lock'} size={24} color="#FFFFFF" />
      </View>
      <Text style={s.title}>{ended ? 'Your licence has ended' : extend ? 'Extend licence' : 'Activate the app'}</Text>
      <Text style={s.text}>
        {ended
          ? `${current?.until ? `It ended on ${formatUntil(current.until)}. ` : ''}Extend it to keep using the app. Your data is safe on this phone.`
          : extend
          ? current?.until
            ? `The app works till ${formatUntil(current.until)}. Enter a new code to use it longer.`
            : 'Enter a new code.'
          : 'Enter your 5-character activation code (letters and numbers).'}
      </Text>
      {ended ? (
        <Button medium
          title="Back up my data"
          icon="hard-drive"
          kind="secondary"
          onPress={() => navigation.navigate('Backup')}
          style={{ alignSelf: 'stretch', marginTop: 16 }}
        />
      ) : null}

      {ended || extend ? deviceCard : shortCard}
      {ended || extend ? shortCard : deviceCard}

      <Text style={s.contact} onPress={() => Linking.openURL('https://www.zaheem.is-a.dev').catch(() => {})}>
        Contact the developer: www.zaheem.is-a.dev
      </Text>
      {extend ? <Button medium title="Cancel" kind="ghost" onPress={() => navigation.goBack()} style={{ alignSelf: 'stretch' }} /> : null}

      <ResultModal
        result={result}
        code={tried}
        onClose={() => {
          setResult(null);
          setCode('');
        }}
        onContinue={onContinue}
      />
    </ScrollView>
  );
}

const FAILED = { wrong: 'Wrong code', ended: 'This code has ended', 'other-phone': 'Not for this phone', 'not-longer': 'Not longer' };

function failText(r: Extract<CodeCheck, { ok: false }>): string {
  const until = r.info?.until ? formatUntil(r.info.until) : null;
  switch (r.reason) {
    case 'ended':
      return until ? `It could be used till ${until}. Enter a new code.` : 'Enter a new code.';
    case 'other-phone':
      return 'Check the code, or send your Device ID to the developer to get a code for this phone.';
    case 'not-longer':
      return until ? `The app already works till ${until}. This code does not make it longer.` : 'The app already works with no end date.';
    default:
      return 'This code is not valid. Check it and try again.';
  }
}

function ResultModal({
  result,
  code,
  onClose,
  onContinue,
}: {
  result: CodeCheck | null;
  code: string;
  onClose: () => void;
  onContinue: () => void;
}) {
  const ok = !!result?.ok;
  return (
    <Modal visible={!!result} transparent animationType="fade" onRequestClose={ok ? onContinue : onClose}>
      <View style={s.overlay}>
        <View style={s.modal}>
          {result ? ok ? <SuccessTick /> : <WrongMark /> : null}
          {result?.ok ? (
            <>
              <Text style={[s.modalTitle, { color: colors.cashIn }]}>Code accepted</Text>
              <Text style={[s.codeText, result.code.length > CODE_LENGTH && s.codeLong]}>{result.code}</Text>
              <View style={s.detail}>
                <Text style={s.detailLabel}>{result.info.label}</Text>
                <Text style={s.detailText}>
                  {result.info.until
                    ? `The app can be used till ${formatUntil(result.info.until)}.`
                    : 'The app can be used with no end date.'}
                </Text>
              </View>
              <Button title="Continue" icon="chevron-right" color={colors.cashIn} onPress={onContinue} style={s.modalBtn} />
            </>
          ) : result ? (
            <>
              <Text style={[s.modalTitle, { color: colors.danger }]}>
                {FAILED[result.reason]}
              </Text>
              <Text style={[s.codeText, code.length > CODE_LENGTH && s.codeLong]}>{code}</Text>
              <Text style={s.detailText}>
                {failText(result)}
              </Text>
              <Button title="Try again" icon="rotate-ccw" color={colors.danger} onPress={onClose} style={s.modalBtn} />
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

/** Green circle pops in, the tick follows, and a soft ring spreads out. */
function SuccessTick() {
  const circle = useRef(new Animated.Value(0)).current;
  const tick = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.spring(circle, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      Animated.parallel([
        Animated.spring(tick, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
        Animated.timing(ring, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    ]).start();
  }, [circle, tick, ring]);
  return (
    <View style={s.markBox}>
      <Animated.View
        style={[
          s.ring,
          {
            borderColor: colors.cashIn,
            opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }),
            transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }],
          },
        ]}
      />
      <Animated.View style={[s.mark, { backgroundColor: colors.cashIn, transform: [{ scale: circle }] }]}>
        <Animated.View
          style={{
            opacity: tick,
            transform: [
              { scale: tick.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
              { rotate: tick.interpolate({ inputRange: [0, 1], outputRange: ['-45deg', '0deg'] }) },
            ],
          }}>
          <Icon name="check" size={46} color="#FFFFFF" />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** Red circle with a cross that pops in and shakes. */
function WrongMark() {
  const pop = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const step = (v: number) => Animated.timing(shake, { toValue: v, duration: 60, useNativeDriver: true });
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
      step(1),
      step(-1),
      step(1),
      step(-1),
      step(0),
    ]).start();
  }, [pop, shake]);
  return (
    <View style={s.markBox}>
      <View style={[s.ring, { borderColor: colors.dangerSoft, borderWidth: 10 }]} />
      <Animated.View
        style={[
          s.mark,
          {
            backgroundColor: colors.danger,
            transform: [{ scale: pop }, { translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-10, 10] }) }],
          },
        ]}>
        <Icon name="x" size={46} color="#FFFFFF" />
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  screen: { padding: 20, paddingTop: 44, paddingBottom: 32, alignItems: 'center' },
  logo: { height: 22, aspectRatio: 900 / 176, marginBottom: 18 },
  badge: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: { fontSize: 19, fontWeight: '800', color: colors.text },
  text: { fontSize: 13, color: colors.sub, textAlign: 'center', marginTop: 6, lineHeight: 18, paddingHorizontal: 12 },
  card: {
    alignSelf: 'stretch',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    marginTop: 16,
    ...shadow,
  },
  input: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 8,
    textAlign: 'center',
    color: colors.text,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 9,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  cardText: { fontSize: 12, color: colors.sub, lineHeight: 17, marginTop: 4 },
  idBox: { backgroundColor: colors.bg, borderRadius: radius.md, padding: 10, marginVertical: 10 },
  idLabel: { fontSize: 11, fontWeight: '700', color: colors.sub },
  id: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 2, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  deviceInput: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    color: colors.text,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 9,
  },
  count: { fontSize: 11, color: colors.sub, textAlign: 'right', marginTop: 4, marginBottom: 8 },
  contact: { fontSize: 12, fontWeight: '700', color: colors.primary, marginTop: 14, marginBottom: 8, padding: 6 },
  codeLong: { fontSize: 17, letterSpacing: 0.5 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 7, marginVertical: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.primary },
  overlay: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 },
  modal: {
    alignSelf: 'stretch',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 24,
    alignItems: 'center',
  },
  markBox: { width: 120, height: 120, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  ring: { position: 'absolute', width: 96, height: 96, borderRadius: 48, borderWidth: 4 },
  mark: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  modalTitle: { fontSize: 22, fontWeight: '800' },
  codeText: { fontSize: 26, fontWeight: '800', letterSpacing: 6, color: colors.text, marginVertical: 10 },
  detail: { alignItems: 'center' },
  detailLabel: { fontSize: 13, fontWeight: '800', color: colors.cashIn, textTransform: 'uppercase', marginBottom: 4 },
  detailText: { fontSize: 15, color: colors.sub, textAlign: 'center', lineHeight: 21 },
  modalBtn: { alignSelf: 'stretch', marginTop: 20 },
});
