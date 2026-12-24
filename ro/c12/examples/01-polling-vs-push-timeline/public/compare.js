// Fiecare panou citește propriul canal. Compară versiunile și contoarele înainte și după o modificare.
const change = document.querySelector("#change");
const interval = document.querySelector("#interval");
const log = document.querySelector("ol");
const panels = [];
let latest = -1;
let disconnected = false;
let baseline;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function record(name, text) {
  const row = document.createElement("li");
  const time = document.createElement("time");
  time.textContent = new Date().toISOString().slice(11, 23);
  const channel = document.createElement("b");
  channel.textContent = name;
  row.append(time, channel, text);
  log.prepend(row);
  if (log.children.length > 80) {
    log.lastChild.remove();
  }
}

function label(job) {
  return `v${job.revision} · ${job.status}`;
}

function showServer(job) {
  if (job.revision <= latest) {
    return;
  }
  latest = job.revision;
  document.querySelector("#server").textContent = label(job);
  for (const panel of panels) {
    if (panel.revision < latest) {
      panel.element.classList.add("waiting");
      panel.element.querySelector(".delay").textContent = "…";
    }
  }
}

function panel(name, mode, unit) {
  const element = document
    .querySelector("template")
    .content.firstElementChild.cloneNode(true);
  element.querySelector("h2").textContent = name;
  element.querySelector(".mode").textContent = mode;
  element.querySelector(".unit").textContent = unit;
  document.querySelector(".grid").append(element);
  const view = { element, revision: -1 };
  panels.push(view);
  let count = 0;
  view.count = () => {
    element.querySelector(".count").textContent = ++count;
  };
  view.log = (text) => record(name, text);
  view.receive = (job) => {
    const delay = Date.now() - job.changedAt;
    view.log(label(job));
    if (job.revision <= view.revision) {
      return;
    }
    view.revision = job.revision;
    showServer(job);
    element.querySelector(".state").textContent = label(job);
    if (job.revision === latest) {
      element.classList.remove("waiting");
      element.querySelector(".delay").textContent =
        job.revision === baseline ? "—" : `${delay} ms`;
    }
    if (change.disabled && !disconnected && panels.every((p) => p.revision >= 0)) {
      change.disabled = false;
    }
  };
  return view;
}

const requests = "Cereri";
const short = panel("Short polling", "GET la interval fix", requests);
const long = panel("Long polling", "GET în așteptare până la 10 s", requests);
const sse = panel("EventSource", "Un flux HTTP", "Evenimente");
const ws = panel("WebSocket", "Conexiune bidirecțională", "Mesaje");

async function poll(view, url) {
  view.count();
  view.log("GET " + url);
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(response.status);
    }
    if (response.status === 204) {
      view.log("204 · timeout");
      return;
    }
    const job = await response.json();
    baseline ??= job.revision;
    view.receive(job);
  } catch {
    view.log("Cerere eșuată · reîncercare");
    await wait(1000);
  }
}

let timer;
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    await poll(short, "/jobs/1");
    schedule();
  }, Number(interval.value));
}
interval.onchange = schedule;

async function longPoll() {
  while (true) {
    await poll(long, "/jobs/1/wait?after=" + long.revision);
  }
}

const server = "Server";
change.onclick = async () => {
  try {
    const response = await fetch("/jobs/1/change", { method: "POST" });
    const job = await response.json();
    record(server, "POST · " + label(job));
    showServer(job);
  } catch {
    record(server, "Modificare neconfirmată");
  }
};
document.querySelector("#reset").onclick = () => location.reload();

await poll(short, "/jobs/1");
schedule();
longPoll();

const source = new EventSource("/jobs/1/stream");
source.onmessage = (event) => {
  sse.count();
  sse.receive(JSON.parse(event.data));
};
source.onerror = () => sse.log("Conexiune întreruptă");

const socket = new WebSocket(`ws://${location.host}/jobs/1/events`);
socket.onmessage = (event) => {
  ws.count();
  ws.receive(JSON.parse(event.data));
};
socket.onclose = () => {
  disconnected = true;
  ws.log("Deconectat · resetează pentru reconectare");
  change.disabled = true;
};
