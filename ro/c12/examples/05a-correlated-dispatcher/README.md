# 05a — Cereri simultane pe același WebSocket

## Concept demonstrat

ID-ul cererii identifică apelantul. Tipul răspunsului confirmă că mesajul poate încheia cererea.

## De ce este inclus acest exemplu în curs

[Browserul](client.mjs) și consola folosesc același dispatcher. [Serverul de calcul](server.mjs) întârzie fiecare răspuns independent ca să poți urmări fiecare apelant.

## Rulare și inspecție

Rulează `npm ci`, apoi `npm start`. Oprește serverul cu Ctrl+C.

## Ce să urmărești

Deschide http://127.0.0.1:3016/ și apasă **Trimite trei cereri simultan**. Serverul răspunde după 5, 1 și respectiv 3 secunde. Urmărește cum numărul cererilor în așteptare scade de la trei la zero. La prima rulare, r2 întoarce 70, r3 întoarce 110, iar r1 întoarce 30. Care rând se actualizează primul?

Jurnalul WebSocket arată ordinea sosirii răspunsurilor. Tabelul rezultatelor păstrează fiecare apelant pe rândul inițial. Dispatcher-ul verifică ID-ul și tipul de răspuns așteptat înainte să rezolve o promisiune. Când toate cele trei promisiuni s-au rezolvat, `Promise.all` întoarce `[30, 70, 110]` în ordinea de intrare.

Folosește formularul pentru a trimite adunări cu durate între 0 și 10 secunde. Trimite o cerere lentă, apoi una rapidă. Afișajul Promise.all se referă la setul de trei cereri.

## Exemplul din consolă

Rulează `npm run trace` pentru două cereri de tip echo și `npm test` pentru verificare. Citește fiecare pereche ca [ID, numărul de cereri rămase după livrare]. Vei vedea `[r2, 1]` apoi `[r1, 0]`. Rezultatele rămân `[10, 20]` deoarece Promise.all păstrează ordinea de intrare.

## Explicație

Urmărește [cererea și răspunsul](ws-dispatcher.mjs) alături de [server](console-demo.mjs). Un ID necunoscut sau un tip neașteptat nu poate selecta apelantul. Serverul demonstrativ trimite JSON valid și răspunsuri de succes. Dacă lipsește un răspuns și conexiunea rămâne deschisă, apelantul așteaptă la nesfârșit. Continuă cu [05b](../05b-request-lifecycle/) pentru limite de timp și anulare.

## Variante

Anticipează ordinea și numărul de cereri rămase dacă serverul trimite r2 de două ori înainte de r1.

## Validare

Am verificat ordinea inversă a răspunsurilor, dimensiunea colecției de cereri rămase și ordinea rezultatelor printr-o conexiune WebSocket locală reală.

În Chrome am verificat numărul cererilor în așteptare, ordinea răspunsurilor și a rezultatelor, o sumă individuală și un al doilea set pe aceeași conexiune.

Un ID corect cu un tip de răspuns greșit lasă cererea în așteptare până la sosirea răspunsului așteptat.
