# Răspuns HTTP către WebSocket

## Sarcina ta

Acceptă o comandă prin HTTP și livrează rezultatul ulterior clientului WebSocket corect. Asociază rezultatele după ID-ul cererii și tratează deconectările, socket-urile înlocuite, rezultatele duplicate și eșecurile.

Modifică doar `src/reply-coordinator.js`. Citește [specificația](../spec.md) pentru cerințele exacte.

## Pornire și examinare

Dacă o comandă pornește un server de dezvoltare, lasă-l să ruleze și folosește alt terminal pentru teste. Oprește serverul cu Ctrl+C când termini.

```sh
npm install
npm start
npm test
```

Comenzile HTTP folosesc `X-Session-Id: alice-session`. Clienții WebSocket se conectează la `/replies?session=alice-session`, apoi înregistrează un `connectionId` delimitat. Acesta este un registru didactic într-un singur proces, nu un sistem distribuit de livrare.

## Verificări înainte și după modificări

Varianta `student/` este intenționat incompletă. Unele verificări eșuează până implementezi sarcina; consultă specificația pentru starea inițială așteptată. În varianta completă, verificările cerute trebuie să treacă. Rulează testele în alt terminal cât timp serverul de dezvoltare rulează.

Începe cu `npm run test:baseline` pentru a verifica infrastructura furnizată. `npm run test:objective` verifică implementarea ta; eșecurile inițiale sunt așteptate. După implementare, rulează `npm test` și verificările în browser/de build/de integrare cerute în specificație.

## Folosește clientul de browser furnizat

Rulează `npm start` și deschide `http://127.0.0.1:3000/`. Deschide pagina servită de backend, nu fișierul HTML direct. Rulează pe rând proiectele cu portul implicit sau alege porturi diferite.

Alege utilizatorul didactic, conectează-te și așteaptă înregistrarea, apoi trimite numere separate prin virgulă. Jurnalul separă acceptarea HTTP 202 de mesajele WebSocket și afișează ID-ul cererii. Deschide altă filă cu celălalt utilizator pentru a compara rezultate independente. Deconectează sau înlocuiește aceeași combinație utilizator/ID de conexiune. Identitățile sunt fixture-urile didactice existente, nu API-ul cu tokenuri din Tutorialul 11.

Clientul complet din `public/` este furnizat identic în ambele versiuni. Păstrează-l când implementezi middleware-ul, coordonatorul sau ciclul joburilor. Jurnalul afișează stările și erorile reale, inclusiv eșecurile intenționate ale starterului. Nu înlocuiește implementarea lipsă a studentului.
