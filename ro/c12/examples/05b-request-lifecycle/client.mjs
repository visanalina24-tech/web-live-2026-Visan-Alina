// Urmărește o cerere activă. Jurnalul observă socketul chiar și după dezabonarea dispatcher-ului.
import { start } from "./request-lifecycle.mjs";

const socket = new WebSocket(`ws://${location.host}/work`);
const get = (id) => document.getElementById(id);
const form = document.querySelector("form");
const timeline = document.querySelector("ol");
const origin = performance.now();
let sequence = 0;
let current;
let disposed = false;

function log(text, late = false) {
  const item = document.createElement("li");
  const time = document.createElement("time");
  time.textContent = ((performance.now() - origin) / 1000).toFixed(3) + " s";
  item.append(time, text);
  item.classList.toggle("late", late);
  timeline.append(item);
  timeline.scrollTop = timeline.scrollHeight;
}

function render() {
  const open = socket.readyState === WebSocket.OPEN;
  const state = current?.request.inspect();
  const pending = state?.outcome === "pending";
  get("pending").textContent = Number(pending);
  get("timers").textContent = state?.timers ?? 0;
  get("listeners").textContent = state?.listeners ?? 0;
  if (state) {
    get("outcome").textContent = `r${current.id} · ${state.outcome}`;
    get("outcome").dataset.state = state.outcome;
  }
  get("send").disabled = !open || disposed || pending;
  get("cancel").disabled = !pending;
  get("disconnect").disabled = !open;
  get("dispose").disabled = !open || disposed;
  for (const field of form.querySelectorAll("input,select")) {
    field.disabled = pending || disposed || !open;
  }
}

function receive(event) {
  const { id, outcome } = JSON.parse(event.data);
  if (id !== current?.id || !current.request.finish(outcome)) {
    log(`r${id} · Răspuns întârziat ignorat`, true);
  }
}

function closePending() {
  current?.request.finish("closed");
}

socket.addEventListener("message", (event) => {
  const { id, outcome } = JSON.parse(event.data);
  log(`← r${id} · ${outcome}`);
});
socket.addEventListener("message", receive);
socket.addEventListener("close", closePending);
socket.onopen = () => {
  get("status").textContent = "WebSocket · conectat";
  log(get("status").textContent);
  render();
};
socket.onclose = () => {
  get("status").textContent = "WebSocket · închis";
  log(get("status").textContent);
  render();
};

form.onsubmit = (event) => {
  event.preventDefault();
  if (get("send").disabled) {
    return;
  }
  const id = ++sequence;
  const seconds = get("delay").valueAsNumber;
  const timeout = get("timeout").valueAsNumber;
  const fail = get("response").value === "failed";
  const controller = new AbortController();
  const request = start(controller.signal, timeout * 1000, (reason) => {
    log(`r${id} · ${reason} · resurse eliberate`);
    render();
  });
  current = { id, controller, request };
  render();
  socket.send(JSON.stringify({ id, seconds, fail }));
  log(`→ r${id} · server ${seconds} s · timeout ${timeout} s`);
};

get("cancel").onclick = () => current.controller.abort();
get("disconnect").onclick = () => socket.close();
get("dispose").onclick = () => {
  disposed = true;
  socket.removeEventListener("message", receive);
  socket.removeEventListener("close", closePending);
  current?.request.finish("disposed");
  log("Dispatcher dezabonat · resetează pentru a trimite din nou");
  render();
};
get("reset").onclick = () => location.reload();
render();
