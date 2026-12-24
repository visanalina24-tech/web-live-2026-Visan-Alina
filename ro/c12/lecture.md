# Cursul 12 — Comunicare în timp real și lucru asincron

> Durată planificată: 96 de minute  
> Format: trei blocuri conceptuale, opt exemple dezvoltate și trei intermezzo-uri de recapitulare

## Rezultate ale învățării

La finalul cursului, ar trebui să poți compara polling, SSE și WebSockets, să accepți și urmărești joburi în coadă, să livrezi rezultatele clientului corect și să tratezi asocierea răspunsurilor, timeout-ul, anularea și curățarea.

## Planul sesiunii

| Segment | Timp | Temă |
| --- | ---: | --- |
| Întrebarea inițială despre durata de viață | 0–7 min | Acceptarea diferă de finalizare |
| Bloc conceptual 1 | 7–30 min | Polling, SSE, WebSocket, identitate |
| Intermezzo 1 | 30–34 min | Verificări de transport și ciclu de viață |
| Bloc conceptual 2 | 34–58 min | 202, cozi, workeri, proiecții |
| Intermezzo 2 | 58–62 min | Verificări ale contractului jobului |
| Bloc conceptual 3 | 62–83 min | Corelare și curățarea dispatcher-ului |
| Intermezzo 3 | 83–87 min | Verificări ale stării în așteptare |
| Sinteză | 87–96 min | Responsabilitatea asincronă de la un capăt la altul |

> Când o comandă pornește un server persistent (`npm start`, `npm run dev` sau `node server.mjs`), lasă-l să ruleze și folosește alt terminal pentru teste/build. Pentru un exemplu cu API și Vite, rulează-le în terminale separate; oprește serverele cu Ctrl+C când termini.

## Acceptă exportul acum și livrează rezultatul mai târziu

Exportul unui raport poate dura mai mult decât vrei să aștepte o cerere HTTP. Urmărește pașii separat: validează cererea, pune un job într-o coadă, întoarce un ID, execută jobul și livrează progresul sau rezultatul utilizatorului corect.

Vei compara polling, server-sent events și WebSockets pentru primirea actualizărilor. Apoi vei asocia răspunsurile cererilor și elimina temporizatoarele, ascultătorii și intrările în așteptare la succes sau eșec. Acceptarea unei cereri și terminarea lucrului sunt evenimente diferite.

## Bloc conceptual 1 — alegerea transportului și gestionarea conexiunilor

### 1. O cerere primește un singur răspuns HTTP final

Cererea/răspunsul obișnuit funcționează bine când rezultatul este gata repede. HTTP permite și răspunsuri transmise în flux, inclusiv SSE; nu este limitat la un corp scurt. Pentru un job lung, poți întoarce acceptarea acum și furniza progresul prin cereri ulterioare de polling sau un flux separat de actualizări.

### 2. Polling-ul întreabă repetat

Polling-ul este simplu, ușor de reconectat și potrivit pentru actualizări rare. Costul și întârzierea observării depind de interval.

### 3. Exemplu dezvoltat — cronologia polling versus push

Rulează [cronologia polling versus push](examples/01-polling-vs-push-timeline/):

```bash
cd lectures/12-realtime-async-work/ro/examples/01-polling-vs-push-timeline
npm ci
npm start
```

Deschide http://127.0.0.1:3000/ și urmărește contoarele timp de zece secunde fără să apeși nimic. La short polling, cererile se repetă chiar dacă starea rămâne aceeași. La long polling, contorul începe de la două cereri deoarece prima citește starea curentă, iar a doua așteaptă. După zece secunde fără modificări, serverul răspunde cu 204, iar browserul trimite altă cerere.

Alege un interval de cinci secunde. Apasă **Schimbă starea pe server** de două ori înainte de următoarea verificare. Care panou poate sări peste o versiune chiar dacă starea finală coincide cu cea inițială? Compară versiunile și orele din jurnal. Repetă la 0,5 secunde și compară numărul de cereri.

Oprește serverul cu Ctrl+C înainte să pornești alt exemplu pe portul 3000.

#### Exemplu pas cu pas — ce se întâmplă dacă serverul așteaptă?

La **long polling**, browserul trimite o cerere, iar serverul așteaptă o actualizare sau expirarea timpului înainte să răspundă. Browserul trimite imediat o nouă cerere. În secunda 13, un client care verifică din zece în zece secunde ar mai avea de așteptat până în secunda 20.

Urmărește [schimbul de mesaje BOSH](examples/01-polling-vs-push-timeline/bosh.md). **Bidirectional-streams Over Synchronous HTTP (BOSH)** creează o sesiune bidirecțională prin HTTP. Clientul poate trimite mesaje în corpul cererilor POST și primi mesaje în răspunsuri. Aici trimite cereri goale pentru a asculta. Urmărește aceeași sesiune (`sid`) pe parcursul a trei cereri (`rid`). Acoperă ultimele două rânduri. Răspunsul gol din secunda 12 înseamnă că exportul s-a terminat? A expirat doar timpul de așteptare. Cererea 8403 primește confirmarea finalizării o secundă mai târziu.

### 4. Primește un flux unidirecțional de actualizări prin SSE

**Server-Sent Events (SSE)** trimit evenimente de la server la browser printr-un răspuns HTTP de lungă durată. Codul browserului poate folosi `EventSource` pentru primire și cereri HTTP obișnuite pentru comenzi. Se potrivește progresului și notificărilor când nu ai nevoie de un canal de mesaje în ambele direcții.

În directorul [exemplului EventSource](examples/01b-eventsource-progress/), rulează `npm ci` și `npm start`. Deschide adresa afișată cu înregistrarea activată în DevTools. Câte răspunsuri HTTP transportă cele trei actualizări? Selectează `/events` în Network și inspectează fila EventStream.

Urmărește o actualizare din `server.mjs` până în `index.html`. Serverul setează `Content-Type: text/event-stream` și scrie liniile de mai jos, urmate de o linie goală.

```text
event: progress
data: 50

```

Linia goală încheie un eveniment. Răspunsul rămâne deschis. `new EventSource("/events")` deschide fluxul, iar prin `addEventListener("progress", show)` funcția primește șirul `"50"` în `event.data`. Dacă asculți doar `message`, pierzi aceste evenimente cu nume. La 100%, funcția asociată evenimentului `completed` apelează `source.close()`. Altfel, browserul se poate reconecta la încheierea fluxului și poate reporni simularea.

#### Cine gestionează conexiunea când montezi zece widgeturi?

Deschide [panoul comun](examples/01b-eventsource-progress/README.md#panou-comun) în două file, A și B. Alocă trei minute acestei demonstrații. Fiecare filă reprezintă un alt utilizator. Câte fluxuri te aștepți să vezi în Network? Pagina deschide **un singur EventSource pe filă**. Toate cele zece widgeturi primesc actualizări prin el. Poți gestiona la fel o conexiune WebSocket.

Apasă **+1** la widgetul 7 în B. De ce s-ar schimba ceva în A dacă A nu are nicio cerere în așteptarea unui rezultat?

1. B trimite o cerere POST. Serverul incrementează contorul comun și trimite ambelor file un eveniment `changed`, de exemplu `{"id":7,"value":1}`. Ambele folosesc valoarea de la server, deci B numără apăsarea o singură dată.
2. În [board.html](examples/01b-eventsource-progress/board.html), `apply` actualizează valoarea din `latest` după ID și apelează doar funcția de afișare corespunzătoare din `views`. Verifică numărul de afișări în A. Nouă contoare rămân neschimbate. ID-ul selectează o entitate. ID-ul unei cereri ar identifica apelantul care așteaptă răspunsul.
3. Ascunde widgetul 7 în A și apasă din nou în B. La demontare se elimină funcția de afișare a widgetului. Pagina primește în continuare actualizări. La remontare, widgetul citește imediat valoarea curentă. Când părăsești pagina, fluxul se închide. Fiecare abonare începe cu starea curentă a panoului pentru a recupera valorile după o întrerupere.

#### Exemplul 01c — cine gestionează fluxul în React?

Rulează `npm ci` și `npm start` în [01c-react-redux-stream](examples/01c-react-redux-stream/). Deschide adresa afișată în două file de browser. Reia experimentul de trei minute din 01b. La curs, prezintă panoul o singură dată în React și folosește cele două structuri Map din 01b pentru comparație.

Componenta `Provider` din React Redux folosește deja contextul pentru a oferi descendenților acces la store. Widgeturile au nevoie de o valoare și de o modalitate de a trimite o comandă. Ele nu apelează `source.close()`, deci nu avem nevoie de un al doilea context pentru conexiune. Montează o singură componentă `BoardStream` în interiorul providerului, deasupra rutelor care folosesc fluxul comun. Efectul ei deschide fluxul și îl închide la demontare. Dacă fiecare widget ar executa acest efect, ai deschide zece fluxuri chiar și cu un store comun.

Urmărește în codul din A efectul unei apăsări din B.

```jsx
// BoardStream
source.addEventListener("changed", event => dispatch(changed(JSON.parse(event.data))));

// Widget
const value = useSelector(state => state.widgets.byId[id]);
```

Reducerul scrie valoarea primită de la server la cheia 7. Nouă selectoare întorc aceleași numere. Verifică numărul de afișări. Compară acum **Ascunde / arată 7** cu **Oprește fluxul**. Ascunderea elimină un abonament, iar Redux primește în continuare modificări. Oprirea demontează componenta care gestionează fluxul și întrerupe actualizările pentru întreaga filă. Reia fluxul pentru a înlocui valorile din cache cu starea curentă de la server.

### 5. Folosește WebSockets pentru mesaje în ambele direcții

O conexiune **WebSocket** permite ambelor capete să trimită mesaje după stabilire, de regulă prin upgrade HTTP. Trebuie să autentifici conexiunea și să validezi mesajele. Un heartbeat verifică dacă partenerul mai este accesibil; backpressure gestionează mesajele care sosesc mai repede decât pot fi trimise sau prelucrate. Ai nevoie și de reguli de reconectare și curățare.

### 6. Alege pe baza comportamentului necesar

Nu alege WebSocket pentru noutate. Compară frecvența, direcția, latența, reconectarea/reluarea, infrastructura și suportul clientului.

### 7. Un socket este tranzitoriu

Existența conexiunii nu reprezintă o identitate durabilă. Autentificați prin politica de sesiune/token de încredere și validează fiecare mesaj.

### 8. Indexează conexiunile după utilizator și ID de conexiune

Un **registru de conexiuni** este o mapare de la identitate la socket. Folosește o cheie compusă precum `(principalId, connectionId)` pentru ca doi utilizatori să poată numi un tab `browser` fără să împartă intrarea. ID-ul conexiunii identifică o conexiune în cadrul utilizatorului; nu demonstrează identitatea utilizatorului.

### 9. Nu lăsa închiderea veche să elimine socket-ul nou

Presupune că socket-ul A este înlocuit cu B sub aceeași cheie. A poate emite evenimentul de închidere după salvarea lui B în registru. În curățarea lui A, compară socket-ul stocat cu A și elimină intrarea doar dacă sunt încă același. Altfel, curățarea ar elimina logic înlocuitorul.

### 10. Exemplu dezvoltat — trasa registrului de conexiuni

Rulează [trasa registrului de conexiuni](examples/02-connection-registry-trace/):

```bash
cd lectures/12-realtime-async-work/ro/examples/02-connection-registry-trace
npm ci
npm start
```

Deschide http://127.0.0.1:3000/ într-o singură filă. Trimite un mesaj de la `bob:desktop` la `alice:desktop`. Unde apare mesajul? Telefonul lui Alice are același ID de utilizator, iar calculatorul lui Bob are același nume de conexiune. Un singur socket corespunde ambelor valori.

Apasă **Reconectează** pentru calculatorul lui Alice. Observă noul număr al socketului și închiderea celui vechi cu codul 4001. Trimite din nou și compară numerele de pe cele două mesaje. Deconectează calculatorul lui Alice, trimite-i un mesaj și verifică în jurnal că destinația este deconectată. Alege apoi `alice:mobile` ca destinație și încearcă din nou.

Exemplul local simulează identitatea. Dacă deschizi o a doua filă, aceasta înregistrează aceleași trei chei și înlocuiește conexiunile primei file.

### 11. Livrarea trebuie direcționată

Nu difuza rezultate private doar fiindcă asocierea lor este dificilă. Verifică proprietatea conexiunii din identitatea HTTP/WebSocket de încredere.

Panourile din 01b și 01c sunt publice. Pentru panouri private, serverul trebuie să limiteze livrarea la utilizatorii autorizați. La schimbarea contului, închide fluxul vechi și golește memoria cache înainte de o nouă abonare. Filtrarea după ID în browser controlează doar afișarea.

### 12. Stabilește cum găsesc mai multe procese conexiunea

O mapare din procesul A este invizibilă procesului B. Dacă o cerere HTTP ajunge la B, dar socket-ul utilizatorului este în A, B trebuie să poată transmite rezultatul către A. Un serviciu comun de mesaje sau o strategie explicită de rutare a conexiunilor poate rezolva problema; exemplul cu un proces nu implementează livrare distribuită.

## Intermezzo 1 — transport și ciclul de viață al conexiunii

Răspunde la întrebările `u12-i1-` din [intermezzo.gift](intermezzo.gift). Rezervă patru minute. Compară polling-ul cu SSE, identifică cine gestionează fluxul panoului și explică înlocuirea sigură a unui socket.

## Bloc conceptual 2 — joburi acceptate, cozi, workeri și proiecții

### 13. `202 Accepted` nu înseamnă finalizare cu succes

Înseamnă că responsabilitatea procesării ulterioare a fost acceptată. Returnați un ID opac al jobului/cererii și, de regulă, o locație sau un canal de stare.

### 14. Adaugă în coadă înainte de acceptare

Validează, autorizați, creează datele minimale ale jobului, așteptați `queue.add`, apoi returnați `202`. Eșecul cozii nu trebuie să producă o acceptare falsă.

### 15. Exemplu dezvoltat — contractul jobului acceptat

Rulează [contractul jobului acceptat](examples/03-accepted-job-contract/):

```bash
cd lectures/12-realtime-async-work/ro/examples/03-accepted-job-contract
npm ci
npm start
```

Deschide http://127.0.0.1:3015/ și trimite o cerere de export. Serverul răspunde cu `202 Accepted` imediat ce coada acceptă jobul. Deschide adresa din `Location`. Aici jobul rămâne în starea `queued`. În exemplul 04, un worker execută jobul, iar browserul primește prin SSE evenimente de progres și de finalizare.

Bifează **Simulează o eroare a cozii** și trimite din nou cererea. Compară cronologia și antetele răspunsurilor. Răspunsul 503 nu conține un ID de job sau antetul Location.

### 16. Urmărește un job prin coadă și worker

Un **job** este o descriere stocată a lucrului. **Producătorul** îl adaugă într-o **coadă**, iar un **worker** îl preia pentru execuție. BullMQ este biblioteca de cozi folosită aici; Redis este serviciul separat de date în care păstrează starea cozii.

1. Ruta HTTP validează și autorizează cererea de export.
2. Așteaptă `queue.add` și întoarce `202` cu ID-ul jobului după acceptare.
3. Worker-ul execută exportul și raportează progresul.
4. Terminarea sau eșecul actualizează starea expusă proprietarului.
5. O cerere ulterioară sau un eveniment permite clientului să observe rezultatul.

Worker-ul prelucrează datele jobului; nu ține deschis răspunsul HTTP inițial.

### 17. Payload-urile joburilor trebuie să fie minimale

Includeți identificatori și intrările necesare, nu cookie-uri, token-uri bearer, secrete sau profiluri complete.

### 18. Workerii dețin procesarea, nu HTTP-ul

Un worker primește datele jobului și întoarce un rezultat. Nu trebuie să importe handler-e de rută sau să încerce să scrie un răspuns HTTP.

### 19. Fă repetarea execuției sigură acolo unde este necesar

O reîncercare rulează din nou lucrul după eșec sau incertitudine. Dacă worker-ul trimite un e-mail și se oprește înainte să înregistreze finalizarea, reîncercarea îl poate trimite de două ori. **Idempotența** înseamnă același efect intenționat la execuții repetate ca la una singură; folosește o cheie sau regulă tranzacțională potrivită când acțiunea o cere. Coada nu garantează singură efecte de afaceri exact-o-dată.

### 20. Expune o stare publică simplă a jobului

O **proiecție** este vederea asupra evenimentelor interne pe care alegi să o expui: de exemplu, ID, proprietar, `queued`/`active`/`completed`/`failed`, progres și rezultat sau eroare publică. Clienții nu au nevoie de înregistrările Redis sau câmpurile interne BullMQ. Filtrează starea și evenimentele după proprietarul autentificat.

### 21. Împiedică revenirea progresului la valori mai mici

**Progresul monoton** nu scade: ignoră un eveniment întârziat de 30% după 80%. O **stare finală** încheie ciclul curent al jobului, precum completed sau failed. Nu lăsa un eveniment active/progress întârziat să redeschidă starea finală. Aceste reguli permit tratarea sigură a evenimentelor întârziate sau duplicate.

### 22. Exemplu dezvoltat — trasa ciclului de viață al jobului

Rulează [trasa ciclului de viață](examples/04-job-lifecycle-trace/):

```bash
cd lectures/12-realtime-async-work/ro/examples/04-job-lifecycle-trace
podman compose up -d
npm ci
npm test
```

Primul test rulează un job cu Redis. Alte două teste injectează evenimente ale workerului în altă ordine. Ce se întâmplă dacă după 80% sosește 30% sau după finalizare sosește un eșec? Aceeași verificare protejează starea HTTP și fluxul SSE.

**Demonstrație opțională în browser.** Lasă Redis pornit. Rulează `npm start`, deschide http://127.0.0.1:3014/ și pornește un export. Compară ID-ul din răspunsul 202 cu cel din flux. La 50%, jobul încă poate eșua. Așteaptă o stare terminală. O abonare târzie primește starea curentă. Oprește aplicația cu Ctrl+C.

După teste și eventuala demonstrație în browser, rulează `podman compose down`.

### 23. Delimitarea după proprietar protejează rezultatele

Exemplele 03 și 04 expun joburi publice pentru demonstrație. ID-ul identifică o înregistrare. Într-o aplicație privată, verifică proprietarul autentificat atât pe ruta de stare, cât și pe ruta fluxului înainte să trimiți date.

ID-urile de job necunoscute sau aparținând altcuiva trebuie ascunse conform politicii. Eșecurile publice nu dezvăluie erori Redis, stack-uri sau căi interne.

### 24. Închide cozile, workerii și clienții Redis

Testele care rămân suspendate dezvăluie adesea scurgeri reale ale ciclului de viață. Curățarea face parte din corectitudine.

## Intermezzo 2 — contractele cozii și jobului

Răspunde la întrebările `u12-i2-` din [intermezzo.gift](intermezzo.gift). Rezervă patru minute. Separă acceptarea jobului, progresul, terminarea și evenimentele întârziate.

## Bloc conceptual 3 — corelarea cererilor cu rezultatele

**Ce stare trebuie să modifice un mesaj?** În aceeași filă vezi zece contoare, un export și două calcule în așteptare. Decide unde ajunge fiecare mesaj înainte de a modifica interfața.

| Mesaj | Cum găsești destinația? | Ce rămâne după livrare? |
| --- | --- | --- |
| Alt utilizator modifică widgetul 7 din 01c | ID entitate → valoare Redux | Abonamentul rămâne activ pentru alte modificări. |
| Jobul 7 ajunge la 50% în 04 | ID job → starea progresului | Jobul rămâne activ. |
| Calculul r2 se încheie în 05a | ID cerere și tip așteptat → apelant | r2 dispare din colecție. r1 încă așteaptă. |

O conexiune comună poate transporta mai multe tipuri de mesaje. O actualizare de widget poate sosi fără o cerere locală. Dacă tratezi fiecare mesaj ca răspuns, pierzi actualizarea. Un ID singur nu îți spune nici dacă utilizatorul are drept de acces.

### 25. Asociază fiecare răspuns cererii inițiale

Un **dispatcher** oferă o metodă de cerere care întoarce o promisiune și îi asociază răspunsul ulterior. Atribuie un ID precum r1 sau r2 și include-l în protocolul răspunsului. Dacă r2 ajunge înaintea lui r1, folosește ID-ul pentru promisiunea apelantului corect; nu presupune că ordinea sosirii este ordinea cererilor.

### 26. Înregistrează cererea în așteptare înainte să trimiți

Creează intrarea în așteptare, temporizatorul și abonarea necesară înainte de `send`. Un transport local/de test poate apela callback-ul sincron; un WebSocket real livrează evenimentele de mesaj asincron. Pregătirea stării înainte tratează ambele cazuri și evită pierderea răspunsului în test sau într-un adaptor ulterior cu altă temporizare.

### 27. Elimină resursele fiecărei cereri terminate

O **mapare a cererilor în așteptare** păstrează cererile care încă așteaptă rezultatul. Fiecare intrare conține funcțiile resolve/reject, timeout-ul și curățarea anulării. **Finalizarea** promisiunii înseamnă rezolvarea sau respingerea ei. La succes, eșec, timeout sau anulare: elimină intrarea, temporizatorul/ascultătorul și finalizează o singură dată. Un răspuns duplicat nu mai are apoi intrare de modificat.

### 28. Corelarea selectează promisiunea

Răspunsurile concurente pot sosi în ordine inversă; ID-ul cererii, nu poziția, determină soluționarea.

### 29. Exemplul 05a — de ce sosește mai întâi 70?

Rulează [dispatcher-ul WebSocket](examples/05a-correlated-dispatcher/) și alocă trei minute comparației dintre tabele.

```bash
cd lectures/12-realtime-async-work/ro/examples/05a-correlated-dispatcher
npm ci
npm start
```

Deschide http://127.0.0.1:3016/ și apasă **Trimite trei cereri simultan**. Serverul răspunde după 5, 1 și respectiv 3 secunde. Urmărește cum numărul cererilor în așteptare scade de la trei la zero. La prima rulare, r2 întoarce 70, r3 întoarce 110, iar r1 întoarce 30. Care rând se actualizează primul?

Jurnalul WebSocket arată ordinea sosirii răspunsurilor. Tabelul rezultatelor păstrează fiecare apelant pe rândul inițial. Dispatcher-ul verifică ID-ul și tipul de răspuns așteptat înainte să rezolve o promisiune. Când toate cele trei promisiuni s-au rezolvat, `Promise.all` întoarce `[30, 70, 110]` în ordinea de intrare.

Ce se întâmplă dacă r1 nu sosește niciodată și socketul rămâne deschis?

### 30. Eșecul are multe căi terminale

Eșecul la distanță, eșecul trimiterii, timeout-ul, anularea, închiderea transportului și eliberarea resping prin erori publice stabile și curăță starea în așteptare.

#### Exemplul 05b — mai așteaptă apelantul?

Rulează `npm ci` și `npm start` în [exemplul despre ciclul de viață al cererii](examples/05b-request-lifecycle/). Alocă trei minute comparației dintre expirarea timpului de așteptare și anulare.

Deschide http://127.0.0.1:3017/ și trimite o cerere. După trei secunde expiră timpul de așteptare al clientului. Urmărește cum ajung la zero contoarele pentru cereri, temporizatoare și ascultători de anulare. După cinci secunde, răspunsul real prin WebSocket apare în jurnal. De ce rămâne rezultatul `timeout`?

Trimite din nou și anulează imediat. Clientul eliberează aceleași resurse, iar serverul trimite în continuare răspunsul. Anularea locală încheie așteptarea. Oprirea lucrului pe server ar necesita o comandă separată.

O colecție goală de cereri în așteptare nu dovedește singură curățarea. Verifică separat oprirea temporizatorului și numărul ascultătorilor semnalului. Testul urmărește șase rezultate pentru o cerere. Închiderea conexiunii afectează toate cererile în așteptare. Eliberarea dispatcher-ului elimină în plus abonamentele comune la transport și împiedică trimiterea altor cereri.

### 31. Timeout-ul nu este anulare la distanță

Apelantul încetează să aștepte dacă protocolul nu are o comandă explicită de anulare. Rezultatele întârziate trebuie să poată fi ignorate în siguranță.

### 32. Închiderea transportului respinge tot lucrul în așteptare

Nicio promisiune nu trebuie să rămână nesoluționată după ce canalul partajat devine inutilizabil.

### 33. Oprește dispatcher-ul în siguranță, chiar și la două apeluri

**Eliberarea**, disposal, oprește acest dispatcher: respinge cererile în așteptare, elimină temporizatoarele și ascultătorii de anulare, elimină abonările comune și împiedică cereri noi. Al doilea apel nu trebuie să aibă efect suplimentar. Aceasta diferă de anularea unei singure cereri, care trebuie să lase restul cererilor funcționale.

### 34. Instrumentați numărul resurselor ciclului de viață

Verifică că intrările în așteptare, listener-ele, timerele, socket-urile, clienții cozii și workerii revin la zero sau la starea închisă după succes și după fiecare eșec.

## Intermezzo 3 — curățarea dispatcher-ului

Răspunde la întrebările `u12-i3-` din [intermezzo.gift](intermezzo.gift). Rezervă patru minute. Explică de ce adaptorul de test poate răspunde în timpul apelului send, cum verifică dispatcher-ul ID-ul și tipul mesajului și ce efect are un timeout local.

## Sinteză

```text
comandă HTTP → validare/autorizare → adăugare în coadă → 202 + ID de corelare
→ progres/rezultat worker → canal de evenimente delimitat după proprietar
→ dispatcher-ul selectează promisiunea → soluționare unică → curățare
```

## Moduri frecvente de eșec

- Menținerea HTTP deschis pe termen nedefinit.
- Declararea finalizării la adăugarea în coadă.
- Returnarea `202` înainte ca adăugarea să reușească.
- Tratarea socket-ului drept identitate.
- Registru indexat numai după un ID controlat de apelant.
- Închiderea veche șterge înlocuitorul.
- Difuzarea rezultatelor private.
- Corelarea este instalată după trimitere.
- Rezolvarea promisiunilor după ordinea sosirii.
- Lipsa curățării pentru timeout, anulare, închidere și eliberare.
- Regresarea stării terminale a jobului.
- Secrete în payload-urile joburilor.
- Afirmații „exact o dată” fără dovezi.
- Teste care simulează Redis, dar pretind integrare BullMQ.

## Relația cu tutorialul

Sinteza combină mecanisme pe care le studiezi în proiecte separate. Începe [tutorialul de 95 de minute](../../../tutorials/12-realtime-async-work/ro/README.md) cu **Proiectul 3**. Clientul creează ID-ul cererii înainte de trimitere. Folosește transportul furnizat și păstrează dispatcher-ul independent de React. În teste, răspunsul sincron poate sosi în timpul apelului send. Explică de ce cererea trebuie să fie deja înregistrată.

Apoi inspectează **Proiectul 1**. Aici serverul emite ID-ul în răspunsul HTTP de acceptare. Identifică utilizatorul autentificat și conexiunea înregistrată care poate primi rezultatul prin WebSocket. **Proiectul 2** este opțional. Acesta expune starea prin HTTP și colectează evenimentele fiecărui proprietar. Exemplul 04 arată și pasul următor, transmiterea progresului în browser.

## Considerații pentru dezvoltarea asistată de AI

Cere cronologii de acceptare/finalizare, identitate de încredere, anvelope, căi terminale și invariante de curățare înaintea editării. Respinge difuzările, socket-urile curente globale, erorile brute, `202` prematur, joburile cu secrete, raționamentul absent despre tranzacții/idempotentă și afirmațiile de fiabilitate fără dovezi Redis/de integrare.

## Referințe

- Harta migrării cursului, Unitatea 12.
- Documentația MDN pentru WebSocket și server-sent events.
- Semantica HTTP pentru `202 Accepted`.
- Documentația BullMQ Queue/Worker și ciclul de viață Redis.
