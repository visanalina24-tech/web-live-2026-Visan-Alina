// Asociază două răspunsuri sosite în ordine inversă pe același socket. Urmărește ID-urile, verificarea tipului și dimensiunea hărții.
export class Dispatcher {
  #pending = new Map();
  #sequence = 0;

  constructor(socket) {
    this.socket = socket;
    socket.addEventListener("message", ({ data }) => {
      const reply = JSON.parse(data);
      const entry = this.#pending.get(reply.requestId);
      if (!entry || reply.type !== entry.expected) {
        return;
      }
      this.#pending.delete(reply.requestId);
      entry.resolve(reply.result);
    });
    socket.addEventListener("close", () => {
      for (const entry of this.#pending.values()) {
        entry.reject(new Error("transport_closed"));
      }
      this.#pending.clear();
    });
  }

  request(type, payload) {
    const requestId = `r${++this.#sequence}`;
    return new Promise((resolve, reject) => {
      // Înregistrează apelantul înainte să trimiți mesajul prin socket.
      this.#pending.set(requestId, { expected: `${type}.completed`, resolve, reject });
      this.socket.send(JSON.stringify({ type, requestId, payload }));
    });
  }

  get pendingIds() {
    return [...this.#pending.keys()];
  }

  get pendingCount() {
    return this.#pending.size;
  }
}
