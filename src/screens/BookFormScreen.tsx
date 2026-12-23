import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Alert } from 'react-native';
import { Text } from '../components/AppText';
import { createBook, deleteBook, getLedgerInfo, getOwnCurrency, updateBook } from '../db/repo';
import { dataChanged } from '../store/useStore';
import { Button, Card, Field, Screen } from '../components/ui';
import { CurrencyField } from '../components/CurrencyField';
import { colors } from '../theme';
import type { RootScreenProps } from '../navigation/types';

export function BookFormScreen({ route, navigation }: RootScreenProps<'BookForm'>) {
  const id = route.params?.id;
  const [name, setName] = useState('');
  // null = same as the app; undefined while the saved one is loading (never saved)
  const [currency, setCurrency] = useState<string | null | undefined>(id ? undefined : null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: id ? 'Edit book' : 'New book' });
  }, [navigation, id]);

  useEffect(() => {
    if (!id) return;
    getLedgerInfo({ kind: 'book', id }).then(b => b && setName(b.name));
    getOwnCurrency({ kind: 'book', id }).then(setCurrency);
  }, [id]);

  const save = async () => {
    setSaving(true);
    try {
      if (id) {
        await updateBook(id, name, currency);
        await dataChanged();
        navigation.goBack();
      } else {
        const newId = await createBook(name, currency);
        await dataChanged();
        navigation.replace('Book', { id: newId });
      }
    } catch (e: any) {
      setError(e?.message ?? 'Could not save');
      setSaving(false);
    }
  };

  const remove = () => {
    if (!id) return;
    Alert.alert(
      `Delete "${name}"?`,
      'All its entries and its wallet are deleted, and the bank balance is recalculated without them. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteBook(id);
            await dataChanged();
            navigation.popToTop();
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <Card>
        <Field
          label="Book name"
          value={name}
          onChangeText={t => {
            setName(t);
            setError(null);
          }}
          placeholder="e.g. Shop, Site A, Household"
          autoFocus={!id}
          returnKeyType="done"
          onSubmitEditing={save}
        />
        <CurrencyField title="Book currency" value={currency ?? null} onChange={setCurrency} />
        {id ? <Text style={{ color: colors.sub, marginBottom: 12 }}>Its wallet uses the same currency.</Text> : null}
        {!id ? (
          <Text style={{ color: colors.sub, marginBottom: 12, lineHeight: 19 }}>
            The book gets its own wallet, in the same currency. Cash in and cash out in the book are added to or taken from your bank
            account.
          </Text>
        ) : null}
        {error ? <Text style={{ color: colors.danger, marginBottom: 8 }}>{error}</Text> : null}
        <Button
          title={id ? 'Save' : 'Create book'}
          icon="check"
          color={id ? undefined : colors.cashIn}
          onPress={save}
          loading={saving}
          disabled={!name.trim()}
        />
      </Card>
      {id ? <Button title="Delete book" icon="trash" kind="danger" onPress={remove} /> : null}
    </Screen>
  );
}
