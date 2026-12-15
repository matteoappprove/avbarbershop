import React, { useLayoutEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import { ask, CalendarInput, Icon, notify, Toggle } from './device';
import { type Visit, parsePrice, today, type VisitInput } from './model';
import { duplicated, exactDay, visitsLabel } from './records';
import { type PageProps, problem, useNav, useShop } from './state';
import { Field, Line, RowAction, s, TextButton, touch, usePalette } from './ui';

function visitDraft(visit?: Visit) {
  return {
    date: visit?.date ?? today(),
    service: visit?.service ?? '',
    price: visit?.cents == null ? '' : (visit.cents / 100).toFixed(2).replace('.', ','),
    notes: visit?.notes ?? '',
  };
}
type Draft = ReturnType<typeof visitDraft>;
function payload(draft: Draft): Omit<VisitInput, 'clientId'> {
  return {
    date: draft.date,
    service: draft.service.trim(),
    cents: parsePrice(draft.price),
    notes: draft.notes.trim(),
  };
}
function Form({
  children,
  dirty,
  save,
  remove,
  enabled = true,
}: {
  children: React.ReactNode;
  dirty: boolean;
  enabled?: boolean;
  save: () => Promise<boolean>;
  remove?: { label: string; run: () => Promise<boolean>; depth: number };
}) {
  const navigation = useNav(),
    c = usePalette();
  const finished = useRef(false),
    busy = useRef(false);
  usePreventRemove(dirty, async ({ data }) => {
    if (
      finished.current ||
      (await ask(
        'Abbandonare le modifiche?',
        'I dati che hai inserito non verranno salvati.',
        'Abbandona',
        true,
      ))
    ) {
      navigation.dispatch(data.action);
    }
  });
  async function submit(action: () => Promise<boolean>, depth = 1) {
    if (finished.current || busy.current) return;
    busy.current = true;
    try {
      if (await action()) {
        finished.current = true;
        Keyboard.dismiss();
        navigation.pop(depth);
      }
    } catch (error) {
      notify('Operazione non riuscita', problem(error));
    } finally {
      busy.current = false;
    }
  }
  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => <TextButton label="Annulla" onPress={() => navigation.goBack()} />,
      headerRight: () => (
        <TextButton label="Salva" bold disabled={!enabled} onPress={() => submit(save)} />
      ),
    });
  }, [save, enabled, navigation]);
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[s.edge, { gap: 19, paddingTop: 19, paddingBottom: 56 }]}
    >
      {children}
      {remove && (
        <View style={{ marginTop: 8 }}>
          <Line />
          <RowAction
            title={remove.label}
            name="trash"
            danger
            onPress={() => submit(remove.run, remove.depth)}
          />
        </View>
      )}
      {!enabled && (
        <Text style={[s.hint, { color: c.secondary }]}>Per salvare basta inserire il nome.</Text>
      )}
    </ScrollView>
  );
}
function VisitFields({
  value,
  change,
  duplicate,
}: {
  value: Draft;
  change: (v: Draft) => void;
  duplicate: boolean;
}) {
  const c = usePalette();
  return (
    <>
      <View style={[s.between, { flexWrap: 'wrap', minHeight: 44 }]}>
        <Text style={[s.body, { fontWeight: '600', color: c.ink }]}>Data visita</Text>
        <CalendarInput day={value.date} onChange={(date) => change({ ...value, date })} />
      </View>
      {duplicate && (
        <Text style={[s.hint, { color: c.secondary }]}>
          C’è già una visita per questa data. Puoi registrare un altro passaggio.
        </Text>
      )}
      <View style={{ gap: 4 }}>
        <Field
          label="Servizio"
          placeholder="Facoltativo"
          value={value.service}
          maxLength={100}
          onChangeText={(service) => change({ ...value, service })}
          returnKeyType="done"
        />
        <View style={[s.wrap, { gap: 6 }]}>
          {['Taglio', 'Barba', 'Taglio e barba'].map((service) => {
            const selected = service === value.service;
            return (
              <Pressable
                key={service}
                onPress={() => {
                  Keyboard.dismiss();
                  change({ ...value, service: selected ? '' : service });
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={(state) => [{ minHeight: 44, justifyContent: 'center' }, touch(state)]}
              >
                <Text
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 8,
                    fontSize: 15,
                    borderRadius: 12,
                    overflow: 'hidden',
                    backgroundColor: selected ? c.ink : c.faint,
                    color: selected ? c.bg : c.ink,
                    fontWeight: '500',
                  }}
                >
                  {service}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Field
        label="Importo (€)"
        placeholder="Facoltativo"
        keyboardType="decimal-pad"
        maxLength={14}
        value={value.price}
        onChangeText={(price) => change({ ...value, price })}
      />
      <Field
        label="Note sulla visita"
        placeholder="Facoltative"
        multiline
        value={value.notes}
        maxLength={2000}
        onChangeText={(notes) => change({ ...value, notes })}
      />
    </>
  );
}
export function PersonForm({ route }: PageProps<'PersonForm'>) {
  const { id } = route.params;
  const { people, commit, data, setQuery } = useShop();
  const current = id ? people.get(id) : undefined;
  const c = usePalette();
  const [initial] = useState(() => ({
    name: current?.client.name ?? route.params.name ?? '',
    phone: current?.client.phone ?? route.params.phone ?? '',
    notes: current?.client.notes ?? '',
    first: !id,
    visit: visitDraft(),
  }));
  const [value, setValue] = useState(initial);
  const { name, phone, notes, first, visit } = value;
  const match = data.clients.find((item) => item.id !== id && duplicated(value, item));
  async function save() {
    const firstVisit = first ? payload(visit) : undefined;
    if (
      match &&
      !(await ask(
        'Possibile doppione',
        'In rubrica c’è già ' +
          match.name +
          (match.phone ? ' (' + match.phone + ')' : '') +
          '. Vuoi continuare comunque?',
        'Salva',
      ))
    )
      return false;
    await commit(
      (store) => store.saveClient({ name, phone, notes }, id, firstVisit),
      id ? 'Scheda aggiornata' : first ? 'Cliente e visita salvati' : 'Cliente salvato',
    );
    if (!id) setQuery('');
    return true;
  }
  const remove =
    id && current
      ? {
          label: 'Elimina cliente',
          depth: 2,
          run: async () => {
            if (
              !(await ask(
                'Eliminare ' + current.client.name + '?',
                'Verrà eliminata la scheda' +
                  (current.visits.length ? ' con ' + visitsLabel(current.visits.length) : '') +
                  '. Non potrai annullare l’operazione.',
                'Elimina',
                true,
              ))
            )
              return false;
            await commit((store) => store.deleteClient(id), 'Cliente eliminato');
            return true;
          },
        }
      : undefined;
  return (
    <Form
      dirty={JSON.stringify(initial) !== JSON.stringify(value)}
      enabled={!!name.trim()}
      save={save}
      remove={remove}
    >
      <Field
        label="Nome"
        placeholder="Nome e cognome"
        value={name}
        onChangeText={(name) => setValue({ ...value, name })}
        autoCorrect={false}
        autoFocus={!id && !name}
        maxLength={100}
        returnKeyType="done"
        autoCapitalize="words"
      />
      {!id && (
        <View style={[s.between, { minHeight: 44 }]}>
          <View style={[s.flex, { gap: 3 }]}>
            <Text style={[s.body, { fontWeight: '600', color: c.ink }]}>Registra la prima visita</Text>
            <Text style={[s.hint, { color: c.secondary }]}>
              {first ? (visit.date === today() ? 'Oggi' : exactDay(visit.date)) : 'Solo scheda cliente'}
            </Text>
          </View>
          <Toggle
            label="Registra la prima visita"
            value={first}
            change={(first) => setValue({ ...value, first })}
          />
        </View>
      )}
      {match && (
        <Text style={[s.hint, { color: c.secondary }]}>
          Controlla se si tratta di {match.name}, già in rubrica.
        </Text>
      )}
      <Field
        label="Telefono"
        placeholder="Facoltativo"
        keyboardType="phone-pad"
        value={phone}
        maxLength={40}
        onChangeText={(phone) => setValue({ ...value, phone })}
      />
      <Field
        label="Preferenze di taglio"
        placeholder="Facoltative"
        multiline
        maxLength={2000}
        value={notes}
        onChangeText={(notes) => setValue({ ...value, notes })}
      />
      {!id && first && (
        <>
          <Line />
          <VisitFields
            value={visit}
            change={(visit) => setValue({ ...value, visit })}
            duplicate={false}
          />
        </>
      )}
    </Form>
  );
}
export function VisitForm({ route }: PageProps<'VisitForm'>) {
  const { id, clientId } = route.params;
  const c = usePalette();
  const { people, commit } = useShop();
  const person = people.get(clientId);
  const current = person?.visits.find((v) => v.id === id);
  const [initial] = useState(() => visitDraft(current));
  const [value, setValue] = useState(initial);
  if (!person) return null;
  const { client, visits } = person;
  const dup = visits.some((v) => v.id !== id && v.date === value.date) && value.date !== current?.date;
  async function save() {
    const record = payload(value);
    if (
      dup &&
      !(await ask(
        'Altra visita lo stesso giorno?',
        client.name + ' ha già una visita il ' + exactDay(value.date) + '. Confermi un altro passaggio?',
        'Conferma',
      ))
    )
      return false;
    await commit(
      (store) => store.saveVisit({ ...record, clientId }, id),
      id ? 'Visita aggiornata' : 'Visita registrata',
    );
    return true;
  }
  const remove =
    id && current
      ? {
          label: 'Elimina visita',
          depth: 1,
          run: async () => {
            if (
              !(await ask(
                'Eliminare la visita?',
                'Verrà rimossa la visita di ' + client.name + ' del ' + exactDay(current.date) + '.',
                'Elimina',
                true,
              ))
            )
              return false;
            await commit((store) => store.deleteVisit(id), 'Visita eliminata');
            return true;
          },
        }
      : undefined;
  return (
    <Form dirty={JSON.stringify(initial) !== JSON.stringify(value)} save={save} remove={remove}>
      <View style={{ gap: 7 }}>
        <Text style={[s.h2, { color: c.ink }]}>{client.name}</Text>
        {!!client.notes && (
          <View style={[s.row, { gap: 8, alignItems: 'flex-start' }]}>
            <Icon name="scissors" size={17} color={c.secondary} />
            <Text style={[s.flex, s.hint, { color: c.secondary }]} numberOfLines={4}>
              {client.notes}
            </Text>
          </View>
        )}
      </View>
      <Line />
      <VisitFields value={value} change={setValue} duplicate={dup} />
    </Form>
  );
}
