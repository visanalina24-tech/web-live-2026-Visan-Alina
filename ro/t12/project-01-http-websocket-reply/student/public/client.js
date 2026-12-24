const words = {"disconnected": "Deconectat", "connecting": "Conectare", "registered": "Înregistrat", "error": "Eroare de conexiune"};
import { api, log, action, run } from "./ui.js";
let socket;
let registeredUser;
let registeredConnection;
const state = document.querySelector("#state");
const submit = document.querySelector("#submit");
function disconnect() { registeredUser = null; submit.disabled = true; socket?.close(); state.textContent = words.disconnected; }
action(document.querySelector("#disconnect"), disconnect);
for (const id of ["user", "connection-id"]) document.querySelector(`#${id}`).addEventListener("change", disconnect);
action(document.querySelector("#connect"), () => {
  disconnect();
  const user = document.querySelector("#user").value;
  const connectionId = document.querySelector("#connection-id").value;
  const current = new WebSocket(`${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/replies?session=${encodeURIComponent(user)}`);
  socket = current; state.textContent = words.connecting;
  current.addEventListener("open", () => current.send(JSON.stringify({ type: "register", connectionId })));
  current.addEventListener("message", (event) => {
    if (socket !== current) return;
    const message = JSON.parse(event.data); log("WebSocket", message);
    if (message.type === "registered") { registeredUser = user; registeredConnection = connectionId; submit.disabled = false; state.textContent = words.registered; }
  });
  current.addEventListener("close", (event) => { log("WebSocket close", { code: event.code }); if (socket === current) { registeredUser = null; submit.disabled = true; state.textContent = words.disconnected; } });
  current.addEventListener("error", () => log(words.error));
});
document.querySelector("#calculate").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!registeredUser) return;
  const values = document.querySelector("#values").value.split(",").map((item) => item.trim() === "" ? null : Number(item));
  run(submit, () => api("/api/calculations", { method: "POST", headers: { "Content-Type": "application/json", "X-Session-Id": registeredUser }, body: JSON.stringify({ operation: "sum", values, connectionId: registeredConnection }) })).finally(() => { submit.disabled = !registeredUser; });
});
addEventListener("pagehide", disconnect);
