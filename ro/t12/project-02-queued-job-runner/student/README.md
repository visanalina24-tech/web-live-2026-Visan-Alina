# Runner de joburi în coadă

## Sarcina ta

Conectează cererile de export acceptate la worker-ul BullMQ furnizat. Urmărește progresul și rezultatul final pentru fiecare proprietar și împiedică evenimentele întârziate să schimbe un job deja terminat.

Modifică doar `src/job-lifecycle.js`. Citește [specificația](../spec.md) pentru cerințele exacte.

## Pornire și examinare

Dacă o comandă pornește un server de dezvoltare, lasă-l să ruleze și folosește alt terminal pentru teste. Oprește serverul cu Ctrl+C când termini.

Suita unitară folosește dubluri deterministe injectate pentru coadă/worker. Verificarea separată de integrare necesită Redis real și nu revine niciodată la acele dubluri.

```sh
npm install
npm test
podman compose up -d redis
REDIS_URL=redis://127.0.0.1:6387 npm run test:integration
REDIS_URL=redis://127.0.0.1:6387 npm start
podman compose down
```

Exemplele HTTP folosesc `X-Session-Id: alice-session`. Proiectul demonstrează semantica acceptării și ciclului de viață, nu operații Redis de producție sau execuție exact o dată.

## Verificări înainte și după modificări

Varianta `student/` este intenționat incompletă. Unele verificări eșuează până implementezi sarcina; consultă specificația pentru starea inițială așteptată. În varianta completă, verificările cerute trebuie să treacă. Rulează testele în alt terminal cât timp serverul de dezvoltare rulează.

Începe cu `npm run test:baseline` pentru a verifica infrastructura furnizată. `npm run test:objective` verifică implementarea ta; eșecurile inițiale sunt așteptate. După implementare, rulează `npm test` și verificările în browser/de build/de integrare cerute în specificație.

## Folosește clientul de browser furnizat

Pornește Redis conform instrucțiunilor, rulează `REDIS_URL=redis://127.0.0.1:6387 npm start` și deschide `http://127.0.0.1:3000/`. Deschide pagina servită de backend, nu fișierul HTML direct. Rulează pe rând proiectele cu portul implicit sau alege porturi diferite.

Pornește Redis și API-ul, trimite un export și inspectează ID-ul jobului și starea. Clientul actualizează starea prin HTTP la fiecare jumătate de secundă până la finalizare/eșec sau 30 de secunde; poți opri verificarea sau actualiza manual. Workerul furnizat este rapid, deci poți rata progresul intermediar. Alege celălalt utilizator și actualizează același ID pentru a observa ascunderea jobului. Folosește `fail-report` pentru eșec. Clientul utilizează API-ul HTTP existent, fără un canal WebSocket nou pentru progres.

Clientul complet din `public/` este furnizat identic în ambele versiuni. Păstrează-l când implementezi middleware-ul, coordonatorul sau ciclul joburilor. Jurnalul afișează stările și erorile reale, inclusiv eșecurile intenționate ale starterului. Nu înlocuiește implementarea lipsă a studentului.
