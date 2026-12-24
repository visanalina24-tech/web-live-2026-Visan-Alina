const words = {"pending": "În așteptare", "disconnected": "Deconectat", "connecting": "Conectare", "connected": "Conectat", "error": "Eroare de conexiune", "absent": "Fără conexiune", "request": "Cerere", "resolved": "Rezolvat", "rejected": "Respins", "disposed": "Dispatcher închis; reconectează-te"};
import { api, log, action, run } from "./ui.js";
import { createRequestDispatcher } from "/modules/request-dispatcher.mjs";
import { createWebSocketTransport } from "/modules/websocket-transport.mjs";
import { publicError } from "/modules/public-errors.mjs";
let socket, transport, dispatcher, latest;
let sequence = 0;
const state = document.querySelector("#state");
const pending = document.querySelector("#pending");
const render = () => { pending.textContent = `${words.pending}: ${dispatcher?.pendingCount ?? 0}`; };
function dispose() { if (dispatcher) { dispatcher.dispose(); state.textContent = words.disposed; } transport?.dispose(); render(); }
function disconnect() { socket?.close(); state.textContent = words.disconnected; }
action(document.querySelector("#connect"), () => {
  dispose(); disconnect();
  const current = new WebSocket(`${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/socket`);
  socket = current; state.textContent = words.connecting;
  current.addEventListener("open", () => {
    if (socket !== current) { current.close(); return; }
    transport = createWebSocketTransport(current);
    dispatcher = createRequestDispatcher({ transport, nextId: () => `browser-${++sequence}`, makeError: publicError });
    state.textContent = words.connected; render();
  });
  current.addEventListener("close", () => { if (socket === current) { state.textContent = words.disconnected; setTimeout(() => { if (socket === current) { transport?.dispose(); render(); } }, 0); } });
  current.addEventListener("error", () => log(words.error));
});
function send(value, delay, timeout) {
  if (!dispatcher || socket?.readyState !== WebSocket.OPEN) { log(words.absent); return; }
  const current = dispatcher;
  const controller = new AbortController(); latest = controller;
  const label = `${words.request} ${sequence + 1}`;
  log(label, { value, delay, timeout });
  current.dispatch("calculation", { value, delay }, { timeoutMs: timeout, signal: controller.signal }).then(
    (result) => log(`${label}: ${words.resolved}`, result),
    (error) => log(`${label}: ${words.rejected}`, { code: error.code, message: error.message })
  ).finally(render);
  render();
}
document.querySelector("#dispatch").addEventListener("submit", (event) => {
  event.preventDefault(); send(Number(document.querySelector("#value").value), Number(document.querySelector("#delay").value), Number(document.querySelector("#timeout").value));
});
action(document.querySelector("#pair"), () => { send(2, 600, 2000); send(5, 50, 2000); });
action(document.querySelector("#cancel"), () => latest?.abort());
action(document.querySelector("#dispose"), dispose);
action(document.querySelector("#disconnect"), disconnect);
addEventListener("pagehide", () => { dispose(); disconnect(); });
