import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  indexRecords,
  clientList,
  displayDay,
  exactDay,
  monthName,
  monthSummary,
  duplicated,
  money,
  visitsLabel,
} from '../src/records';
import type { Data } from '../src/model';

const data: Data = {
  clients: [
    { id: 1, name: 'Nicolò De Luca', phone: '+39 123 000 000', notes: '' },
    { id: 2, name: 'Davide Neri', phone: '', notes: '' },
    { id: 3, name: 'NICOLÒ DE LUCA', phone: '', notes: '' },
  ],
  visits: [
    { id: 3, clientId: 1, date: '2025-01-03', cents: 1700, service: '', notes: '' },
    { id: 1, clientId: 1, date: '2024-12-31', cents: 2600, service: '', notes: '' },
    { id: 4, clientId: 2, date: '2025-01-03', cents: 0, service: '', notes: '' },
    { id: 2, clientId: 1, date: '2025-01-02', cents: null, service: '', notes: '' },
  ],
};
test('ogni visita incrementa solo la scheda corretta e cade nel mese locale', () => {
  const { people, history } = indexRecords(data);
  const mine = people.get(1)!.visits;
  assert.equal(mine.length, 3);
  assert.equal(monthSummary(mine, '2024-12').entries.length, 1);
  assert.equal(monthSummary(mine, '2025-01').entries.length, 2);
  assert.equal(monthSummary(people.get(3)!.visits, '2025-01').entries.length, 0);
  assert.equal(monthSummary(history, '2025-01').clients, 2);
  assert.equal(monthSummary(history, '2025-02').entries.length, 0);
});
test('importi facoltativi e zero restano distinti', () => {
  const { cents, priced, entries } = monthSummary(data.visits, '2025-01');
  assert.equal(cents, 1700);
  assert.equal(priced, 2);
  assert.equal(entries.length, 3);
  assert.equal(money(cents), '17,00 €');
  assert.equal(visitsLabel(0), '0 visite');
  assert.equal(visitsLabel(1), '1 visita');
});
test('ricerca con accenti, cognome, spazi nel numero e omonimi', () => {
  const { rows } = indexRecords(data);
  assert.equal(clientList(rows, 'luca nicolo', 1).length, 2);
  assert.equal(clientList(rows, '1230', 0)[0].client.id, 1);
  assert.equal(clientList(rows, '1230', 0)[0].sameName, true);
  assert(duplicated({ name: 'Nome', phone: '+39123000000' }, data.clients[0]));
  assert(!duplicated({ name: 'Nome', phone: '' }, data.clients[2]));
});
test('ordina per ultima visita, nome, frequenza, aggiunta', () => {
  const { rows } = indexRecords(data);
  assert.deepEqual(
    clientList(rows, '', 0).map((r) => r.client.id),
    [2, 1, 3],
  );
  assert.equal(clientList(rows, '', 1)[0].client.id, 2);
  assert.equal(clientList(rows, '', 2)[0].client.id, 1);
  assert.equal(clientList(rows, '', 3)[0].client.id, 3);
});
test('etichette di data al cambio d’anno', () => {
  assert.equal(displayDay('2024-12-31', '2025-01-01'), 'Ieri');
  assert.equal(displayDay('2024-12-30', '2025-01-01'), '30 dic 2024');
  assert.equal(displayDay('2025-01-01', '2025-01-01'), 'Oggi');
  assert.equal(monthName('2025-01'), 'Gennaio 2025');
  assert.equal(exactDay('2024-02-29'), '29 feb 2024');
});
