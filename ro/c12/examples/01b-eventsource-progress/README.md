# Progresul exportului cu EventSource

## Concept demonstrat

Un răspuns HTTP livrează mai multe evenimente cu nume.

## Rolul exemplului în curs

Pentru a urmări exportul ai nevoie de actualizări de la server. Poți trimite comenzi prin cereri HTTP separate.

## Rulare și inspecție

Rulează aici `npm ci` și `npm start`. Deschide http://127.0.0.1:3012/ cu înregistrarea activată în panoul Network.

## Ce să urmărești

Selectează unica cerere `/events` și inspectează fila EventStream. Urmărește `progress` la 0% și 50%, apoi `completed` la 100%.

## Explicație

Fiecare conexiune simulează un export nou. Serverul oprește temporizatorul la închiderea răspunsului. Browserul închide obiectul EventSource la final pentru a evita o nouă abonare.

## Variante

Anticipează ce vei vedea la reîncărcarea paginii. Exemplul nu păstrează jobul sau istoricul evenimentelor.

## Validare

Chrome în modul headless a afișat cele trei evenimente în ordine, cu o singură cerere pentru flux în șase secunde.

## Panou comun

Cu același server pornit, deschide http://127.0.0.1:3012/board în două file. Fiecare filă reprezintă un utilizator al unui panou public păstrat în memorie. Exemplul nu folosește conturi.

1. Filtrează în Network după `/board/events`. Numără un flux pe filă pentru zece widgeturi.
2. Apasă **+1** la widgetul 7 în B. În A, doar la rândul 7 ar trebui să crească numărul de afișări.
3. Ascunde widgetul 7 în A și incrementează-l din nou în B. Afișează-l în A. Noul rând ar trebui să apară o singură dată cu ultima valoare din B, fără o nouă cerere pentru flux.

Compară `apply` și `mount` din [board.html](board.html). Valoarea rămâne în memorie după eliminarea rândului. Pagina gestionează fluxul. La reconectare primești starea curentă, deci poți pierde evenimente intermediare. Repornirea serverului resetează panoul.

Verificat în două file Chrome cu un flux pentru fiecare, inclusiv actualizarea în lipsa rândului și remontarea acestuia.
