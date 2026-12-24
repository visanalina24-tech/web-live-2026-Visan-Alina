// Livrează mesajul după utilizator și conexiune. Urmărește cum cheia rămâne aceeași după înlocuirea socketului.
import http from "node:http";
import { readFileSync } from "node:fs";
import { WebSocket, WebSocketServer } from "ws";

export function createService() {
  const files = new Map([
    ["/", ["index.html", "text/html"]],
    ["/style.css", ["style.css", "text/css"]],
    ["/messages.js", ["messages.js", "text/javascript"]],
  ]);
  const server = http.createServer((req, res) => {
    const file = files.get(req.url);
    if (!file) {
      res.writeHead(404).end();
      return;
    }
    const [name, type] = file;
    res.writeHead(200, { "Content-Type": type + "; charset=utf-8" });
    res.end(readFileSync(new URL(name, import.meta.url)));
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  const registry = new Map();
  const key = (userId, connectionId) => `${userId}:${connectionId}`;
  let serial = 0;

  function send(userId, connectionId, message) {
    const target = registry.get(key(userId, connectionId));
    if (target?.readyState !== WebSocket.OPEN) {
      return false;
    }
    target.send(JSON.stringify(message));
    return true;
  }

  server.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url, "http://localhost");
    // Identități simulate local. În aplicații reale identifici utilizatorul din sesiunea autentificată.
    const demo = url.pathname === "/demo";
    const userId = demo ? url.searchParams.get("user") : request.headers["x-user-id"];
    const connectionId = url.searchParams.get("connectionId");
    const valid = (value) =>
      typeof value === "string" && /^[a-zA-Z0-9_-]{1,32}$/.test(value);
    if (!valid(userId) || !valid(connectionId)) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) =>
      wss.emit("connection", ws, { userId, connectionId, demo }),
    );
  });

  wss.on("connection", (socket, { userId, connectionId, demo }) => {
    const registryKey = key(userId, connectionId);
    const previous = registry.get(registryKey);
    registry.set(registryKey, socket);
    previous?.close(4001, "replaced");

    socket.on("error", () => socket.terminate());
    socket.on("close", () => {
      // O închidere întârziată aparține socketului vechi.
      if (registry.get(registryKey) === socket) {
        registry.delete(registryKey);
      }
    });

    if (demo) {
      send(userId, connectionId, { type: "registered", number: ++serial });
      socket.on("message", (data) => {
        if (registry.get(registryKey) !== socket) {
          return;
        }
        let message;
        try {
          message = JSON.parse(data);
        } catch {
          socket.close(1007);
          return;
        }
        if (
          typeof message?.text !== "string" ||
          !message.text.trim() ||
          message.text.length > 200 ||
          typeof message.to !== "string" ||
          !/^[\w-]{1,32}:[\w-]{1,32}$/.test(message.to)
        ) {
          socket.close(1008);
          return;
        }
        const [user, device] = message.to.split(":");
        const sent = send(user, device, {
          type: "message",
          from: registryKey,
          text: message.text,
        });
        send(userId, connectionId, { type: sent ? "sent" : "offline", to: message.to });
      });
    }
  });

  return {
    server,
    registry,
    send,
    close: () =>
      new Promise((resolve) => {
        for (const socket of wss.clients) {
          socket.terminate();
        }
        wss.close(() => server.close(resolve));
      }),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const service = createService();
  service.server.listen(3000, "127.0.0.1", () => console.log("http://127.0.0.1:3000"));
}
