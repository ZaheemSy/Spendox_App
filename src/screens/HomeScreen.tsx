import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Book,
  booksTotals,
  EntryType,
  byRecent,
  listBooks,
  listPrivatePetties,
  listRecentEntries,
} from '../db/repo';
import { sumByCurrency } from '../db/currency';
import { useLiveQuery, useStore } from '../store/useStore';
import { dayStr, listReminders } from '../db/reminders';
import { Card, Empty, Screen, SectionTitle } from '../components/ui';
import { Icon } from '../components/Icon';
import { EntryRow } from '../components/EntryRow';
import { PettyCard } from './PettyListScreen';
import { BookCashModal } from '../components/BookCashModal';
import { MonthCard } from '../components/MonthCard';
import { HomeBanner2 } from '../components/HomeBanner2';
import { HomeBanner3 } from '../components/HomeBanner3';
import { HomeBanner4 } from '../components/HomeBanner4';
import { BannerPartA } from '../components/HomeBannerA1';
import { CardClock } from '../components/HeaderClock';
import { NewBookModal } from '../components/NewBookModal';
import { colors, radius, shadow } from '../theme';
import { formatMoney, formatPlain } from '../utils/money';
import { startOfMonth } from '../utils/date';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const HOME_ART = require('../assets/home-hero.png');

/**
 * Home top card design: 'uidb1' = banner with picture, 'uidb2' = Overview with two boxes (components/HomeBanner2.tsx),
 * 'uidb3' = dark table Added · Spent · Left (components/HomeBanner3.tsx), 'uidb4' = two rings (components/HomeBanner4.tsx),
 * 'uidba1' = uidb1 with All books / Independent wallets in small outlined cards (components/HomeBannerA1.tsx),
 * 'uidba2' = those two cards side by side under the banner; the banner keeps only Logs, Charts and the picture.
 */
export const HOME_BANNER = 'uidba2' as 'uidb1' | 'uidb2' | 'uidb3' | 'uidb4' | 'uidba1' | 'uidba2';


const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function HomeScreen() {
  const nav = useNavigation<Nav>();
  const currency = useStore(s => s.currency);
  const monthStart = startOfMonth().toISOString();
  const books = useLiveQuery(() => listBooks());
  const petties = useLiveQuery(() => listPrivatePetties());
  const month = useLiveQuery(() => booksTotals(monthStart), [monthStart]);
  const recent = useLiveQuery(() => listRecentEntries(6));
  const reminders = useLiveQuery(() => listReminders());
  const todayStr = dayStr(new Date());
  const dueReminders = (reminders ?? []).filter(r => !r.doneAt && r.dueDay <= todayStr).length;
  // Banner: added / spent over all books and over the independent wallets. One row per currency (never added together);
  // a currency with nothing in it is hidden unless it is the only one.
  const inOut = (list: { currency: string; totalIn: number; totalOut: number }[]) => {
    const rows = sumByCurrency(list, currency, () => 0).map(({ currency: code }) => {
      const own = list.filter(x => x.currency === code);
      return {
        currency: code,
        added: own.reduce((n, x) => n + x.totalIn, 0),
        spent: own.reduce((n, x) => n + x.totalOut, 0),
      };
    });
    const used = rows.filter(r => r.added || r.spent);
    return used.length ? used : rows.slice(0, 1);
  };
  const bookRows = inOut(books ?? []);
  const walletRows = inOut(petties ?? []);
  const bannerButtons = (
    <>
      <Pressable
        onPress={() => nav.navigate('Logs', { kanks: false })}
        style={({ pressed }) => [s.bannerBtn, pressed && { opacity: 0.85 }]}
      >
        <Icon name="history" size={17} color={colors.text} strokeWidth={2.6} />
        <Text style={[s.bannerBtnText, { marginLeft: 5 }]}>Logs</Text>
      </Pressable>
      <Pressable
        onPress={() => nav.navigate('Charts')}
        accessibilityLabel="Charts"
        hitSlop={6}
        style={({ pressed }) => [s.bannerBtn, s.bannerIconBtn, pressed && { opacity: 0.85 }]}
      >
        <Icon name="chart-pie" size={19} color={colors.text} strokeWidth={2.6} />
      </Pressable>
    </>
  );
  const [cash, setCash] = useState<EntryType | null>(null);
  // "Create book" from the no-books pop-up: which pop-up (Cash in / Cash out) to go back to after
  const [newBook, setNewBook] = useState<EntryType | null>(null);

  const now = new Date();

  return (
    <Screen>
      {/* Banner */}
      {HOME_BANNER === 'uidb4' ? (
        <HomeBanner4
          books={bookRows}
          wallets={walletRows}
          onBooks={() => nav.navigate('Books')}
          onWallets={() => nav.navigate('PettyList')}
          onLogs={() => nav.navigate('Logs', { kanks: false })}
          onCharts={() => nav.navigate('Charts')}
        />
      ) : HOME_BANNER === 'uidb3' ? (
        <HomeBanner3
          books={bookRows}
          wallets={walletRows}
          onBooks={() => nav.navigate('Books')}
          onWallets={() => nav.navigate('PettyList')}
          onLogs={() => nav.navigate('Logs', { kanks: false })}
          onCharts={() => nav.navigate('Charts')}
        />
      ) : HOME_BANNER === 'uidb2' ? (
        <HomeBanner2
          books={bookRows}
          wallets={walletRows}
          onBooks={() => nav.navigate('Books')}
          onWallets={() => nav.navigate('PettyList')}
          onLogs={() => nav.navigate('Logs', { kanks: false })}
          onCharts={() => nav.navigate('Charts')}
        />
      ) : (
      <View style={s.banner}>
        <View style={[s.bannerText, HOME_BANNER === 'uidba1' && s.bannerTextA]}>
          {/* Common money graphic in place of the currency sign (Home only) */}
          {HOME_BANNER === 'uidba2' ? (
            <>
              {/* Charts is in the header for this design. Logs is as wide as the day + date pills above it. */}
              <View style={{ alignSelf: 'flex-start' }}>
                <CardClock />
                <Pressable
                  onPress={() => nav.navigate('Logs', { kanks: false })}
                  style={({ pressed }) => [s.bannerBtn, s.logsWide, pressed && { opacity: 0.85 }]}
                >
                  <Icon name="history" size={18} color={colors.text} strokeWidth={2.6} />
                  <Text style={[s.bannerBtnText, { marginLeft: 6 }]}>Logs</Text>
                  <Icon name="chevron-right" size={18} color={colors.text} strokeWidth={2.6} />
                </Pressable>
              </View>
            </>
          ) : HOME_BANNER === 'uidba1' ? (
            <>
              <BannerPartA
                icon="book-open"
                title="All books"
                accent={colors.purple}
                rows={bookRows}
                onPress={() => nav.navigate('Books')}
              />
              <BannerPartA
                icon="wallet"
                title="Independent wallets"
                accent={colors.warn}
                rows={walletRows}
                onPress={() => nav.navigate('PettyList')}
                style={{ marginTop: 10 }}
              />
            </>
          ) : (
            <>
              <BannerPart icon="book-open" title="All books" rows={bookRows} onPress={() => nav.navigate('Books')} />
              <BannerPart
                icon="wallet"
                title="Independent wallets"
                rows={walletRows}
                onPress={() => nav.navigate('PettyList')}
                style={{ marginTop: 10 }}
              />
            </>
          )}
        </View>
        {/* Boy holding a chart card (cropped from "Smiling Boy Holding Rising Bar Chart"), pinned bottom right. */}
        <Image source={HOME_ART} style={s.bannerArt} resizeMode="contain" />
        {/* Logs and Charts in the second column, above the picture (uidba2: under the clock, left) */}
        {HOME_BANNER === 'uidba2' ? null : <View style={s.bannerBtns}>{bannerButtons}</View>}
      </View>
      )}
      {/* uidba2: All books and Independent wallets side by side, under the banner */}
      {HOME_BANNER === 'uidba2' ? (
        <View style={s.cardsRow}>
          <BannerPartA
            stacked
            icon="book-open"
            title="All books"
            accent={colors.purple}
            rows={bookRows}
            onPress={() => nav.navigate('Books')}
            style={{ flex: 1 }}
          />
          <BannerPartA
            stacked
            icon="wallet"
            title="Independent wallets"
            accent={colors.warn}
            rows={walletRows}
            onPress={() => nav.navigate('PettyList')}
            style={{ flex: 1 }}
          />
        </View>
      ) : null}

      {/* Quick actions */}
      <View style={s.tiles}>
        <Tile
          label="Cash in"
          icon="banknote-arrow-down"
          color={colors.cashIn}
          bg={colors.cashInSoft}
          onPress={() => setCash('in')}
        />
        <Tile
          label="Cash out"
          icon="banknote-arrow-up"
          color={colors.primary}
          bg={colors.primarySoft}
          onPress={() => setCash('out')}
        />
        <Tile
          label="Books"
          icon="book-open"
          color={colors.purple}
          bg={colors.purpleSoft}
          onPress={() => nav.navigate('Books')}
        />
        <Tile
          label="Wallet"
          icon="wallet"
          color={colors.warn}
          bg={colors.yellowSoft}
          onPress={() => nav.navigate('PettyList')}
        />
      </View>
      <View style={s.tiles}>
        <Tile
          label="Reminders"
          icon="bell"
          color={colors.blue}
          bg={colors.blueSoft}
          badge={dueReminders}
          onPress={() => nav.navigate('Reminders')}
        />
        <Tile
          label="Dues"
          icon="hand-coins"
          color={colors.cashIn}
          bg={colors.cashInSoft}
          onPress={() => nav.navigate('Kanks')}
        />
        <Tile label="Go Dutch" icon="split" color={colors.pink} bg={colors.pinkSoft} onPress={() => nav.navigate('GoDutch')} />
        <Tile label="Tasks" icon="list-checks" color={colors.teal} bg={colors.tealSoft} onPress={() => nav.navigate('Tasks')} />
      </View>

      {/* This month */}
      <SectionTitle
        right={
          <Pressable
            onPress={() => nav.navigate('Months')}
            hitSlop={6}
            accessibilityLabel="Other months"
            style={({ pressed }) => [s.monthPill, pressed && { opacity: 0.75 }]}>
            <Icon name="calendar" size={14} color={colors.primary} />
            <Text style={s.monthPillText}>
              {MONTHS[now.getMonth()].slice(0, 3)} {now.getFullYear()}
            </Text>
            <Icon name="chevron-down" size={14} color={colors.primary} />
          </Pressable>
        }
      >
        This month
      </SectionTitle>
      <MonthCard totals={month ?? []} currency={currency} moneyIcon />

      {/* Books: only the most recently used one (all of them are on the Books page) */}
      <SectionTitle>Books</SectionTitle>
      {books && books.length === 0 ? (
        <Card>
          <Empty
            icon="book-open"
            title="No books yet"
            text="A book is a separate group of cash in and cash out, for example a shop, a project or household. All books post to your bank account."
          />
        </Card>
      ) : null}
      {byRecent(books ?? [])
        .slice(0, 1)
        .map(b => (
          <BookCard
            key={b.id}
            b={b}
            onPress={() => nav.navigate('Book', { id: b.id })}
          />
        ))}

      {/* Perse: only the one money was last added to (all of them are on the Perse tab) */}
      <SectionTitle>Wallet</SectionTitle>
      {petties && petties.length === 0 ? (
        <Pressable
          onPress={() => nav.navigate('PettyForm')}
          style={[s.addRow, shadow]}
        >
          <View style={[s.iconBox, { backgroundColor: colors.yellowSoft }]}>
            <Icon name="wallet" size={20} color={colors.warn} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.bookName}>Add a wallet</Text>
            <Text style={s.sub}>Independent, not attached to any book</Text>
          </View>
          <Icon name="plus" size={20} color={colors.warn} />
        </Pressable>
      ) : null}
      {byRecent(petties ?? [])
        .slice(0, 1)
        .map(p => (
          <PettyCard
            key={p.id}
            p={p}
            onPress={() => nav.navigate('Petty', { id: p.id })}
          />
        ))}

      {/* Recent */}
      {recent && recent.length > 0 ? (
        <>
          <SectionTitle>Recent transactions</SectionTitle>
          <View style={s.recent}>
            {recent.map(e => (
              <EntryRow
                key={e.id}
                e={e}
                context={e.ledgerName}
                onPress={() => nav.navigate('Entry', { id: e.id })}
              />
            ))}
          </View>
        </>
      ) : null}
      <BookCashModal type={cash} onClose={() => setCash(null)} onCreateBook={() => setNewBook(cash ?? 'out')} />
      <NewBookModal
        visible={!!newBook}
        onClose={() => setNewBook(null)}
        onCreated={() => setCash(newBook)} // back to the Cash in / Cash out pop-up it came from
      />
    </Screen>
  );
}

function BannerPart({
  icon,
  title,
  rows,
  onPress,
  style,
}: {
  icon: string;
  title: string;
  rows: { currency: string; added: number; spent: number }[];
  onPress: () => void;
  style?: object;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={4} style={({ pressed }) => [style, pressed && { opacity: 0.75 }]}>
      <View style={s.partHead}>
        <Icon name={icon} size={14} color="#4B5563" />
        <Text style={[s.bannerLabel, { marginLeft: 6, flexShrink: 1 }]} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {rows.map((r, i) => (
        <View key={r.currency} style={[s.partRow, i > 0 && { marginTop: 2 }]}>
          <BannerMoney label={i === 0 ? 'Added' : undefined} color={colors.cashIn} amount={r.added} />
          <BannerMoney label={i === 0 ? 'Spent' : undefined} color={colors.cashOut} amount={r.spent} />
        </View>
      ))}
    </Pressable>
  );
}

function BannerMoney({ label, color, amount }: { label?: string; color: string; amount: number }) {
  return (
    <View style={{ flex: 1 }}>
      {label ? <Text style={[s.partLabel, { color }]}>{label}</Text> : null}
      <View style={s.partMoney}>
        <Icon name="banknote" size={15} color={colors.text} strokeWidth={2.4} />
        <Text style={s.partAmount} numberOfLines={1} adjustsFontSizeToFit>
          {formatPlain(amount)}
        </Text>
      </View>
    </View>
  );
}

function Tile({
  label,
  icon,
  color,
  bg,
  badge,
  onPress,
}: {
  label: string;
  icon: string;
  color: string;
  bg: string;
  /** Red count on the icon (e.g. reminders late or due today). */
  badge?: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.tile,
        { backgroundColor: bg },
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={[s.tileIcon, { backgroundColor: color }]}>
        <Icon name={icon} size={20} color="#FFFFFF" strokeWidth={2.6} />
        {badge ? (
          <View style={s.tileBadge}>
            <Text style={s.tileBadgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={s.tileText} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

export function BookCard({
  b,
  onPress,
}: {
  b: Book;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [s.book, pressed && { opacity: 0.85 }]}
    >
      <View style={s.bookTop}>
        <View style={s.iconBox}>
          <Icon name="book-open" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.bookName} numberOfLines={1}>
            {b.name}
          </Text>
          <Text style={s.sub}>
            {b.count} entr{b.count === 1 ? 'y' : 'ies'} · Wallet{' '}
            {formatMoney(b.pettyBalance, b.currency)}
          </Text>
        </View>
        <Icon name="chevron-right" size={20} color={colors.faint} />
      </View>
      <View style={s.bookStats}>
        <BookStat
          label="Cash in"
          value={formatMoney(b.totalIn, b.currency)}
          color={colors.cashIn}
        />
        <BookStat
          label="Cash out"
          value={formatMoney(b.totalOut, b.currency)}
          color={colors.cashOut}
        />
        <BookStat
          label="Balance"
          value={formatMoney(b.balance, b.currency)}
          color={b.balance < 0 ? colors.cashOut : colors.text}
        />
      </View>
    </Pressable>
  );
}

function BookStat({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.bookStatLabel}>{label}</Text>
      <Text
        style={[s.bookStatValue, { color }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    backgroundColor: '#FEF3CB', // same cream as the picture
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: 14,
    minHeight: 168,
    ...shadow,
  },
  bannerText: {
    width: '64%',
    padding: 18,
    paddingRight: 4,
    justifyContent: 'center',
    zIndex: 1,
  },
  partHead: { flexDirection: 'row', alignItems: 'center' },
  partRow: { flexDirection: 'row', marginTop: 4 },
  partLabel: { fontSize: 12, fontWeight: '800' },
  partMoney: { flexDirection: 'row', alignItems: 'center', marginTop: 1, paddingRight: 6 },
  partAmount: { flexShrink: 1, marginLeft: 5, fontSize: 17, fontWeight: '900', color: colors.text },
  bannerLabel: { fontSize: 13, color: '#4B5563', fontWeight: '700' },
  bannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.yellow,
    // old: borderRadius: radius.pill. A radius far bigger than the button draws square on some Android phones;
    // about half the button height (~40) keeps it a pill everywhere.
    borderRadius: 20,
    overflow: 'hidden',
    paddingVertical: 8,
    paddingLeft: 12,
    paddingRight: 12,
  },
  bannerIconBtn: { marginLeft: 6, paddingLeft: 9, paddingRight: 9 },
  // uidba1: a little wider, room at the bottom so the second card clears the picture's edge
  logsWide: { alignSelf: 'stretch', justifyContent: 'center', paddingVertical: 10, marginTop: 14 },
  cardsRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  bannerTextA: { width: '66%', paddingTop: 16, paddingBottom: 16 },
  bannerBtns: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', zIndex: 2 },
  bannerBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    marginRight: 4,
  },
  bannerArt: { position: 'absolute', right: 0, bottom: 0, width: '36%', height: undefined, aspectRatio: 760 / 547 },
  tiles: { flexDirection: 'row', marginBottom: 14, marginHorizontal: -3 },
  tile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 2,
    marginHorizontal: 3,
    borderRadius: radius.md,
  },
  tileIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  tileBadge: {
    position: 'absolute',
    top: -5,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  tileText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  monthPillText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
    marginHorizontal: 5,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginHorizontal: 10,
  },
  statLabel: {
    fontSize: 13,
    color: colors.sub,
    fontWeight: '600',
    marginLeft: 4,
  },
  statValue: { fontSize: 17, fontWeight: '900', marginTop: 4 },
  progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  track: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#F1ECE7',
    overflow: 'hidden',
    marginRight: 10,
  },
  fill: { height: 12, borderRadius: 6, backgroundColor: colors.primary },
  progressText: { fontSize: 12, color: colors.sub, fontWeight: '700' },
  book: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
    ...shadow,
  },
  bookTop: { flexDirection: 'row', alignItems: 'center' },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bookName: { fontSize: 16, fontWeight: '800', color: colors.text },
  sub: { fontSize: 12, color: colors.sub, marginTop: 2 },
  bookStats: {
    flexDirection: 'row',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  bookStatLabel: { fontSize: 11, color: colors.sub, fontWeight: '600' },
  bookStatValue: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
    paddingRight: 6,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
  },
  recent: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadow,
  },
});
