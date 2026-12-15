# AV Barber Shop su iPhone

[Apri AV Barber Shop](https://av-barber-rubrica.matteodomenici.chatgpt.site/)

L’app si usa dalla schermata Home, anche senza PC. Chiunque abbia il link può aprirla. Il link non contiene clienti o visite. Ogni installazione salva la propria rubrica sul dispositivo.

## Installazione

1. Apri il link con Safari sull’iPhone del barbiere, fuori dalla navigazione privata. Puoi anche inquadrare il codice QR con Fotocamera.
2. Tocca **Condividi** e scegli **Aggiungi alla schermata Home**. Se serve, apri prima il menu Altro.
3. Attiva **Apri come app web** se vedi questa opzione, poi tocca **Aggiungi**.
4. Con Internet ancora attivo, apri l’icona **AV Barber** dalla Home. In **Impostazioni** controlla che appaia **Pronta per l’uso offline**. Puoi ora usarla senza rete.

Segui anche le [istruzioni di Apple](https://support.apple.com/it-it/guide/iphone/iphea86e5236/ios) se la voce non è presente nel menu di Safari.

**Inserisci i clienti dalla stessa icona ogni volta.** Safari e l’app installata possono avere archivi separati. Se hai cominciato dal browser, esporta lì il backup e poi ripristinalo nell’app.

## Gestione giornaliera

- In **Clienti**, tocca **Nuovo cliente**, inserisci il nome e salva. La prima visita è preselezionata su oggi. Disattiva l’interruttore per salvare solo il contatto. Telefono, preferenze, servizio, importo e note sono facoltativi.
- Al suo ritorno, cerca il cliente per nome o telefono e tocca **+**. Controlla la data e tocca **Salva**. Se esiste già una visita lo stesso giorno, conferma solo se ha fatto due passaggi.
- Tocca il nome per leggere preferenze, ultima visita, totale e conteggio del mese. Usa **Per mese** e le frecce per consultare i mesi precedenti. Apri una visita per correggerla o eliminarla.
- La scheda **Visite** conta i passaggi in negozio e i clienti distinti. La somma include solo gli importi registrati. **Impostazioni** contiene anche i comandi di backup.

## Proteggere e spostare i dati

Il gestionale salva in IndexedDB sul dispositivo senza sincronizzare le schede con altri telefoni. Chi può accedere all’app sul dispositivo sbloccato può leggere la rubrica. Usa il blocco schermo dell’iPhone.

**Fai un backup regolarmente e sempre prima di rimuovere l’app, cancellare i dati del browser o cambiare iPhone.** Lo spazio del browser può essere liberato dal sistema. In Impostazioni tocca **Esporta backup** e conserva il file JSON in una posizione protetta. Se compare il foglio di condivisione puoi usare **Salva su File**. Il backup contiene i dati in chiaro. Una copia conservata solo sullo stesso telefono non protegge dallo smarrimento.

Per importare una copia scegli **Ripristina da file**. Controlla il numero di clienti e visite prima di confermare. Il ripristino sostituisce l’intero archivio locale e accetta backup AV Barber Shop fino a 25 MB. È compatibile con i file JSON della precedente versione iPhone.

## Progetto

Lo ZIP contiene il sito statico in `dist` e i sorgenti TypeScript in `source`. Non contiene l’archivio personale. Per ricompilare, entra in `source` con Node.js 22.18 o compatibile e usa `npm ci`, `npm run check`, `npm test` e `npm run build`. Il risultato sarà in `source/dist`. Il servizio offline richiede HTTPS o localhost. Un altro dominio usa un altro archivio.

