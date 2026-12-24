# Dispatcher de cereri corelate

## Sarcina ta

Implementează un dispatcher care întoarce o promisiune pentru fiecare cerere trimisă și o finalizează din răspunsul corespunzător. Tratează erorile, timeout-ul, anularea, închiderea conexiunii și oprirea fără să lași cereri sau ascultători activi.

Modifică doar `src/request-dispatcher.mjs`. Citește [specificația](../spec.md) pentru cerințele exacte.

## Pornire și examinare

Dacă o comandă pornește un server de dezvoltare, lasă-l să ruleze și folosește alt terminal pentru teste. Oprește serverul cu Ctrl+C când termini.

```sh
npm install
npm run browser
npm test
```

Transportul este un adaptor de evenimente injectat, compatibil cu browserul. Testele unitare folosesc un transport simulat pentru a produce determinist condiții de cursă; `test:integration` conectează dispatcher-ul tău, prin `createWebSocketTransport`, la un server `ws` real. Implementează doar dispatcher-ul; adaptorul furnizat deține cadrele JSON și evenimentele WebSocket.

## Verificări înainte și după modificări

Varianta `student/` este intenționat incompletă. Unele verificări eșuează până implementezi sarcina; consultă specificația pentru starea inițială așteptată. În varianta completă, verificările cerute trebuie să treacă. Rulează testele în alt terminal cât timp serverul de dezvoltare rulează.

Începe cu `npm run test:baseline` pentru a verifica infrastructura furnizată. `npm run test:objective` verifică implementarea ta; eșecurile inițiale sunt așteptate. După implementare, rulează `npm test` și verificările în browser/de build/de integrare cerute în specificație.

## Folosește clientul de browser furnizat

Rulează `npm run browser` și deschide `http://127.0.0.1:3000/`. `PORT` selectează alt port. `npm start` păstrează demonstrația originală din terminal. Deschide pagina servită de backend, nu fișierul HTML direct. Rulează pe rând proiectele cu portul implicit sau alege porturi diferite.

Conectează-te și trimite împreună o cerere lentă și una rapidă. Compară ordinea rezultatelor și numărul cererilor în așteptare. Setează întârzierea peste timeout, anulează ultima cerere, deconectează-te în timpul lucrului și închide dispatcherul. Reconectarea creează unul nou. Anularea locală încheie promise-ul apelantului, fără să oprească serverul. Browserul importă `src/request-dispatcher.mjs` real printr-o rută restrânsă, deci starterul așteaptă în continuare implementarea ta.

Clientul complet din `public/` este furnizat identic în ambele versiuni. Păstrează-l când implementezi middleware-ul, coordonatorul sau ciclul joburilor. Jurnalul afișează stările și erorile reale, inclusiv eșecurile intenționate ale starterului. Nu înlocuiește implementarea lipsă a studentului.
