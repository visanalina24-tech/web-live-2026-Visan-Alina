# Specificația exercițiului — Runner de joburi în coadă

## Unitatea

Unitatea 12 — Comunicare în timp real și lucru asincron

## Obiectiv de învățare

Conectează cererile de export acceptate la worker-ul BullMQ furnizat. Urmărește progresul și rezultatul final pentru fiecare proprietar și împiedică evenimentele întârziate să schimbe un job deja terminat.

## De ce există acest exercițiu

Lucrul îndelungat nu trebuie ascuns într-un handler HTTP. O coadă introduce durabilitate și concurență, dar `202 Accepted` este corect numai când enqueue reușește și clienții pot identifica starea ulterioară.

## Cunoștințe preliminare

- Modelul acceptare/rezultat HTTP-WebSocket din Proiectul 1.
- Concepte Redis, erori asincrone, ciclul procesului, autentificare/autorizare și tranziții idempotente.

## Context inițial

Ai primit un sistem Express 5 + BullMQ + Redis pentru exporturi, cu:

- configurație Redis care eșuează închis, fabrici queue/worker, procesor determinist, autentificare, event sink și infrastructură de oprire;
- rutele `POST /api/exports` și `GET /api/exports/:jobId`, plus limite JSON/erori/sănătate;
- proiecție de stare în memorie, delimitată după proprietar;
- `src/job-lifecycle.js` incomplet, care conectează enqueue HTTP, evenimentele worker-ului, proiecția și evenimentele clientului;
- teste unitare cu dubluri injectate și o integrare separată Redis/BullMQ reală.

## Sarcina ta

Conectează cererile de export acceptate la worker-ul BullMQ furnizat. Urmărește progresul și rezultatul final pentru fiecare proprietar și împiedică evenimentele întârziate să schimbe un job deja terminat.

Lucrează în proiectul `student/` furnizat. Modifică doar `src/job-lifecycle.js`. Cerințele detaliate precizează cazurile, formele datelor și restricțiile pe care trebuie să le respecți. Folosește testele și instrucțiunile de pornire furnizate pentru verificare.

## Comportament obligatoriu

- Validează exact `{ reportId }` ca identificator nevid delimitat și impune un principal înainte de enqueue.
- Adaugă un job BullMQ cu ID opac, date minimale `{ reportId, ownerId, correlationId }`, politică explicită de încercări/backoff/eliminare și fără secrete ori credențiale.
- Întoarce `202 { data: { jobId, status: "queued" } }` plus `Location` numai după succesul `queue.add`; eșecul produce `503 queue_unavailable` sanitizat și nicio proiecție.
- Procesorul raportează progres monoton, întoarce un descriptor sigur și nu scrie răspunsuri HTTP.
- Evenimentele permit numai tranziții valide (`queued → active → completed|failed`), ignoră evenimentele expirate/regresive/duplicate și păstrează proprietarul din date de încredere.
- Emite `export.progress`, `export.completed` și `export.failed` corelate și delimitate după proprietar, fără erori brute, detalii Redis, stack-uri, secrete sau căi.
- `GET` întoarce `404` pentru ID-uri necunoscute sau ale altui proprietar și proiecția sigură curentă pentru proprietar. Instanțele nu împart stare mutabilă.
- Coada, worker-ul, conexiunile Redis și listener-ele se închid fără teste suspendate.

## Constrângeri

- JavaScript ESM, Express 5.1.0, BullMQ, Redis, fetch nativ, Node.js LTS și lockfile fixat.
- Implementează numai `src/job-lifecycle.js`; păstrează fabricile, procesorul, rutele, autentificarea, adaptoarele, configurația, testele și dependențele.
- Fără `bull` vechi, coadă falsă cu `setTimeout` în referință, WebSocket aici, bază de date, singleton global, erori brute sau afirmații exact-o-dată.
- Integrarea necesită Redis temporar real și nu poate reveni silențios la un fake.

## Criterii observabile de finalizare

- Enqueue HTTP întoarce `202` numai după acceptarea BullMQ; proiecția și evenimentul proprietarului evoluează prin stările valide.
- Eșecul procesorului devine proiecție/eveniment `failed` stabil, fără mesaj brut.
- Evenimentele duplicate/regresive nu suprascriu starea terminală; alt proprietar nu vede jobul.
- Un job Redis/BullMQ real este adăugat, procesat și observat, iar resursele se închid curat.
- Verificările unitare/de integrare și auditul trec; numai `src/job-lifecycle.js` se modifică.

## Plan de validare (pentru autorii cursului)

### Verificări de bază

- Configurația Redis, fabricile BullMQ, procesorul, autentificarea, proiecția, event sink-ul, rutele și oprirea funcționează independent.

### Verificări ale obiectivului

- Validare exactă, date/opțiuni minimale, enqueue înainte de `202`, `Location` și eșec sanitizat.
- Tranziții monotone și proiecție imuabilă delimitată după proprietar.
- Evenimente corelate sigure, suprimarea duplicatelor/regresiilor și sanitizare.
- Ascunderea altui proprietar, izolarea instanțelor, curățarea listener-elor și oprirea.
- Integrarea reală BullMQ + Redis temporar.

### Verificări de regresie

- Autentificarea, JSON-ul malformat, rutele necunoscute, sănătatea și procesorul rămân funcționale.
- Configurația folosește BullMQ și nu conține credențiale sau afirmații de producție.
- Testele disting dublurile unitare de integrarea reală obligatorie.

## Notă pentru autori — pregătirea proiectului inițial

După validarea referinței, copiază referința și înlocuiește numai `src/job-lifecycle.js` cu un adaptor compatibil care eșuează închis și raportează ciclul indisponibil. Infrastructura și verificările de bază rămân funcționale; obiectivele și corelarea reală eșuează documentat.

## Sarcină pentru Codex

> Conectează cererile de export acceptate la worker-ul BullMQ furnizat. Urmărește progresul și rezultatul final pentru fiecare proprietar și împiedică evenimentele întârziate să schimbe un job deja terminat. Modifică doar `src/job-lifecycle.js`. Citește această specificație și codul furnizat înainte să editezi. Respectă comportamentul cerut, intrările/ieșirile exacte și restricțiile de aici. Păstrează testele și infrastructura furnizată. Rulează verificările documentate și spune ce trece, ce eșuează și de ce. Explică modificările ca să le pot inspecta.

## Sarcină de depanare/extensie

- Livrează un eveniment `progress` întârziat după finalizare, arată cum o proiecție neprotejată regresează starea terminală, apoi restaurează protecția și aserțiunea.

## În afara domeniului

- Redis deployment/HA, procesare exact o dată, tracing distribuit, livrare WebSocket durabilă, joburi programate, stocarea rezultatelor în baza de date, fișiere mari, limitarea ratei sau tuning de producție.

## Clientul de browser furnizat

Primești un client complet în `public/`, în ambele versiuni. El apelează backend-ul real și afișează răspunsurile HTTP și rezultatele asincrone. Păstrează clientul când implementezi obiectivul existent. Pagina rămâne disponibilă în starter și afișează erorile sau comportamentul intenționat incomplet al backend-ului; nu conține o a doua implementare a sarcinii lipsă. HTML, CSS, fetch și WebSocket native nu cer dependențe frontend noi. Verifică în browser o interacțiune reușită și cel puțin una refuzată sau eșuată.
