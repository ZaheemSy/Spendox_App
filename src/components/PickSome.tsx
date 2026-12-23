import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';
import { Icon } from './Icon';
import { Button, Chip, matches, SearchBar } from './ui';
import { useKeyboardLift } from './useKeyboardLift';
import { colors, radius } from '../theme';

export interface PickItem {
  id: string;
  label: string;
  color?: string;
  icon?: string;
}

/** Chips shown on the page; the rest are behind the "All" button. */
const SHOWN = 4;

/**
 * Pick any number of items (report: categories, firms, people). Nothing picked = all of them. The page shows 4 chips, then
 * an "All" button that opens the whole list with search. After the list closes, the picked ones come first on the page.
 */
export function PickSome({ title, items, value, onChange }: { title: string; items: PickItem[]; value: string[]; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  // Picked ones that come first. Only set when the list closes, so chips do not jump while they are tapped.
  const [first, setFirst] = useState(value);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id]);
  const close = () => {
    setFirst(value);
    setOpen(false);
  };
  const chips = [...items.filter(i => first.includes(i.id)), ...items.filter(i => !first.includes(i.id))].slice(0, SHOWN);
  return (
    <View style={s.wrap}>
      {chips.map(i => (
        <Chip key={i.id} label={i.label} icon={i.icon} color={i.color} selected={value.includes(i.id)} onPress={() => toggle(i.id)} />
      ))}
      <Chip
        label={value.length ? `All  ·  ${value.length} selected` : 'All'}
        icon="search"
        color={colors.sub}
        selected={value.length === 0}
        onPress={() => setOpen(true)}
      />
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <Sheet title={title} items={items} value={value} onToggle={toggle} onClear={() => onChange([])} onClose={close} />
      </Modal>
    </View>
  );
}

/** Its own component, so the search is empty each time it opens. */
function Sheet({
  title,
  items,
  value,
  onToggle,
  onClear,
  onClose,
}: {
  title: string;
  items: PickItem[];
  value: string[];
  onToggle: (id: string) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const lift = useKeyboardLift();
  const insets = useSafeAreaInsets();
  const list = items.filter(i => matches(i.label, q));
  return (
    <Pressable style={[s.overlay, { paddingBottom: lift.padding }]} onPress={onClose} onLayout={lift.onLayout}>
      <Pressable style={[s.sheet, { paddingBottom: 16 + insets.bottom }]} onPress={() => {}}>
        <View style={s.head}>
          <Text style={s.title}>{title}</Text>
          <Text style={[s.count, value.length > 0 && s.countOn]}>{value.length} selected</Text>
        </View>
        <SearchBar value={q} onChange={setQ} placeholder={`Search ${title.toLowerCase()}`} />
        <ScrollView keyboardShouldPersistTaps="handled" style={s.list}>
          {list.map(i => {
            const on = value.includes(i.id);
            const accent = i.color ?? colors.primary;
            return (
              <Pressable
                key={i.id}
                onPress={() => onToggle(i.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={[s.item, on && s.itemOn]}>
                <View style={[s.badge, { backgroundColor: accent + '22' }]}>
                  {i.icon ? (
                    <Icon name={i.icon} size={18} color={accent} />
                  ) : (
                    <Text style={[s.initial, { color: accent }]}>{i.label.charAt(0).toUpperCase()}</Text>
                  )}
                </View>
                <Text style={s.name} numberOfLines={1}>
                  {i.label}
                </Text>
                <View style={[s.box, on && s.boxOn]}>{on ? <Icon name="check" size={15} color="#FFFFFF" strokeWidth={3} /> : null}</View>
              </Pressable>
            );
          })}
          {list.length === 0 ? <Text style={s.empty}>Nothing matches "{q.trim()}".</Text> : null}
        </ScrollView>
        <Text style={s.hint}>Nothing selected = all are in the report.</Text>
        <View style={s.buttons}>
          <Button title="Clear" kind="secondary" onPress={onClear} disabled={!value.length} style={s.half} />
          <Button title="Done" onPress={onClose} style={s.half} />
        </View>
      </Pressable>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end', paddingTop: 40 },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 16, maxHeight: '100%' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '900', color: colors.text },
  count: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.bg,
    color: colors.sub,
    fontSize: 13,
    fontWeight: '800',
  },
  countOn: { backgroundColor: colors.primarySoft, color: colors.primary },
  list: { maxHeight: 400, flexShrink: 1 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 8, borderRadius: radius.md, marginBottom: 2 },
  itemOn: { backgroundColor: colors.primarySoft },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  initial: { fontSize: 15, fontWeight: '900' },
  name: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  empty: { textAlign: 'center', color: colors.sub, paddingVertical: 24 },
  hint: { fontSize: 12, color: colors.sub, marginTop: 10, textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 10 },
  half: { flex: 1 },
});
