import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useScrollToTop } from '@react-navigation/native';
import { Icon, notify, Period } from './device';
import { shiftMonth, type Visit } from './model';
import {
  clientsLabel,
  displayDay,
  exactDay,
  money,
  monthName,
  monthSummary,
  visitsLabel,
} from './records';
import { type PageProps, useNav, useShop } from './state';
import { Button, Empty, IconButton, Line, Page, s, TextButton, Title, touch, usePalette } from './ui';

function useMonth() {
  const { day } = useShop();
  const latest = day.slice(0, 7);
  const [past, setPast] = useState('');
  const month = past && past < latest ? past : latest;
  const move = (delta: number) => {
    const target = shiftMonth(month, delta);
    setPast(target < latest ? target : '');
  };
  return { month, latest, move, reset: () => setPast('') };
}
function MonthRow({ control }: { control: ReturnType<typeof useMonth> }) {
  const c = usePalette();
  const { month, latest, move } = control;
  return (
    <View style={[s.between, { paddingVertical: 5 }]}>
      <IconButton
        round
        name="chevron.left"
        size={16}
        heavy
        label="Mese precedente"
        onPress={() => move(-1)}
        disabled={month === '0001-01'}
      />
      <View style={s.flex}>
        <Text style={[s.name, { textAlign: 'center', color: c.ink }]}>{monthName(month)}</Text>
      </View>
      <IconButton
        round
        name="chevron.right"
        size={16}
        heavy
        label="Mese successivo"
        onPress={() => move(1)}
        disabled={month >= latest}
      />
    </View>
  );
}
function TimelineRow({ visit, global = false }: { visit: Visit; global?: boolean }) {
  const { people, day } = useShop();
  const client = people.get(visit.clientId)?.client;
  const c = usePalette(),
    nav = useNav();
  const large = useWindowDimensions().fontScale > 1.3;
  const detail = displayDay(visit.date, day);
  const title = global ? client?.name : detail;
  const desc = global ? [detail, visit.service].filter(Boolean).join(' · ') : visit.service || 'Visita';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Apre la visita per modificarla"
      onPress={() => nav.navigate('VisitForm', { clientId: visit.clientId, id: visit.id })}
      style={(state) => [
        s.row,
        s.line,
        { minHeight: 70, paddingVertical: 13, borderColor: c.line, gap: 9 },
        touch(state),
      ]}
    >
      <View style={[s.flex, { gap: 3 }]}>
        <Text style={[s.body, { fontWeight: '600', color: c.ink }]}>{title}</Text>
        <Text style={[s.sub, { color: c.secondary }]}>{desc}</Text>
        {!!visit.notes && (
          <Text style={[s.hint, { color: c.secondary }]} numberOfLines={global ? 1 : 3}>
            {visit.notes}
          </Text>
        )}
        {large && visit.cents !== null && (
          <Text style={[s.sub, { color: c.ink }]}>{money(visit.cents)}</Text>
        )}
      </View>
      {!large && visit.cents !== null && (
        <Text style={[s.sub, { color: c.ink, fontVariant: ['tabular-nums'] }]}>
          {money(visit.cents)}
        </Text>
      )}
      <Icon name="chevron.right" size={13} color={c.dim} heavy />
    </Pressable>
  );
}
export function Journal() {
  const { history, rows } = useShop();
  const c = usePalette(),
    nav = useNav();
  const control = useMonth();
  const { month, latest } = control;
  const list = useRef<FlatList<Visit>>(null);
  useScrollToTop(list);
  const { entries, priced, cents, clients } = useMemo(
    () => monthSummary(history, month),
    [history, month],
  );
  return (
    <Page>
      <FlatList
        ref={list}
        keyExtractor={(v) => String(v.id)}
        style={s.flex}
        data={entries}
        contentContainerStyle={[s.edge, !entries.length && { flexGrow: 1 }]}
        ListHeaderComponent={
          <View style={{ paddingTop: 14 }}>
            <View style={s.between}>
              <Title>Visite</Title>
              {month !== latest && <TextButton label="Mese attuale" onPress={control.reset} bold />}
            </View>
            <View style={{ marginTop: 14, marginBottom: 6 }}>
              <MonthRow control={control} />
            </View>
            <View style={{ gap: 4, paddingTop: 6, paddingBottom: 15 }}>
              <Text style={[s.name, { color: c.ink }]}>
                {visitsLabel(entries.length)} · {clientsLabel(clients)}
              </Text>
              {priced > 0 && (
                <Text style={[s.sub, { color: c.secondary }]}>
                  {money(cents)} su {visitsLabel(priced)} con importo
                </Text>
              )}
            </View>
            <Line />
          </View>
        }
        renderItem={({ item }) => <TimelineRow visit={item} global />}
        ListEmptyComponent={
          <Empty
            icon="calendar"
            title="Nessuna visita nel mese"
            body="Le visite compaiono qui in ordine di data, dalla più recente."
          />
        }
      />
      <View style={s.actionBar}>
        <Button
          label="Registra visita"
          icon="plus"
          onPress={() => (rows.length ? nav.navigate('Choose') : nav.navigate('PersonForm', {}))}
        />
      </View>
    </Page>
  );
}
export function Detail({ route, navigation }: PageProps<'Detail'>) {
  const { people } = useShop();
  const id = route.params.id;
  const person = people.get(id);
  const c = usePalette();
  const [index, setIndex] = useState(0);
  const control = useMonth();
  const insets = useSafeAreaInsets();
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TextButton label="Modifica" onPress={() => navigation.navigate('PersonForm', { id })} />
      ),
    });
  }, [navigation, id]);
  if (!person) return null;
  const { client, visits } = person;
  const entries = monthSummary(visits, index ? control.month : control.latest).entries;
  const shown = index ? entries : visits;
  const tel = client.phone.replace(/[^\d+]/g, '');
  return (
    <View style={s.flex}>
      <FlatList
        style={s.flex}
        contentContainerStyle={[s.edge, { paddingTop: 12, paddingBottom: 10 }]}
        data={shown}
        keyExtractor={(v) => String(v.id)}
        ListHeaderComponent={
          <View style={{ gap: 13 }}>
            <View>
              <Text
                accessibilityRole="header"
                style={{ fontSize: 32, letterSpacing: -0.8, fontWeight: '700', color: c.ink }}
              >
                {client.name}
              </Text>
              {!!client.phone && (
                <Pressable
                  disabled={!tel}
                  accessibilityRole="link"
                  accessibilityLabel={'Chiama ' + client.phone}
                  onPress={() =>
                    Linking.openURL('tel:' + tel).catch(() =>
                      notify('Chiamata non disponibile', 'Controlla il numero di telefono.'),
                    )
                  }
                  style={(state) => [s.row, { minHeight: 44, gap: 7 }, touch(state)]}
                >
                  <Icon name="phone.fill" color={c.secondary} size={15} />
                  <Text style={[s.body, { color: c.secondary }]}>{client.phone}</Text>
                </Pressable>
              )}
            </View>
            {!!client.notes && (
              <View style={[s.group, { backgroundColor: c.faint, paddingVertical: 14, gap: 6 }]}>
                <Text style={[s.tiny, { color: c.secondary }]}>Preferenze di taglio</Text>
                <Text selectable style={[s.body, { color: c.text, lineHeight: 23 }]}>
                  {client.notes}
                </Text>
              </View>
            )}
            <View style={[s.row, { paddingVertical: 5, gap: 0 }]}>
              {[
                [visits.length, 'Visite totali'],
                [entries.length, index ? 'Nel mese' : 'Questo mese'],
              ].map(([n, label], i) => (
                <View
                  key={i}
                  style={[
                    s.flex,
                    { borderLeftWidth: i ? 1 : 0, borderColor: c.line, paddingLeft: i ? 23 : 0, gap: 3 },
                  ]}
                >
                  <Text style={[s.sub, { color: c.secondary }]}>{label}</Text>
                  <Text
                    style={{
                      color: c.ink,
                      fontSize: 32,
                      fontWeight: '700',
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {n}
                  </Text>
                </View>
              ))}
            </View>
            {!!visits.length && (
              <Text style={[s.sub, { color: c.secondary }]}>
                Ultima visita il {exactDay(visits[0].date)}
              </Text>
            )}
            <Text style={[s.h2, { color: c.ink, marginTop: 9 }]}>Storico visite</Text>
            <Period
              index={index}
              change={(value) => {
                setIndex(value);
                control.reset();
              }}
            />
            {index === 1 && <MonthRow control={control} />}
          </View>
        }
        renderItem={({ item }) => <TimelineRow visit={item} />}
        ListEmptyComponent={
          <Empty
            icon="calendar"
            title={index ? 'Nessuna visita nel mese' : 'Nessuna visita'}
            body={
              index
                ? 'Puoi cambiare mese con le frecce.'
                : 'Registra una visita per iniziare lo storico.'
            }
          />
        }
      />
      <View style={[s.actionBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Button
          label="Registra visita"
          icon="plus"
          onPress={() => navigation.navigate('VisitForm', { clientId: id })}
        />
      </View>
    </View>
  );
}
