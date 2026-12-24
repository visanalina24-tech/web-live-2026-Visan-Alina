// Serverul răspunde și după anularea locală. Compară momentul răspunsului cu termenul stabilit de client.
import http from "node:http";
import { readFileSync } from "node:fs";
import { WebSocket, WebSocketServer } from "ws";

const files = new Map([
  ["/", ["index.html", "text/html"]],
  ["/style.css", ["style.css", "text/css"]],
  ["/client.mjs", ["client.mjs", "text/javascript"]],
  ["/request-lifecycle.mjs", ["request-lifecycle.mjs", "text/javascript"]],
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

const wss = new WebSocketServer({ server, path: "/work", maxPayload: 1024 });
wss.on("connection", (socket) => {
  socket.on("error", () => socket.terminate());
  socket.on("message", (data) => {
    let command;
    try {
      command = JSON.parse(data);
    } catch {
      socket.close(1007);
      return;
    }
    const { id, seconds, fail } = command ?? {};
    if (
      !Number.isSafeInteger(id) ||
      !Number.isFinite(seconds) ||
      seconds < 0 ||
      seconds > 30
    ) {
      socket.close(1008);
      return;
    }
    setTimeout(() => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ id, outcome: fail ? "failed" : "completed" }));
      }
    }, seconds * 1000);
  });
});
server.listen(3017, "127.0.0.1", () => console.log("http://127.0.0.1:3017"));
