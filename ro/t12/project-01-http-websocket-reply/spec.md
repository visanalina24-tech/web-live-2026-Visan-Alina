# Specificația exercițiului — Răspuns HTTP către WebSocket

## Unitatea

Unitatea 12 — Comunicare în timp real și lucru asincron

## Obiectiv de învățare

Acceptă o comandă prin HTTP și livrează rezultatul ulterior clientului WebSocket corect. Asociază rezultatele după ID-ul cererii și tratează deconectările, socket-urile înlocuite, rezultatele duplicate și eșecurile.

## De ce există acest exercițiu

Cererea/răspunsul HTTP este nepotrivit când lucrul se finalizează ulterior, iar browserul necesită un rezultat push. Trebuie să facă explicită separarea acceptare/finalizare, fără să mențină răspunsul HTTP deschis sau să difuzeze rezultate private tuturor socket-urilor.

## Cunoștințe preliminare

- Rutare Express și `202 Accepted`, validare JSON, erori stabile și teste cu fetch nativ.
- Evenimente și flux asincron în browser, identificatori opaci, limite de autentificare/autorizare și curățare.

## Context inițial

Ai primit un serviciu de calcul Express 5 + `ws` cu:

- server HTTP, principal autentificat imuabil, limită JSON/erori, sursă deterministă de ID-uri, adaptor de calcul și `/health` furnizate;
- infrastructură WebSocket de upgrade/autentificare/protocol și client de test asemănător browserului;
- ruta `POST /api/calculations`, care validează `{ operation, values }`, deleagă coordonatorului și întoarce anvelopa de acceptare;
- `src/reply-coordinator.js` incomplet, care înregistrează câte un socket per ID de conexiune, acceptă comenzi și rutează rezultate;
- teste deterministe pentru ciclu de viață, acceptare, corelare, izolare, eșecuri, duplicate și recuperare.

## Sarcina ta

Acceptă o comandă prin HTTP și livrează rezultatul ulterior clientului WebSocket corect. Asociază rezultatele după ID-ul cererii și tratează deconectările, socket-urile înlocuite, rezultatele duplicate și eșecurile.

Lucrează în proiectul `student/` furnizat. Modifică doar `src/reply-coordinator.js`. Cerințele detaliate precizează cazurile, formele datelor și restricțiile pe care trebuie să le respecți. Folosește testele și instrucțiunile de pornire furnizate pentru verificare.

## Comportament obligatoriu

- Clientul WebSocket trimite exact un mesaj inițial `{ type: "register", connectionId }`; ID-ul nevid și delimitat este asociat principalului autentificat. JSON-ul/protocolul invalid închide cu un cod stabil și fără înregistrare.
- Înregistrarea înlocuiește socket-ul mai vechi pentru aceeași pereche principal+conexiune fără a afecta alt principal; `close`/`error` elimină numai socket-ul curent corespunzător.
- `POST /api/calculations` impune `{ operation: "sum", values: finite-number[], connectionId }`, verifică înregistrarea conexiunii pentru principal, creează un ID opac, programează fără a aștepta finalizarea și întoarce `202 { data: { requestId, status: "accepted" } }` plus `Location`.
- Finalizarea trimite exact un `{ type: "calculation.completed", requestId, result }` numai socket-ului care a acceptat. Eșecul trimite un singur `calculation.failed` cu eroare sanitizată.
- Finalizarea duplicată este ignorată, livrarea nu difuzează, iar o destinație deconectată este curățată fără respingere netratată.
- Autentificarea, validarea și refuzul înregistrării au loc înaintea programării. Eșecurile neașteptate ale programării ajung la tratarea HTTP centralizată și sanitizată.
- Registrul și starea pending sunt locale instanței, observabile prin contoare sigure și goale după finalizare/închidere.

## Constrângeri

- JavaScript ESM, Express 5.1.0, `ws`, fetch nativ, Node.js LTS/runner de teste și lockfile fixat.
- Implementează numai `src/reply-coordinator.js`; păstrează serverul, rutele, autentificarea, adaptoarele, fixture-urile, testele și dependențele.
- Fără Socket.IO, fallback polling, registru global modulului, identitate furnizată de utilizator, erori brute, răspuns HTTP menținut sau difuzare către toți.
- Acesta este un coordonator didactic într-un singur proces, nu un registru distribuit pentru producție.

## Criterii observabile de finalizare

- Doi clienți autentificați se înregistrează, două comenzi întorc imediat ID-uri `202` distincte, iar fiecare primește numai rezultatul său corelat.
- ID-urile invalide, neînregistrate sau ale altui principal programează zero lucru.
- Duplicatele, eșecul adaptorului, înlocuirea și deconectarea rămân izolate și nu expun detalii interne.
- Contoarele revin la valorile așteptate, iar comenzile ulterioare rămân funcționale.
- Verificările trec și se modifică numai `src/reply-coordinator.js`.

## Plan de validare (pentru autorii cursului)

### Verificări de bază

- Serverul HTTP/WebSocket, autentificarea upgrade-ului, validarea rutei, adaptoarele și clientul de test funcționează cu un coordonator passthrough.

### Verificări ale obiectivului

- Validarea înregistrării, înlocuire, izolarea identității și curățare precisă.
- `202`/`Location` imediat, ID opac, limita principalului înregistrat și zero programări la refuz.
- Corelare corectă per client, fără difuzare sau livrare între principali.
- Eșec sanitizat, suprimarea duplicatelor, deconectare și stare pending goală.
- Izolarea instanțelor, propagarea erorilor de programare și diagnostice stabile.

### Verificări de regresie

- Autentificarea, sănătatea, JSON-ul malformat, rutele necunoscute, upgrade-urile invalide și cererile ulterioare rămân funcționale.
- Semantica calculului și validarea rutei rămân neschimbate.
- Nu apar stare globală, erori brute sau dependențe noi.

## Notă pentru autori — pregătirea proiectului inițial

După validarea referinței, copiază referința și înlocuiește numai `src/reply-coordinator.js` cu un coordonator compatibil care eșuează închis și refuză înregistrarea/acceptarea ca indisponibilă. Infrastructura rămâne funcțională, iar obiectivele eșuează fără scurgerea implementării.

## Sarcină pentru Codex

> Acceptă o comandă prin HTTP și livrează rezultatul ulterior clientului WebSocket corect. Asociază rezultatele după ID-ul cererii și tratează deconectările, socket-urile înlocuite, rezultatele duplicate și eșecurile. Modifică doar `src/reply-coordinator.js`. Citește această specificație și codul furnizat înainte să editezi. Respectă comportamentul cerut, intrările/ieșirile exacte și restricțiile de aici. Păstrează testele și infrastructura furnizată. Rulează verificările documentate și spune ce trece, ce eșuează și de ce. Explică modificările ca să le pot inspecta.

## Sarcină de depanare/extensie

- Indexează temporar registrul numai după `connectionId`, înregistrează același ID pentru doi principali, demonstrează livrarea greșită/înlocuirea, apoi restaurează identitatea compusă și regresia.

## În afara domeniului

- Registre Redis pentru socket-uri, scalare orizontală, replay după reconectare, garanții de livrare, implementarea autentificării, limitarea ratei, SSE, Socket.IO sau observabilitate de producție.

## Clientul de browser furnizat

Primești un client complet în `public/`, în ambele versiuni. El apelează backend-ul real și afișează răspunsurile HTTP și rezultatele asincrone. Păstrează clientul când implementezi obiectivul existent. Pagina rămâne disponibilă în starter și afișează erorile sau comportamentul intenționat incomplet al backend-ului; nu conține o a doua implementare a sarcinii lipsă. HTML, CSS, fetch și WebSocket native nu cer dependențe frontend noi. Verifică în browser o interacțiune reușită și cel puțin una refuzată sau eșuată.
