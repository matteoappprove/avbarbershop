import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useScrollToTop } from '@react-navigation/native';
import { Icon } from './device';
import { installed, isApplePhone } from './offline';
import {
  Brand,
  Button,
  Empty,
  IconButton,
  Line,
  Page,
  s,
  Search,
  TextButton,
  Title,
  touch,
  usePalette,
} from './ui';
import { clientsLabel, clientList, displayDay, orderNames, type Row, visitsLabel } from './records';
import { useNav, useShop } from './state';

function Directory({ choosing = false }: { choosing?: boolean }) {
  const { rows, history, day, order, query, setQuery } = useShop();
  const [local, setLocal] = useState('');
  const [compact, setCompact] = useState(false);
  // Su iPhone il blur precede il tocco sul risultato. Cambiare l’altezza
  // della testata su blur sposterebbe la riga prima dell’attivazione.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () => setCompact(viewport.height < 500 && viewport.scale === 1);
    resize();
    viewport.addEventListener('resize',resize);
    return ()=>viewport.removeEventListener('resize',resize);
  }, []);
  const term = choosing ? local : query;
  const change = choosing ? setLocal : setQuery;
  const c = usePalette(),
    nav = useNav();
  const results = useMemo(() => clientList(rows, term, order), [rows, term, order]);
  const list = useRef<FlatList<Row>>(null);
  useScrollToTop(list);
  const visits = history.filter((v) => v.date === day).length;
  function showForm() {
    Keyboard.dismiss();
    const text = term.trim();
    const params = /^(?=.*\d)[\d\s+().-]+$/.test(text)
      ? { phone: text.slice(0, 40) }
      : { name: text.slice(0, 100) };
    if (choosing) nav.replace('PersonForm', params);
    else nav.navigate('PersonForm', params);
  }
  function visit(clientId: number) {
    Keyboard.dismiss();
    if (choosing) nav.replace('VisitForm', { clientId });
    else nav.navigate('VisitForm', { clientId });
  }
  const header = (
    <View style={[s.edge, { paddingTop: choosing ? 14 : 3, paddingBottom: 10 }]}>
      {!choosing && !compact && (
        <>
          <Brand
            right={
              <IconButton
                label="Ordina clienti"
                name="slider.horizontal.3"
                round
                size={20}
                onPress={() => {
                  Keyboard.dismiss();
                  nav.navigate('Order');
                }}
              />
            }
          />
          <Title>Clienti</Title>
          <Text style={[s.body, { color: c.secondary, marginTop: 2, marginBottom: 17 }]}>
            {clientsLabel(rows.length)} · {visitsLabel(visits)} oggi
          </Text>
        </>
      )}
      <Search
        value={term}
        change={(value) => {
          change(value);
          list.current?.scrollToOffset({ offset: 0, animated: false });
        }}
      />
    </View>
  );
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.flex}>
      {header}
      <FlatList
        ref={list}
        data={results}
        keyExtractor={(item) => String(item.client.id)}
        style={s.flex}
        contentContainerStyle={[s.edge, !results.length && { flexGrow: 1 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        renderItem={({ item: { client, visits: all, sameName } }) => {
          const id = client.id;
          const info = all.length
            ? displayDay(all[0].date, day) + ' · ' + visitsLabel(all.length)
            : 'Nessuna visita';
          return (
            <View style={[s.row, s.line, { gap: 3, borderColor: c.line, minHeight: 71 }]}>
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  choosing ? visit(id) : nav.navigate('Detail', { id });
                }}
                accessibilityRole="button"
                accessibilityLabel={
                  client.name + ', ' + info + (sameName ? ', ' + (client.phone || 'scheda ' + id) : '')
                }
                style={(state) => [
                  s.flex,
                  {
                    alignSelf: 'stretch',
                    justifyContent: 'center',
                    paddingVertical: 11,
                    paddingRight: 6,
                    gap: 3,
                  },
                  touch(state),
                ]}
              >
                <Text style={[s.name, { color: c.ink }]} numberOfLines={2}>
                  {client.name}
                </Text>
                {sameName && (
                  <Text style={[s.hint, { color: c.secondary }]}>{client.phone || 'Scheda ' + id}</Text>
                )}
                <Text style={[s.sub, { color: c.secondary }]}>{info}</Text>
              </Pressable>
              <IconButton
                label={'Aggiungi visita per ' + client.name}
                name="plus"
                onPress={() => visit(id)}
                round
                heavy
                size={20}
              />
            </View>
          );
        }}
        ListEmptyComponent={
          term.trim() ? (
            <Empty
              icon="magnifyingglass.circle"
              title="Nessun cliente trovato"
              body="Prova un altro nome o numero di telefono, oppure crea una nuova scheda."
              action={<TextButton label="Cancella ricerca" onPress={() => change('')} bold />}
            />
          ) : (
            <Empty
              icon="person.crop.circle.badge.plus"
              title="Aggiungi il primo cliente"
              body={
                isApplePhone && !installed()
                  ? 'Per usare la rubrica dalla Home, in Safari tocca Condividi e poi Aggiungi alla schermata Home. Apri l’icona AV prima di inserire i clienti.'
                  : 'Basta il nome. Puoi registrare la prima visita mentre crei la scheda.'
              }
            />
          )
        }
      />
      <View style={s.actionBar}>
        <Button label="Nuovo cliente" icon="plus" onPress={showForm} />
      </View>
    </KeyboardAvoidingView>
  );
}
export function Customers() {
  return (
    <Page>
      <Directory />
    </Page>
  );
}
export function ChooseClient() {
  return <Directory choosing />;
}
export function Order() {
  const { order, setOrder } = useShop();
  const c = usePalette(),
    nav = useNav();
  return (
    <ScrollView contentContainerStyle={[s.edge, { paddingTop: 10, paddingBottom: 30 }]}>
      {orderNames.map((name, i) => (
        <View key={name}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: order === i }}
            onPress={() => {
              setOrder(i);
              nav.goBack();
            }}
            style={(state) => [s.item, s.between, touch(state)]}
          >
            <Text style={[s.body, { color: c.ink, fontWeight: order === i ? '600' : '400' }]}>
              {name}
            </Text>
            {order === i && <Icon name="checkmark" heavy color={c.ink} />}
          </Pressable>
          {i < orderNames.length - 1 && <Line />}
        </View>
      ))}
    </ScrollView>
  );
}
