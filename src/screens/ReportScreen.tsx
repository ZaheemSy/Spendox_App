import React, { useLayoutEffect, useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { Text } from '../components/AppText';
import { LedgerRef, listLedgers, usedInLedgers } from '../db/repo';
import { listParties } from '../db/parties';
import { useLiveQuery, useStore } from '../store/useStore';
import { Chip, Screen, styles as ui } from '../components/ui';
import { monthPeriod, MultiChips, OneChips, PeriodPicker, PeriodValue, periodRange, Section, SwitchRow } from '../components/ReportControls';
import { PickSome } from '../components/PickSome';
import { ExportPanel } from '../components/ExportPanel';
import { BooksReportOptions, buildBooksDoc, buildBooksSheets, defaultBooksOptions, GroupBy, loadBooksReport, reportTitle } from '../reports/books';
import { pdfBase64 } from '../reports/pdf';
import { xlsxBase64 } from '../reports/xlsx';
import { fileName } from '../reports/doc';
import { colors } from '../theme';
import type { RootScreenProps } from '../navigation/types';

const lkey = (r: LedgerRef) => `${r.kind}:${r.id}`;

/**
 * Books & Perse report: options, then PDF or Excel.
 * From Home (or a firm / person page): the full report, choose what to include.
 * From a book: that book only, or with its wallet. From a wallet: that wallet, nothing to choose. Both list only the
 * categories, firms and people used there.
 */
export function ReportScreen({ route, navigation }: RootScreenProps<'Report'>) {
  const preset = route.params;
  const currency = useStore(s => s.currency);
  const allCategories = useStore(s => s.categories);
  const allSubs = useStore(s => s.subcategories);
  const own = preset?.ledger;
  const ledgers = useLiveQuery(() => listLedgers());
  const mine = own ? ledgers?.find(l => lkey(l) === lkey(own)) : undefined;
  const wallet = own?.kind === 'book' ? ledgers?.find(l => l.kind === 'petty' && l.bookId === own.id) : undefined;
  const firms = useLiveQuery(() => listParties('firm'));
  const people = useLiveQuery(() => listParties('person'));

  const [scope, setScope] = useState<BooksReportOptions['scope']>(own ? 'pick' : 'all');
  const [picked, setPicked] = useState<string[]>(own ? [lkey(own)] : []);
  const [period, setPeriod] = useState<PeriodValue>(() => monthPeriod(preset?.month));
  const [type, setType] = useState<BooksReportOptions['type']>('both');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [subcategoryIds, setSubcategoryIds] = useState<string[]>([]);
  const [firmIds, setFirmIds] = useState<string[]>(preset?.firmId ? [preset.firmId] : []);
  const [personIds, setPersonIds] = useState<string[]>(preset?.personId ? [preset.personId] : []);
  const [search, setSearch] = useState('');
  const [groupBy, setGroupBy] = useState<GroupBy>('auto');
  const [summary, setSummary] = useState(true);
  const [includeTransfers, setIncludeTransfers] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: !own ? 'Books & wallets report' : mine ? `${mine.name} report` : 'Report' });
  }, [navigation, own, mine]);

  // One book / wallet: only what is used there (undefined = everything).
  const used = useLiveQuery(
    async () => (own ? usedInLedgers((ledgers ?? []).filter(l => picked.includes(lkey(l)))) : undefined),
    [ledgers, picked],
  );
  const inUse = (k: keyof NonNullable<typeof used>, id: string) => !own || !!used?.[k].includes(id);
  const shownFirms = (firms ?? []).filter(f => inUse('firms', f.id));
  const shownPeople = (people ?? []).filter(p => inUse('people', p.id));
  const lone = !!own && picked.length === 1;

  const categories = allCategories.filter(c => !c.isSystem && inUse('categories', c.id) && (type === 'both' || c.kind === type));
  const subs = allSubs.filter(x => categoryIds.includes(x.categoryId) && inUse('subcategories', x.id));
  const opts = useMemo(
    (): BooksReportOptions =>
      defaultBooksOptions({
        scope,
        picked: scope === 'pick' ? (ledgers ?? []).filter(l => picked.includes(lkey(l))).map(l => ({ kind: l.kind, id: l.id })) : [],
        ...periodRange(period),
        type,
        categoryIds,
        subcategoryIds: subcategoryIds.filter(id => subs.some(x => x.id === id)),
        firmIds,
        personIds,
        search,
        groupBy,
        summary,
        includeTransfers,
      }),
    [scope, picked, ledgers, period, type, categoryIds, subcategoryIds, subs, firmIds, personIds, search, groupBy, summary, includeTransfers],
  );

  const make = async (format: 'pdf' | 'xlsx') => {
    const data = await loadBooksReport(opts, currency);
    const name = fileName(reportTitle(data).replace(': report', ''), format);
    return { name, base64: format === 'pdf' ? await pdfBase64(buildBooksDoc(data)) : xlsxBase64(buildBooksSheets(data)) };
  };

  const books = (ledgers ?? []).filter(l => l.kind === 'book');
  const perse = (ledgers ?? []).filter(l => l.kind === 'petty');
  const nothingPicked = scope === 'pick' && opts.picked.length === 0;

  return (
    <Screen>
      {own && wallet ? (
        <Section
          title="What to include"
          hint={lone ? 'Money moved to its wallet counts as cash out.' : 'Money moved between the two is left out, so it is not counted twice.'}>
          <OneChips
            items={[
              { k: 'book', label: 'Book only' },
              { k: 'both', label: 'Book + wallet' },
            ]}
            value={lone ? 'book' : 'both'}
            onChange={k => {
              setPicked(k === 'book' ? [lkey(own)] : [lkey(own), lkey(wallet)]);
              // The lists below change with it
              setCategoryIds([]);
              setSubcategoryIds([]);
              setFirmIds([]);
              setPersonIds([]);
              setIncludeTransfers(false);
            }}
          />
        </Section>
      ) : null}
      {own ? null : (
        <Section title="What to include">
          <OneChips
            items={[
              { k: 'all', label: 'All books + wallets' },
              { k: 'books', label: 'All books' },
              { k: 'petty', label: 'All wallets' },
              { k: 'pick', label: 'Choose…' },
            ]}
            value={scope}
            onChange={setScope}
          />
          {scope === 'pick' ? (
            <View style={{ marginTop: 4 }}>
              {books.length ? <Text style={ui.label}>Books</Text> : null}
              <PickChips items={books.map(l => ({ id: lkey(l), label: l.name, icon: 'book-open' }))} value={picked} onChange={setPicked} />
              {perse.length ? <Text style={ui.label}>Wallets</Text> : null}
              <PickChips items={perse.map(l => ({ id: lkey(l), label: l.name, icon: 'wallet' }))} value={picked} onChange={setPicked} />
            </View>
          ) : null}
        </Section>
      )}

      <Section title="Period">
        <PeriodPicker value={period} onChange={setPeriod} />
      </Section>

      <Section title="Cash in / cash out">
        <OneChips
          items={[
            { k: 'both', label: 'Both' },
            { k: 'in', label: 'Cash in', color: colors.cashIn },
            { k: 'out', label: 'Cash out', color: colors.cashOut },
          ]}
          value={type}
          onChange={t => {
            setType(t);
            setCategoryIds([]);
            setSubcategoryIds([]);
          }}
        />
      </Section>

      <Section title="Category" hint="Pick one to see its sub-categories. With exactly one picked, its column is left out of the PDF.">
        <PickSome
          title="Category"
          items={categories.map(c => ({ id: c.id, label: c.name, color: c.color, icon: c.icon }))}
          value={categoryIds}
          onChange={setCategoryIds}
        />
        {subs.length ? (
          <View style={{ marginTop: 6 }}>
            <Text style={ui.label}>Sub-category</Text>
            <MultiChips
              items={subs.map(x => ({
                id: x.id,
                label: categoryIds.length > 1 ? `${allCategories.find(c => c.id === x.categoryId)?.name} › ${x.name}` : x.name,
              }))}
              value={subcategoryIds}
              onChange={setSubcategoryIds}
            />
          </View>
        ) : null}
      </Section>

      <Section title="Firm">
        {shownFirms.length ? (
          <PickSome title="Firm" items={shownFirms.map(f => ({ id: f.id, label: f.name }))} value={firmIds} onChange={setFirmIds} />
        ) : (
          <Text style={ui.rowSub}>{own ? 'No firms used here.' : 'No firms yet.'}</Text>
        )}
      </Section>

      <Section title="Person">
        {shownPeople.length ? (
          <PickSome title="Person" items={shownPeople.map(p => ({ id: p.id, label: p.name }))} value={personIds} onChange={setPersonIds} />
        ) : (
          <Text style={ui.rowSub}>{own ? 'No people used here.' : 'No people yet.'}</Text>
        )}
      </Section>

      <Section title="Search" hint="Only entries whose note, firm or person contains this text.">
        <TextInput value={search} onChangeText={setSearch} placeholder="Optional" placeholderTextColor={colors.faint} style={ui.input} />
      </Section>

      <Section title="PDF layout">
        <Text style={ui.label}>Group rows by</Text>
        <OneChips
          items={[
            // One book / wallet: 'auto' is the plain list by date
            ...(lone
              ? [{ k: 'auto' as const, label: 'Date only' }]
              : [
                  { k: 'auto' as const, label: 'Book / Wallet' },
                  { k: 'none' as const, label: 'Date only' },
                ]),
            { k: 'category', label: 'Category' },
            { k: 'firm', label: 'Firm' },
            { k: 'person', label: 'Person' },
          ]}
          value={lone && groupBy === 'none' ? 'auto' : groupBy}
          onChange={setGroupBy}
        />
        <SwitchRow label="Summary at the top" sub="Totals and a breakdown by category" value={summary} onChange={setSummary} />
        {lone ? null : (
          <SwitchRow
            label="Include money moved between books and wallets"
            sub="Off: a book funding its wallet is not counted twice"
            value={includeTransfers}
            onChange={setIncludeTransfers}
          />
        )}
      </Section>

      {nothingPicked ? <Text style={{ color: colors.danger, marginBottom: 8 }}>Choose at least one book or wallet.</Text> : null}
      <ExportPanel make={make} disabled={nothingPicked} />
    </Screen>
  );
}

/** Multi-pick without an "All" chip. */
function PickChips({ items, value, onChange }: { items: { id: string; label: string; icon?: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  if (!items.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 }}>
      {items.map(i => (
        <Chip
          key={i.id}
          label={i.label}
          icon={i.icon}
          selected={value.includes(i.id)}
          onPress={() => onChange(value.includes(i.id) ? value.filter(x => x !== i.id) : [...value, i.id])}
        />
      ))}
    </View>
  );
}
