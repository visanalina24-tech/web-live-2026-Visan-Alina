// Citește ID-urile în așteptare din dispatcher. Compară ordinea sosirii mesajelor cu ordinea promisiunilor transmise către Promise.all.
import { Dispatcher } from "./ws-dispatcher.mjs";

const socket = new WebSocket(`ws://${location.host}/sum`);
const dispatcher = new Dispatcher(socket);
const form = document.querySelector("form");
const batch = document.querySelector("#batch");
const status = document.querySelector("#status");
const log = document.querySelector("#log");
const all = document.querySelector("#all");
const rows = new Map();
let arrival = 0;

function record(text, received = false) {
  const item = document.createElement("li");
  const time = document.createElement("time");
  time.textContent = new Date().toISOString().slice(11, 23);
  item.append(time, text);
  item.classList.toggle("received", received);
  log.append(item);
  log.scrollTop = log.scrollHeight;
}

function row(table, ...values) {
  const tr = document.querySelector(table).insertRow();
  for (const value of values) {
    tr.insertCell().textContent = value;
  }
  return tr;
}

function refresh() {
  const pending = document.querySelector("#pending");
  pending.replaceChildren();
  for (const id of dispatcher.pendingIds) {
    const { sum, seconds } = rows.get(id);
    row("#pending", id, sum, seconds + " s");
  }
  document.querySelector("#count").textContent = dispatcher.pendingCount;
  document.querySelector("#empty").hidden = dispatcher.pendingCount > 0;
  form.querySelector("button").disabled = socket.readyState !== WebSocket.OPEN;
  batch.disabled = socket.readyState !== WebSocket.OPEN || dispatcher.pendingCount > 0;
}

socket.onopen = () => {
  status.textContent = "WebSocket · conectat";
  refresh();
};
socket.onclose = () => {
  status.textContent = "Deconectat · reîncarcă pagina";
  refresh();
};

socket.addEventListener("message", (event) => {
  const { requestId, type, result } = JSON.parse(event.data);
  record(`← ${requestId}  ${type}  ${result}`, true);
});

async function submit(a, b, seconds) {
  const promise = dispatcher.request("sum", { a, b, seconds });
  const id = dispatcher.pendingIds.at(-1);
  const sum = `${a} + ${b}`;
  const tr = row("#results", id, sum, "…", "—");
  rows.set(id, { sum, seconds });
  record(`→ ${id}  sum  ${sum}  (${seconds} s)`);
  refresh();
  try {
    const result = await promise;
    tr.cells[2].textContent = result;
    tr.cells[3].textContent = "#" + ++arrival;
    tr.className = "done";
    return result;
  } catch {
    tr.cells[2].textContent = "Închis";
    return null;
  } finally {
    rows.delete(id);
    refresh();
  }
}

form.onsubmit = (event) => {
  event.preventDefault();
  submit(...Array.from(form.querySelectorAll("input"), (input) => input.valueAsNumber));
};

batch.onclick = async () => {
  document.querySelector("#results").replaceChildren();
  log.replaceChildren();
  arrival = 0;
  all.textContent = "…";
  const values = await Promise.all([
    submit(10, 20, 5),
    submit(30, 40, 1),
    submit(50, 60, 3),
  ]);
  all.textContent = values.includes(null) ? "—" : JSON.stringify(values);
};
