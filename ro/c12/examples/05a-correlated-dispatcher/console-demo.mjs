// Serverul așteaptă două cereri pentru a controla ordinea răspunsurilor. Compară ordinea mesajelor cu rezultatul Promise.all.
import { once } from "node:events";
import { WebSocket, WebSocketServer } from "ws";
import { Dispatcher } from "./ws-dispatcher.mjs";

export async function runPair() {
  const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  await once(server, "listening");

  server.on("connection", (peer) => {
    const pair = [];
    peer.on("message", (data) => {
      pair.push(JSON.parse(data));
      if (pair.length < 2) {
        return;
      }
      for (const { type, requestId, payload } of pair.reverse()) {
        peer.send(
          JSON.stringify({ type: `${type}.completed`, requestId, result: payload }),
        );
      }
    });
  });

  const socket = new WebSocket(`ws://127.0.0.1:${server.address().port}`);
  try {
    await once(socket, "open");
    const dispatcher = new Dispatcher(socket);
    const arrivals = [];
    socket.on("message", (data) =>
      arrivals.push([JSON.parse(data).requestId, dispatcher.pendingCount]),
    );
    const first = dispatcher.request("echo", 10);
    const second = dispatcher.request("echo", 20);
    const results = await Promise.all([first, second]);
    return { arrivals, results };
  } finally {
    socket.close();
    server.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(await runPair());
}
