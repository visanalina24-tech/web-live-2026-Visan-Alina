# Specificația exercițiului — Dispatcher de cereri corelate

## Unitatea

Unitatea 12 — Comunicare în timp real și lucru asincron

## Obiectiv de învățare

Implementează un dispatcher care întoarce o promisiune pentru fiecare cerere trimisă și o finalizează din răspunsul corespunzător. Tratează erorile, timeout-ul, anularea, închiderea conexiunii și oprirea fără să lași cereri sau ascultători activi.

## De ce există acest exercițiu

Când răspunsurile asincrone sosesc pe un canal partajat, împrăștierea mapărilor `requestId` și a listener-elor prin UI creează scurgeri și curse. Un dispatcher mic face proprietatea și semantica terminală testabile independent.

## Cunoștințe preliminare

- Promisiuni, evenimente, `AbortSignal`, timere, mesaje WebSocket și asocierea unui răspuns ulterior cu ID-ul cererii. Proiectele 1–2 oferă exemple conexe, dar nu trebuie finalizate înainte.

## Context inițial

Ai primit o bibliotecă ESM fără framework, cu:

- adaptoare de transport cu `send(command)` și abonamente pentru mesaje/închidere: unul simulat determinist pentru testele unitare și un adaptor WebSocket real cu server demonstrativ pentru integrare;
- sursă opacă de ID-uri, funcții injectate pentru ceas/timere, mapper sigur de erori și exemplu consumator;
- `src/request-dispatcher.mjs` incomplet, care exportă `createRequestDispatcher({ transport, nextId, timers, defaultTimeoutMs })`;
- teste pentru răspunsuri concurente în ordine diferită, eșec, mesaje necunoscute/duplicate, timeout, anulare, închidere, trimitere, eliberare și izolare.

## Sarcina ta

Implementează un dispatcher care întoarce o promisiune pentru fiecare cerere trimisă și o finalizează din răspunsul corespunzător. Tratează erorile, timeout-ul, anularea, închiderea conexiunii și oprirea fără să lași cereri sau ascultători activi.

Lucrează în proiectul `student/` furnizat. Modifică doar `src/request-dispatcher.mjs`. Cerințele detaliate precizează cazurile, formele datelor și restricțiile pe care trebuie să le respecți. Folosește testele și instrucțiunile de pornire furnizate pentru verificare.

## Comportament obligatoriu

- `dispatch(type, payload, { timeoutMs, signal } = {})` validează tipul, respinge semnalul deja anulat fără trimitere, creează un ID unic, instalează starea pending înaintea callback-urilor sincrone și trimite `{ type, requestId, payload }`.
- Un mesaj `*.completed` corespunzător rezolvă numai acea promisiune cu `message.result`; `*.failed` respinge cu o eroare publică mapată. Mesajele necunoscute, malformate, duplicate sau întârziate sunt ignorate.
- Fiecare cale terminală — succes, eșec la distanță, eșec sincron/asincron al trimiterii, timeout, anulare, închidere sau eliberare — soluționează o dată și elimină timerul, listener-ul de anulare și intrarea pending.
- Timeout-ul pozitiv și delimitat produce `request_timeout`; anularea produce `request_aborted`; închiderea respinge toate cererile cu `transport_closed`.
- Cererile concurente pot termina în ordine diferită fără soluționare încrucișată. Instanțele nu împart stare.
- `dispose()` dezabonează listener-ele, respinge cererile, împiedică dispatch-uri viitoare, este idempotent și lasă `pendingCount` la zero.
- Mesajele, erorile și stack-urile brute ale transportului nu sunt expuse.

## Constrângeri

- JavaScript ESM, API-uri ale dispatcher-ului compatibile cu browserul, runner Node.js LTS și dependența `ws` fixată pentru frontiera de integrare furnizată.
- Implementează numai `src/request-dispatcher.mjs`; păstrează transportul, adaptoarele, exemplul, testele și structura.
- Fără React/Redux, construire WebSocket în dispatcher, apeluri HTTP, mapare pending globală, polling, listener de transport per cerere, durată nelimitată sau respingere cu erori brute.

## Criterii observabile de finalizare

- Trei comenzi concurente se rezolvă intenționat în ordine inversă către apelanții proprii.
- Eșecul, timeout-ul, anularea, închiderea, eroarea de trimitere, duplicatul și eliberarea soluționează o dată și readuc toate contoarele la zero.
- Evenimentele necunoscute/malformate nu perturbă lucrul valid; o cerere ulterioară rămâne funcțională.
- Verificările trec și numai `src/request-dispatcher.mjs` se modifică.

## Plan de validare (pentru autorii cursului)

### Verificări de bază

- Contractul transportului, timerele/ID-urile deterministe, mapper-ul de erori, exemplul și scripturile funcționează cu un dispatcher passthrough.

### Verificări ale obiectivului

- Validare, pre-anulare, ordine pending-înainte-de-send și anvelopă.
- Corelare concurentă în ordine diferită și izolarea mesajelor invalide/duplicate.
- Sanitizarea eșecurilor la distanță și de trimitere.
- Soluționare unică timeout/anulare cu curățare completă.
- Propagarea închiderii, eliberare idempotentă, refuz după eliberare și izolare.

### Verificări de regresie

- Adaptoarele rămân compatibile cu browserul.
- Nu apar listener-e/timere pierdute, respingeri netratate, stare globală, modificări neaprobate ale dependențelor sau erori brute.
- Exemplul și recuperarea ulterioară rămân funcționale.

## Notă pentru autori — pregătirea proiectului inițial

După validarea referinței, copiază referința și înlocuiește numai `src/request-dispatcher.mjs` cu un dispatcher compatibil care eșuează închis prin `dispatcher_unavailable`, păstrează diagnostice sigure și eliberare idempotentă. Adaptoarele și verificările comune rămân funcționale; obiectivele eșuează.

## Sarcină pentru Codex

> Implementează un dispatcher care întoarce o promisiune pentru fiecare cerere trimisă și o finalizează din răspunsul corespunzător. Tratează erorile, timeout-ul, anularea, închiderea conexiunii și oprirea fără să lași cereri sau ascultători activi. Modifică doar `src/request-dispatcher.mjs`. Citește această specificație și codul furnizat înainte să editezi. Respectă comportamentul cerut, intrările/ieșirile exacte și restricțiile de aici. Păstrează testele și infrastructura furnizată. Rulează verificările documentate și spune ce trece, ce eșuează și de ce. Explică modificările ca să le pot inspecta.

## Sarcină de depanare/extensie

- Mută inserarea în maparea pending după `transport.send`, configurează transportul să răspundă sincron, reproduce timeout-ul răspunsului pierdut, apoi restaurează înregistrarea înainte de trimitere.

## În afara domeniului

- Framework-uri UI, reîncercări, persistență offline, replay, service workers, politica de reconectare WebSocket, server de producție, rezultate parțiale în flux sau garanții distribuite de livrare.

## Clientul de browser furnizat

Primești un client complet în `public/`, în ambele versiuni. El apelează backend-ul real și afișează răspunsurile HTTP și rezultatele asincrone. Păstrează clientul când implementezi obiectivul existent. Pagina rămâne disponibilă în starter și afișează erorile sau comportamentul intenționat incomplet al backend-ului; nu conține o a doua implementare a sarcinii lipsă. HTML, CSS, fetch și WebSocket native nu cer dependențe frontend noi. Verifică în browser o interacțiune reușită și cel puțin una refuzată sau eșuată.
