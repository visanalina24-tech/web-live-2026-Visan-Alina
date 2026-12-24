// Fiecare client citește doar propriul WebSocket. Compară cheia stabilă cu numărul socketului atribuit de server.
const from = document.querySelector("#from");
const to = document.querySelector("#to");
const input = document.querySelector("#text");
const clients = new Map();
const log = document.querySelector("ol");

function record(text) {
  const li = document.createElement("li");
  li.textContent = new Date().toLocaleTimeString() + " · " + text;
  log.prepend(li);
  if (log.children.length > 40) {
    log.lastChild.remove();
  }
}

function updateSend() {
  document.querySelector("form button").disabled = !clients.has(from.value);
}

function mount(key) {
  const [user, device] = key.split(":");
  const card = document
    .querySelector("template")
    .content.firstElementChild.cloneNode(true);
  card.querySelector("h2").textContent = key;
  document.querySelector("section").append(card);
  const connect = card.querySelector(".connect");
  const close = card.querySelector(".close");
  const status = card.querySelector("small");
  let current;

  function open() {
    connect.disabled = close.disabled = true;
    clients.delete(key);
    updateSend();
    status.textContent = "Conectare…";
    const socket = new WebSocket(
      `ws://${location.host}/demo?user=${user}&connectionId=${device}`,
    );
    current = socket;
    let number = "?";
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === "registered") {
        number = message.number;
        clients.set(key, socket);
        updateSend();
        connect.disabled = close.disabled = false;
        card.classList.add("live");
        status.textContent = "Conectat · socket #" + number;
        record(key + " → socket #" + number);
      } else if (message.type === "message") {
        const item = document.createElement("li");
        const sender = document.createElement("b");
        sender.textContent = message.from + " → #" + number;
        item.append(sender, message.text);
        card.querySelector("ul").prepend(item);
        record(message.from + " → " + key + " · primit #" + number);
      } else {
        record(
          key +
            " → " +
            message.to +
            (message.type === "offline" ? " · deconectat" : " · trimis"),
        );
      }
    };
    socket.onclose = (event) => {
      record(
        key + " · #" + number + (event.code === 4001 ? " înlocuit (4001)" : " închis"),
      );
      if (current !== socket) {
        return;
      }
      clients.delete(key);
      card.classList.remove("live");
      status.textContent = "Deconectat";
      connect.disabled = false;
      close.disabled = true;
      updateSend();
    };
  }
  connect.onclick = open;
  close.onclick = () => current.close();
  open();
}

for (const key of ["alice:desktop", "alice:mobile", "bob:desktop"]) {
  from.add(new Option(key, key));
  to.add(new Option(key, key));
  mount(key);
}
from.value = "bob:desktop";
from.onchange = updateSend;
document.querySelector("form").onsubmit = (event) => {
  event.preventDefault();
  const socket = clients.get(from.value);
  if (socket?.readyState === WebSocket.OPEN && input.value.trim()) {
    socket.send(JSON.stringify({ to: to.value, text: input.value.trim() }));
    input.select();
  }
};
