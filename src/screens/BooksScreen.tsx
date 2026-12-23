import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { byRecent, listBooks } from '../db/repo';
import { moneyByCurrency } from '../db/currency';
import { useLiveQuery, useStore } from '../store/useStore';
import { Card, Empty, matches, Screen, SearchBar } from '../components/ui';
import { Icon } from '../components/Icon';
import { BookCard } from './HomeScreen';
import { CurrencyCards } from '../components/CurrencyCards';
import { NewBookModal } from '../components/NewBookModal';
import { colors, radius, shadow } from '../theme';
import type { RootScreenProps } from '../navigation/types';

/** Every book, most recently used first, with a floating + to add one. Totals: one swipe card per currency. */
export function BooksScreen({ navigation }: RootScreenProps<'Books'>) {
  const currency = useStore(s => s.currency);
  const books = useLiveQuery(() => listBooks());
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const all = byRecent(books ?? []);
  const list = all.filter(b => matches(b.name, q));

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        {all.length > 0 ? <SearchBar value={q} onChange={setQ} placeholder="Search books" /> : null}
        {all.length > 0 && !q.trim() ? (
          <CurrencyCards
            cards={moneyByCurrency(all, currency).map(m => ({ ...m, scope: 'books' }))}
            onOpen={c => navigation.navigate('Charts', { scope: c.scope, currency: c.currency, period: 'all' })}
          />
        ) : null}
        {all.length > 0 && !q.trim() ? (
          <View style={s.summary}>
            <Text style={s.summaryLabel}>
              {all.length} book{all.length === 1 ? '' : 's'}
            </Text>
          </View>
        ) : null}
        {all.length > 0 && list.length === 0 ? (
          <Card>
            <Empty icon="search" title="No book found" text={`Nothing matches "${q.trim()}".`} />
          </Card>
        ) : null}
        {books && all.length === 0 ? (
          <Card>
            <Empty
              icon="book-open"
              title="No books yet"
              text="A book is a separate group of cash in and cash out, for example a shop, a project or household. Tap + to add one."
            />
          </Card>
        ) : null}
        {list.map(b => (
          <BookCard key={b.id} b={b} onPress={() => navigation.navigate('Book', { id: b.id })} />
        ))}
        <View style={{ height: 80 }} />
      </Screen>

      <Pressable
        onPress={() => setAdding(true)}
        accessibilityLabel="New book"
        style={({ pressed }) => [s.fab, { bottom: 24 + insets.bottom }, pressed && { opacity: 0.85 }]}>
        <Icon name="plus" size={28} color="#FFFFFF" strokeWidth={2.8} />
      </Pressable>
      <NewBookModal visible={adding} onClose={() => setAdding(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  summary: {
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  summaryLabel: { fontSize: 14, color: colors.sub, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: 20,
    width: 62,
    height: 62,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    shadowOpacity: 0.25,
    elevation: 6,
  },
});
