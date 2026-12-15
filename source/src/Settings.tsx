import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { installed, useOffline, enableOffline } from './offline';
import { ask, exportFile, importFile, notify } from './device';
import { parseBackup, serializeBackup } from './model';
import { clientsLabel, visitsLabel } from './records';
import { problem, useShop } from './state';
import { Brand, Line, Page, RowAction, s, Title, TextButton, usePalette } from './ui';

export function Settings() {
  const { data, commit, setQuery } = useShop();
  const c = usePalette();
  const offline = useOffline();
  const [busy, setBusy] = useState(false);
  async function backup(read: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      if (!read) {
        await exportFile(serializeBackup(data));
        return;
      }
      const text = await importFile();
      if (text === null) return;
      const next = parseBackup(text);
      const summary = clientsLabel(next.clients.length) + ' e ' + visitsLabel(next.visits.length);
      const replace = data.clients.length > 0;
      const message =
        'Il file contiene ' +
        summary +
        '.' +
        (replace ? ' Sostituirà tutti i dati attuali. Salva prima una copia se vuoi conservarli.' : '');
      if (await ask('Ripristinare il backup?', message, 'Ripristina', replace)) {
        await commit((store) => store.restore(next), 'Backup ripristinato');
        setQuery('');
      }
    } catch (error) {
      notify(read ? 'Ripristino non riuscito' : 'Esportazione non riuscita', problem(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page>
      <ScrollView
        style={s.flex}
        contentContainerStyle={[s.edge, { paddingTop: 14, paddingBottom: 28, gap: 20 }]}
      >
        <Title>Impostazioni</Title>
        <View style={{ gap: 9 }}>
          <Brand />
          <Text style={[s.name, { color: c.ink }]}>Archivio locale</Text>
          <Text style={[s.body, { color: c.text }]}>
            {clientsLabel(data.clients.length)} · {visitsLabel(data.visits.length)}
          </Text>
          <Text style={[s.hint, { color: c.secondary }]}>
            I dati restano su questo dispositivo. Chi apre il link da un altro telefono ha una rubrica
            separata.
          </Text>
          <Text accessibilityLiveRegion="polite" style={[s.sub, { color: c.ink, fontWeight: '600' }]}>
            {offline === 'ready'
              ? 'Pronta per l’uso offline'
              : offline === 'loading'
                ? 'Preparazione per l’uso offline…'
                : 'Uso offline non disponibile'}
          </Text>
          {offline === 'error' && (
            <TextButton label="Riprova con la connessione attiva" onPress={() => void enableOffline()} />
          )}
        </View>
        <View style={{ gap: 10 }}>
          <Text style={[s.name, { color: c.ink }]}>Backup</Text>
          <View style={[s.group, { backgroundColor: c.faint }]}>
            <RowAction
              title="Esporta backup"
              name="square.and.arrow.up"
              onPress={() => backup(false)}
              disabled={busy}
            />
            <Line />
            <RowAction
              title="Ripristina da file"
              name="arrow.down.doc"
              onPress={() => backup(true)}
              disabled={busy}
            />
          </View>
          <Text style={[s.hint, { color: c.secondary }]}>
            Salva una copia regolarmente e prima di cancellare i dati del browser, rimuovere l’app o
            cambiare telefono. Il file JSON contiene i dati dei clienti in chiaro. Conservalo in un luogo
            protetto.
          </Text>
        </View>
        {!installed() && (
          <View style={{ gap: 8 }}>
            <Text style={[s.name, { color: c.ink }]}>Installa su iPhone</Text>
            <Text style={[s.hint, { color: c.secondary }]}>
              Apri il link in Safari. Tocca Condividi, poi Aggiungi alla schermata Home. Attiva Apri come
              app web e tocca Aggiungi. Apri l’icona con la connessione attiva la prima volta.
            </Text>
            <Text style={[s.hint, { color: c.secondary }]}>
              Safari e l’app sulla Home possono avere archivi separati. Per spostare i clienti, esporta
              un backup qui e ripristinalo dall’icona AV.
            </Text>
          </View>
        )}
        <View style={{ gap: 8 }}>
          <Text style={[s.name, { color: c.ink }]}>Come registrare una visita</Text>
          <Text style={[s.hint, { color: c.secondary }]}>
            In Clienti, tocca il + accanto al nome e poi Salva. Per correggere una visita, aprila dallo
            storico del cliente o dalla sezione Visite.
          </Text>
        </View>
        <Text style={[s.tiny, { color: c.secondary }]}>AV Barber Shop · 1.0</Text>
      </ScrollView>
    </Page>
  );
}
