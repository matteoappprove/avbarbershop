/*
THESIS: La rubrica è la schermata di lavoro. Ogni cliente porta al proprio storico e alla registrazione immediata.
OWN-WORLD: Bianco e nero, marchio AV in filigrana vettoriale, righe sottili, dischi grigi, controlli iOS.
STORY: Cerca un nome o crealo, registra la visita, ritrova il totale e il mese nella scheda.
FIRST VIEWPORT: Marchio e ordinamento in testa, titolo grande, riepilogo, ricerca, cinque righe con più. In basso azione nera e tre sezioni.
FORM: Essenziale, centro della tavola approvata. Direzione 1, 8dda9dac.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
*/
import React from 'react';
import { Platform, StatusBar, useColorScheme } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  SafeAreaProvider,
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Customers, ChooseClient, Order } from './src/Directory';
import { Detail, Journal } from './src/History';
import { PersonForm, VisitForm } from './src/Forms';
import { Settings } from './src/Settings';
import { Archive, type Routes } from './src/state';
import { TextButton, usePalette } from './src/ui';
import { Icon } from './src/device';

const Stack = createNativeStackNavigator<Routes>();
const Tab = createBottomTabNavigator<{
  Clienti: undefined;
  Visite: undefined;
  Impostazioni: undefined;
}>();
function Home() {
  const c = usePalette();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarLabelPosition: 'below-icon',
        tabBarActiveTintColor: c.ink,
        tabBarInactiveTintColor: c.secondary,
        tabBarStyle: {
          backgroundColor: c.bg,
          borderTopColor: c.line,
          height: 67 + bottom,
          paddingTop: 1,
          paddingBottom: bottom + 4,
        },
        tabBarLabelStyle: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
        tabBarIcon: ({ color, focused }) => (
          <Icon
            size={23}
            name={
              route.name === 'Clienti'
                ? focused
                  ? 'person.2.fill'
                  : 'person.2'
                : route.name === 'Visite'
                  ? 'calendar'
                  : focused
                    ? 'gearshape.fill'
                    : 'gearshape'
            }
            color={color}
            heavy={focused && route.name === 'Visite'}
          />
        ),
      })}
    >
      <Tab.Screen name="Clienti" component={Customers} />
      <Tab.Screen name="Visite" component={Journal} />
      <Tab.Screen name="Impostazioni" component={Settings} />
    </Tab.Navigator>
  );
}

export default function App() {
  const dark = useColorScheme() === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const c = usePalette();
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <Archive>
        <NavigationContainer
          theme={{
            ...base,
            colors: {
              ...base.colors,
              text: c.ink,
              card: c.bg,
              background: c.bg,
              primary: c.ink,
              border: c.line,
            },
          }}
        >
          <Stack.Navigator
            screenOptions={{
              headerBackButtonDisplayMode: 'minimal',
              headerShadowVisible: false,
              headerTintColor: c.ink,
              headerTitleAlign: 'center',
              headerStyle: { backgroundColor: c.bg },
              contentStyle: { backgroundColor: c.bg },
            }}
          >
            <Stack.Screen name="Home" component={Home} options={{ headerShown: false }} />
            <Stack.Screen name="Detail" component={Detail} options={{ title: 'Scheda cliente' }} />
            <Stack.Group
              screenOptions={{
                presentation: 'modal',
                headerBackVisible: false,
                headerBackButtonMenuEnabled: false,
              }}
            >
              <Stack.Screen
                name="PersonForm"
                component={PersonForm}
                options={({ route }) => ({
                  title: route.params.id ? 'Modifica cliente' : 'Nuovo cliente',
                })}
              />
              <Stack.Screen
                name="VisitForm"
                component={VisitForm}
                options={({ route }) => ({
                  title: route.params.id ? 'Modifica visita' : 'Nuova visita',
                })}
              />
              <Stack.Screen
                name="Choose"
                component={ChooseClient}
                options={({ navigation }) => ({
                  title: 'Scegli cliente',
                  headerLeft: () => <TextButton label="Annulla" onPress={() => navigation.goBack()} />,
                })}
              />
              <Stack.Screen
                name="Order"
                component={Order}
                options={({ navigation }) => ({
                  title: 'Ordina per',
                  presentation: Platform.OS === 'ios' ? 'formSheet' : 'modal',
                  sheetGrabberVisible: true,
                  sheetAllowedDetents: [0.5, 1],
                  headerRight: () => <TextButton label="Fine" onPress={() => navigation.goBack()} />,
                })}
              />
            </Stack.Group>
          </Stack.Navigator>
        </NavigationContainer>
      </Archive>
    </SafeAreaProvider>
  );
}
