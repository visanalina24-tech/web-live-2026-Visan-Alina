# Un flux, zece widgeturi React

## Concept demonstrat

Un singur efect gestionează obiectul EventSource din fila browserului. Redux păstrează ultimele valori. Fiecare widget se abonează la o valoare.

## Rolul exemplului în curs

Compară cele două structuri Map din 01b cu slice-ul Redux și abonamentele React Redux de aici. Fluxul poate rămâne activ după demontarea oricărui widget.

## Rulare și inspecție

Rulează aici `npm ci`, apoi `npm start`. Vite construiește clientul, iar Express îl servește la http://127.0.0.1:3013/. Deschide două file de browser, A și B. Oprește serverul cu Ctrl+C. Panoul public are propriile contoare în memorie, care se resetează la repornire.

## Ce să urmărești

1. Filtrează în Network după `/board/events`. Fiecare filă are o cerere activă. Incrementează valoarea 7 în B. În A, doar widgetul 7 se afișează din nou. Contorul numără afișările de la montare.
2. Ascunde widgetul 7 în A. Incrementează-l în B, apoi afișează-l în A. Prima afișare conține deja ultima valoare. Cererea inițială rămâne deschisă.
3. Oprește fluxul în A. Incrementează valoarea 7 în B. A păstrează valoarea din cache. Reia fluxul în A și inspectează starea primită la începutul noii cereri. Valoarea se actualizează fără reluarea apăsărilor intermediare. Oprirea fluxului afectează doar primirea actualizărilor. Poți trimite în continuare cereri POST.

## Explicație

Urmărește traseul de la `BoardStream` din [main.jsx](main.jsx) la [store.js](store.js). Serverul trimite valori absolute ambelor file. Doar fluxul actualizează Redux, deci și expeditorul numără fiecare apăsare o singură dată. Selectorul întoarce un număr. React Redux poate verifica toți cei zece selectori și programa o nouă randare doar pentru valoarea modificată. În plus, `memo` evită randarea rândurilor neschimbate când părintele comută vizibilitatea.

## Variante

Anticipează ce contoare s-ar modifica dacă fiecare widget ar selecta întregul obiect `byId`. Verifică predicția printr-o apăsare în cealaltă filă.

## Validare

Am verificat instalarea curată, compilarea și pornirea, apoi actualizarea selectivă, ascunderea și reafișarea, oprirea și reluarea fluxului și numărul de cereri în două file Chrome.
