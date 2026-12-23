import React, { useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from './AppText';
import { EntryType, getMeta, setMeta } from '../db/repo';
import { listFavourites } from '../db/parties';
import { useLiveQuery } from '../store/useStore';
import { Icon } from './Icon';
import { colors, radius } from '../theme';

const SHORT = 4;
const CLOSED_KEY = 'favourites_closed'; // whole box folded (this device only)

export interface FavouritePick {
  categoryId: string;
  subcategoryId: string | null;
  firmId: string | null;
}

/**
 * Category › sub-category groups already used with a firm, last used first, each with its firms.
 * Accordion: the title folds the whole box (remembered), a group's name opens its firms (one group at a time, first one open).
 * Tap a firm = category, sub-category and firm in one go; "New firm" = that group, straight to typing the firm.
 */
export function Favourites({
  type,
  value,
  onPick,
  onNewFirm,
}: {
  type: EntryType;
  value: {
    categoryId: string | null;
    subcategoryId: string | null;
    firmId: string | null;
  };
  /** null = the picked one was tapped again. */
  onPick: (p: FavouritePick | null) => void;
  onNewFirm: (p: FavouritePick) => void;
}) {
  const groups = useLiveQuery(() => listFavourites(type), [type]);
  const savedClosed = useLiveQuery(() => getMeta(CLOSED_KEY));
  const [closedNow, setClosedNow] = useState<boolean | null>(null); // null = not touched: as saved
  const [openKey, setOpenKey] = useState<string | null>(null); // null = not touched: the first; '' = none
  const [all, setAll] = useState(false);
  if (!groups?.length || savedClosed === undefined) return null;
  const closed = closedNow ?? savedClosed === '1';
  const keyOf = (g: (typeof groups)[number]) =>
    `${g.categoryId}:${g.subcategoryId ?? ''}`;
  const opened = openKey ?? keyOf(groups[0]);
  const toggleBox = () => {
    setClosedNow(!closed);
    setMeta(CLOSED_KEY, closed ? '0' : '1').catch(e =>
      console.warn('could not save', e),
    );
  };
  const shown = all ? groups : groups.slice(0, SHORT);

  return (
    <View style={s.box}>
      <Pressable
        onPress={toggleBox}
        style={s.head}
        accessibilityRole="button"
        accessibilityState={{ expanded: !closed }}
      >
        <Icon name="star" size={15} color={colors.warn} />
        <Text style={s.title}>Favourites</Text>
        <Chevron open={!closed} />
      </Pressable>
      {(closed ? [] : shown).map(g => {
        const key = keyOf(g);
        const open = opened === key;
        const inGroup =
          value.categoryId === g.categoryId &&
          value.subcategoryId === g.subcategoryId;
        const base = {
          categoryId: g.categoryId,
          subcategoryId: g.subcategoryId,
        };
        return (
          <View key={key} style={s.group}>
            <View style={s.groupHead}>
              <Pressable
                onPress={() => setOpenKey(open ? '' : key)}
                style={s.groupTap}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
              >
                <Chevron open={open} />
                <View style={{ width: 6 }} />
                <Icon name={g.icon} size={15} color={g.color} />
                <Text style={s.groupName} numberOfLines={1}>
                  {g.subcategoryName
                    ? `${g.categoryName}  ›  ${g.subcategoryName}`
                    : g.categoryName}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  onNewFirm({ ...base, firmId: null });
                }}
                hitSlop={8}
                style={s.add}
                accessibilityLabel={`New firm in ${
                  g.subcategoryName ?? g.categoryName
                }`}
              >
                <Icon
                  name="plus"
                  size={14}
                  color={colors.primary}
                  strokeWidth={2.6}
                />
                <Text style={s.addText}>New firm</Text>
              </Pressable>
            </View>
            {open ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={s.firms}
              >
                {g.firms.map(f => {
                  const on = inGroup && value.firmId === f.id;
                  return (
                    <Pressable
                      key={f.id}
                      onPress={() =>
                        onPick(on ? null : { ...base, firmId: f.id })
                      }
                      style={[
                        s.chip,
                        on && {
                          backgroundColor: g.color,
                          borderColor: g.color,
                        },
                      ]}
                    >
                      <Text
                        style={[s.chipText, on && { color: '#FFFFFF' }]}
                        numberOfLines={1}
                      >
                        {f.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
          </View>
        );
      })}
      {!closed && groups.length > SHORT ? (
        <Pressable onPress={() => setAll(!all)} style={s.moreRow}>
          <Text style={s.more}>
            {all ? 'Show less' : `Show all (${groups.length})`}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <View style={{ transform: [{ rotate: open ? '0deg' : '-90deg' }] }}>
      <Icon name="chevron-down" size={16} color={colors.sub} />
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: '#FFFDFB',
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  head: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  title: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.sub,
    marginLeft: 6,
  },
  more: { fontSize: 13, fontWeight: '700', color: colors.primary },
  moreRow: {
    alignItems: 'center',
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  group: { borderTopWidth: 1, borderTopColor: colors.border },
  groupHead: { flexDirection: 'row', alignItems: 'center' },
  groupTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  firms: { marginBottom: 10 },
  groupName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginLeft: 6,
    marginRight: 8,
  },
  add: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  addText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    marginLeft: 3,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    paddingHorizontal: 13,
    paddingVertical: 8,
    marginRight: 7,
    maxWidth: 220,
  },
  chipText: { fontSize: 14, fontWeight: '700', color: colors.text },
});
