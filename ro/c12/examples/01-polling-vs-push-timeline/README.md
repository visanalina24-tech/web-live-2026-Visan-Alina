# Polling versus push

## Concept demonstrat

Patru clienți urmăresc același job cu versiuni succesive. Compară întârzierea detectării unei modificări și traficul fiecărui client în perioadele fără modificări.

## De ce este inclus acest exemplu în curs

Aceeași pagină compară cererile GET periodice, cererile GET în așteptare, fluxul EventSource și mesajele WebSocket. Serverul așteaptă să modifici starea jobului.

## Rulare și inspecție

Rulează aici `npm ci` și `npm start`. Oprește serverul cu Ctrl+C. Rulează separat `npm test`.

## Ce să urmărești

Deschide http://127.0.0.1:3000/ și urmărește contoarele timp de zece secunde fără să apeși nimic. La short polling, cererile se repetă chiar dacă starea rămâne aceeași. La long polling, contorul începe de la două cereri deoarece prima citește starea curentă, iar a doua așteaptă. După zece secunde fără modificări, serverul răspunde cu 204, iar browserul trimite altă cerere.

Alege un interval de cinci secunde. Apasă **Schimbă starea pe server** de două ori înainte de următoarea verificare. Care panou poate sări peste o versiune chiar dacă starea finală coincide cu cea inițială? Compară versiunile și orele din jurnal. Repetă la 0,5 secunde și compară numărul de cereri.

## Explicație

[Serverul](server.mjs) înregistrează momentul fiecărei modificări. [Pagina](public/compare.js) măsoară timpul până când fiecare panou primește versiunea respectivă. Rulează ambele pe același calculator. Starea inițială nu are o întârziere măsurată. Panourile de polling numără cererile trimise, inclusiv cele în așteptare. Panourile push numără mesajele primite de aplicație, inclusiv starea inițială. Contoarele nu măsoară volumul în octeți. Resetarea reîncarcă fila și păstrează starea serverului.

## Variante

Compară cererea GET în așteptare cu [schimbul de mesaje BOSH](bosh.md). BOSH adaugă identificatori de sesiune și de cerere și folosește corpul cererilor POST pentru comunicarea bidirecțională.

## Validare

Testul automat verifică cererile GET repetate și livrarea prin WebSocket. În Chrome am verificat cele patru panouri, schimbarea intervalului, resetarea și reînnoirea cererii după expirarea timpului de așteptare.
