import {
  type Data,
  type ClientInput,
  type VisitInput,
  checkedId,
  normalizeClient,
  normalizeVisit,
  validateData,
} from './model';

export type Snapshot = { data: Data; revision: number; lastClient: number; lastVisit: number };
export interface Store {
  saveClient(input: ClientInput, id?: number, first?: Omit<VisitInput, 'clientId'>): void;
  saveVisit(input: VisitInput, id?: number): void;
  deleteClient(id: number): void;
  deleteVisit(id: number): void;
  restore(data: Data): void;
}

const unavailable =
  'Impossibile aprire la rubrica. Controlla che il browser consenta di salvare dati sul dispositivo e riprova.';
const failed = 'Salvataggio non riuscito. Controlla lo spazio disponibile e riprova.';
const stale =
  'La rubrica è cambiata in un’altra finestra. Ricarica l’app per vedere le modifiche prima di riprovare.';
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error(unavailable));
      return;
    }
    const req = indexedDB.open('av-barber-shop', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('clients', { keyPath: 'id' });
      db.createObjectStore('visits', { keyPath: 'id' }).createIndex('customer', 'clientId');
      db.createObjectStore('system');
    };
    req.onblocked = () => reject(new Error('Chiudi le altre finestre di AV Barber Shop e riprova.'));
    req.onerror = () => reject(new Error(unavailable));
    req.onsuccess = () => {
      req.result.onversionchange = () => req.result.close();
      resolve(req.result);
    };
  });
}
type Meta = Omit<Snapshot, 'data'>;
function metadata(value?: Meta): Meta {
  return value ?? { revision: 0, lastVisit: 0, lastClient: 0 };
}
const tables = ['clients', 'visits', 'system'];
export async function readArchive(): Promise<Snapshot> {
  const db = await database();
  try {
    return await new Promise<Snapshot>((resolve, reject) => {
      const tx = db.transaction(tables, 'readonly');
      const meta = tx.objectStore('system').get('meta');
      const people = tx.objectStore('clients').getAll();
      const visits = tx.objectStore('visits').getAll();
      tx.oncomplete = () =>
        resolve({ ...metadata(meta.result), data: { clients: people.result, visits: visits.result } });
      tx.onabort = () => reject(new Error(unavailable));
    });
  } finally {
    db.close();
  }
}

// La revisione e le due tabelle cambiano insieme. Un secondo pannello non può
// riscrivere, per errore, dati che sono già stati modificati nel frattempo.
export async function saveArchive(
  current: Snapshot,
  write: (store: Store) => unknown,
): Promise<Snapshot> {
  const db = await database();
  try {
    return await new Promise<Snapshot>((resolve, reject) => {
      const tx = db.transaction(tables, 'readwrite');
      const people = tx.objectStore('clients'),
        visits = tx.objectStore('visits'),
        system = tx.objectStore('system');
      let problem: unknown;
      let next: Snapshot;
      tx.oncomplete = () => resolve(next);
      tx.onabort = () => reject(problem ?? new Error(failed));
      const req = system.get('meta');
      req.onsuccess = () => {
        try {
          const meta = metadata(req.result);
          if (meta.revision !== current.revision) throw new Error(stale);
          let clients = current.data.clients.slice(),
            entries = current.data.visits.slice();
          const requireId = (rows: { id: number }[], id: number) => {
            if (!rows.some((row) => row.id === id))
              throw new Error('La scheda richiesta non è più disponibile.');
          };
          const saveVisit: Store['saveVisit'] = (input, id) => {
            const data = normalizeVisit(input);
            requireId(clients, data.clientId);
            if (id !== undefined) requireId(entries, id);
            const record = { ...data, id: id ?? checkedId(++meta.lastVisit) };
            visits.put(record);
            entries = [record, ...entries.filter((v) => v.id !== record.id)];
          };
          write({
            saveClient(input, id, first) {
              const data = normalizeClient(input);
              if (id !== undefined) requireId(clients, id);
              const record = { ...data, id: id ?? checkedId(++meta.lastClient) };
              people.put(record);
              clients = [record, ...clients.filter((c) => c.id !== record.id)];
              if (first) saveVisit({ ...first, clientId: record.id });
            },
            saveVisit,
            deleteClient(id) {
              requireId(clients, id);
              for (const visit of entries) if (visit.clientId === id) visits.delete(visit.id);
              entries = entries.filter((v) => v.clientId !== id);
              people.delete(id);
              clients = clients.filter((c) => c.id !== id);
            },
            deleteVisit(id) {
              requireId(entries, id);
              visits.delete(id);
              entries = entries.filter((v) => v.id !== id);
            },
            restore(data) {
              const restored = validateData(data);
              clients = restored.clients;
              entries = restored.visits;
              people.clear();
              visits.clear();
              for (const c of clients) {
                people.add(c);
                meta.lastClient = Math.max(meta.lastClient, c.id);
              }
              for (const v of entries) {
                visits.add(v);
                meta.lastVisit = Math.max(meta.lastVisit, v.id);
              }
            },
          });
          meta.revision++;
          system.put(meta, 'meta');
          next = { ...meta, data: { clients, visits: entries } };
        } catch (e) {
          problem = e instanceof DOMException ? new Error(failed) : e;
          tx.abort();
        }
      };
    });
  } finally {
    db.close();
  }
}
