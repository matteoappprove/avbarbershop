export type Client = { id: number; name: string; phone: string; notes: string };
export type ClientInput = Omit<Client, 'id'>;

export type Visit = {
  id: number;
  clientId: number;
  /** Giorno sul calendario del salone, senza conversioni UTC. */
  date: string;
  service: string;
  cents: number | null;
  notes: string;
};
export type VisitInput = Omit<Visit, 'id'>;
export type Data = { clients: Client[]; visits: Visit[] };

const pad = (n: number) => String(n).padStart(2, '0');
const yearText = (year: number) => String(year).padStart(4, '0');

export function today(): string {
  const date = new Date();
  return `${yearText(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function shiftMonth(month: string, delta: number): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month.startsWith('0000') || !Number.isInteger(delta)) {
    throw new Error('Scegli un mese valido.');
  }
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 + delta;
  const year = Math.floor(index / 12);
  if (year < 1 || year > 9999) throw new Error('Il mese è fuori intervallo.');
  return `${yearText(year)}-${pad((index % 12) + 1)}`;
}

function isCalendarDay(date: string): boolean {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split('-').map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return year > 0 && day > 0 && day <= days[month - 1];
}

function checkPrice(cents: number | null): number | null {
  if (cents !== null && (!Number.isInteger(cents) || cents < 0 || cents > 99_999_999)) {
    throw new Error('Inserisci un importo tra 0 e 999999,99 €.');
  }
  return cents;
}

export function parsePrice(text: string): number | null {
  const value = text.trim();
  if (!value) return null;
  if (!/^(?:\d+|\d*[.,]\d{1,2})$/.test(value)) {
    throw new Error('Indica gli euro con al massimo due decimali, ad esempio 18,50.');
  }
  // Converti euro e centesimi separatamente per evitare arrotondamenti.
  const [euros, fraction = ''] = value.split(/[.,]/);
  return checkPrice(Number(euros) * 100 + Number(fraction.padEnd(2, '0')));
}

function checkedText(value: string, max: number, label: string): string {
  if (typeof value !== 'string' || value.includes('\0')) throw new Error(`${label} non valido.`);
  const clean = value.trim();
  if (clean.length > max) throw new Error(`${label} può contenere al massimo ${max} caratteri.`);
  return clean;
}

export function checkedId(id: number): number {
  if (!Number.isSafeInteger(id) || id < 1 || id >= Number.MAX_SAFE_INTEGER) {
    throw new Error('Identificativo non valido.');
  }
  return id;
}

export function normalizeClient(input: ClientInput): ClientInput {
  const name = checkedText(input.name, 100, 'Il nome');
  if (!name) throw new Error('Inserisci il nome del cliente.');
  return {
    name,
    phone: checkedText(input.phone, 40, 'Il numero di telefono'),
    notes: checkedText(input.notes, 2000, 'Il testo delle note'),
  };
}

export function normalizeVisitDetails(
  input: Omit<VisitInput, 'clientId'>,
): Omit<VisitInput, 'clientId'> {
  if (!isCalendarDay(input.date)) throw new Error('Scegli una data valida.');
  if (input.date > today()) throw new Error('La data della visita non può essere futura.');
  return {
    date: input.date,
    service: checkedText(input.service, 100, 'Il servizio'),
    cents: checkPrice(input.cents),
    notes: checkedText(input.notes, 2000, 'Il testo delle note'),
  };
}

export function normalizeVisit(input: VisitInput): VisitInput {
  return { clientId: checkedId(input.clientId), ...normalizeVisitDetails(input) };
}

const format = { app: 'av-barber-shop', version: 1 } as const;
const invalidFile = 'Il file non è un backup valido di AV Barber Shop.';

function requireFields(record: unknown, keys: string[]) {
  if (
    !record ||
    typeof record !== 'object' ||
    Array.isArray(record) ||
    Object.keys(record).length !== keys.length ||
    !keys.every((key) => Object.prototype.hasOwnProperty.call(record, key))
  ) {
    throw new Error(invalidFile);
  }
}

/** Valida l'intero archivio prima che il ripristino tocchi i dati locali. */
export function validateData(data: Data): Data {
  if (!data || !Array.isArray(data.clients) || !Array.isArray(data.visits)) {
    throw new Error(invalidFile);
  }
  const clientIds = new Set<number>();
  const visitIds = new Set<number>();
  const clients = data.clients.map((client) => {
    requireFields(client, ['id', 'name', 'phone', 'notes']);
    const id = checkedId(client.id);
    if (clientIds.has(id)) throw new Error('Nel backup ci sono clienti con lo stesso identificativo.');
    clientIds.add(id);
    return { id, ...normalizeClient(client) };
  });
  const visits = data.visits.map((visit) => {
    requireFields(visit, ['id', 'clientId', 'date', 'service', 'cents', 'notes']);
    const id = checkedId(visit.id);
    if (visitIds.has(id)) throw new Error('Nel backup ci sono visite con lo stesso identificativo.');
    visitIds.add(id);
    if (!clientIds.has(visit.clientId)) throw new Error('Nel backup manca il cliente di una visita.');
    return { id, ...normalizeVisit(visit) };
  });
  return { clients, visits };
}

export function serializeBackup(data: Data): string {
  return JSON.stringify({ ...format, ...validateData(data) });
}

export function parseBackup(text: string): Data {
  let file: Data & { app: string; version: number };
  try {
    file = JSON.parse(text.trim());
  } catch {
    throw new Error(invalidFile);
  }
  requireFields(file, ['app', 'version', 'clients', 'visits']);
  if (file.app !== format.app) throw new Error(invalidFile);
  if (file.version !== format.version) throw new Error('Questa versione del backup non è supportata.');
  return validateData(file);
}
