import type { Client, Data, Visit } from './model';

const months = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
];
const short = (date: string) => months[Number(date.slice(5, 7)) - 1].slice(0, 3);
export const count = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many);
export const visitsLabel = (n: number) => count(n, 'visita', 'visite');
export const clientsLabel = (n: number) => count(n, 'cliente', 'clienti');
export const money = (cents: number) => (cents / 100).toFixed(2).replace('.', ',') + ' €';
export const toDay = (d: Date) =>
  [
    String(d.getFullYear()).padStart(4, '0'),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
export const asDate = (day: string) => new Date(day + 'T12:00:00');
export function monthName(month: string) {
  const m = months[Number(month.slice(5, 7)) - 1];
  return m.charAt(0).toUpperCase() + m.slice(1) + ' ' + month.slice(0, 4);
}
export function displayDay(day: string, today: string) {
  if (day === today) return 'Oggi';
  const d = asDate(today);
  d.setDate(d.getDate() - 1);
  if (day === toDay(d)) return 'Ieri';
  return (
    Number(day.slice(-2)) +
    ' ' +
    short(day) +
    (today.slice(0, 4) === day.slice(0, 4) ? '' : ' ' + day.slice(0, 4))
  );
}
export function exactDay(day: string) {
  return Number(day.slice(-2)) + ' ' + short(day) + ' ' + day.slice(0, 4);
}
export const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
const digits = (s: string) => s.replace(/\D/g, '');
export function matches(c: Client, query: string) {
  const name = fold(c.name);
  const number = digits(query);
  return (
    fold(query)
      .split(' ')
      .every((part) => name.includes(part)) ||
    (!!number && !/[a-z]/i.test(fold(query)) && digits(c.phone).includes(number))
  );
}
export function duplicated(a: Pick<Client, 'name' | 'phone'>, b: Client) {
  return (
    fold(a.name) === fold(b.name) || (digits(a.phone).length >= 5 && digits(a.phone) === digits(b.phone))
  );
}
export const orderNames = ['Ultima visita', 'Nome (A–Z)', 'Più visite', 'Aggiunti di recente'] as const;
export type Row = { client: Client; visits: Visit[]; sameName: boolean };
export function indexRecords(data: Data) {
  const people = new Map<number, Row>();
  const names = new Map<string, number>();
  for (const client of data.clients) {
    const n = fold(client.name);
    names.set(n, (names.get(n) ?? 0) + 1);
    people.set(client.id, { client, visits: [], sameName: false });
  }
  const history = data.visits.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  for (const visit of history) people.get(visit.clientId)?.visits.push(visit);
  const rows = [...people.values()];
  for (const row of rows) row.sameName = names.get(fold(row.client.name))! > 1;
  return { people, rows, history };
}
export function clientList(rows: Row[], query: string, order: number) {
  const filtered = rows.filter((r) => matches(r.client, query));
  const recent = (a: Row, b: Row) =>
    (b.visits[0]?.date ?? '').localeCompare(a.visits[0]?.date ?? '') ||
    (b.visits[0]?.id ?? 0) - (a.visits[0]?.id ?? 0) ||
    b.client.id - a.client.id;
  return filtered.sort((a, b) => {
    switch (order) {
      case 1:
        return fold(a.client.name).localeCompare(fold(b.client.name), 'it') || recent(a, b);
      case 2:
        return b.visits.length - a.visits.length || recent(a, b);
      case 3:
        return b.client.id - a.client.id;
      default:
        return recent(a, b);
    }
  });
}
export function monthSummary(visits: Visit[], month: string) {
  const entries = visits.filter((v) => v.date.startsWith(month + '-'));
  let cents = 0,
    priced = 0;
  entries.forEach((v) => {
    if (v.cents !== null) {
      cents += v.cents;
      priced++;
    }
  });
  return { entries, cents, priced, clients: new Set(entries.map((v) => v.clientId)).size };
}
