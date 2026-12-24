// Match two reversed replies on one socket. Follow the IDs, the type check and the shrinking map.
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
      // Register the caller before handing the message to the socket.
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
