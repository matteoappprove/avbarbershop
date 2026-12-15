import React, { useContext, createContext, useState, useMemo, useEffect, useRef } from 'react';
import { AccessibilityInfo, AppState, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { type Data, today } from './model';
import { indexRecords } from './records';
import { readArchive, saveArchive, type Snapshot, type Store } from './store';
import { requestPersistence } from './offline';
import { Empty, s, usePalette, TextButton } from './ui';

export type Routes = {
  Home: undefined;
  Detail: { id: number };
  PersonForm: { id?: number; name?: string; phone?: string };
  VisitForm: { clientId: number; id?: number };
  Choose: undefined;
  Order: undefined;
};
export type PageProps<K extends keyof Routes> = NativeStackScreenProps<Routes, K>;
export const useNav = () => useNavigation<NativeStackNavigationProp<Routes>>();
type Value = ReturnType<typeof indexRecords> & {
  data: Data;
  day: string;
  commit: (write: (store: Store) => unknown, message: string) => Promise<void>;
  order: number;
  setOrder: (index: number) => void;
  query: string;
  setQuery: (query: string) => void;
};
const Context = createContext<Value | null>(null);
export const useShop = () => useContext(Context)!;
export function problem(error: unknown) {
  return error instanceof Error ? error.message : 'Riprova tra poco.';
}
export function Archive({ children }: { children: React.ReactNode }) {
  const c = usePalette();
  const [session, setSession] = useState<Snapshot>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [day, setDay] = useState(today);
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState(0);
  const [toast, setToast] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const records = useMemo(() => (session ? indexRecords(session.data) : undefined), [session]);
  useEffect(() => {
    let active = true;
    setError('');
    readArchive()
      .then((data) => {
        if (active) setSession(data);
      })
      .catch((e) => {
        if (active) setError(problem(e));
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  useEffect(() => {
    const refresh = () => setDay(today());
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const check = setInterval(refresh, 20000);
    return () => {
      sub.remove();
      clearInterval(check);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  if (!session || !records)
    return (
      <View style={[s.flex, s.edge, { backgroundColor: c.bg }]}>
        {error ? (
          <Empty
            icon="exclamationmark.triangle"
            title="Archivio non disponibile"
            body={error}
            action={<TextButton label="Riprova" onPress={() => setAttempt((n) => n + 1)} />}
          />
        ) : (
          <View style={[s.flex, s.center]}>
            <Text style={[s.body, { color: c.secondary }]}>Apertura rubrica…</Text>
          </View>
        )}
      </View>
    );
  const { data } = session;
  async function commit(write: (store: Store) => unknown, message: string) {
    const saved = await saveArchive(session!, write);
    setSession(saved);
    if (saved.revision === 1) void requestPersistence();
    setDay(today());
    if (timer.current) clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(''), 2350);
    AccessibilityInfo.announceForAccessibility?.(message);
  }
  return (
    <Context.Provider value={{ data, ...records, day, commit, order, setOrder, query, setQuery }}>
      {children}
      {!!toast && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 65,
            alignSelf: 'center',
            maxWidth: '92%',
            borderRadius: 22,
            backgroundColor: c.ink,
            paddingHorizontal: 18,
            paddingVertical: 11,
          }}
        >
          <Text accessibilityLiveRegion="polite" style={[s.sub, { fontWeight: '600', color: c.bg }]}>
            {toast}
          </Text>
        </View>
      )}
    </Context.Provider>
  );
}
