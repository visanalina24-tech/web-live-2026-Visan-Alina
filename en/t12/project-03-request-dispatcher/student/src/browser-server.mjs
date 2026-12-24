import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { WebSocketServer } from "ws";

// Serve only supplied client assets and the three modules it needs.
const assets = new Map([
  ["/", ["../public/index.html", "text/html"]],
  ["/styles.css", ["../public/styles.css", "text/css"]],
  ["/client.js", ["../public/client.js", "text/javascript"]],
  ["/ui.js", ["../public/ui.js", "text/javascript"]],
  ...["request-dispatcher.mjs", "websocket-transport.mjs", "public-errors.mjs"]
    .map((name) => [`/modules/${name}`, [`./${name}`, "text/javascript"]])
]);
const server = createServer(async (request, response) => {
  const asset = assets.get(new URL(request.url, "http://localhost").pathname);
  if (request.method !== "GET" || !asset) { response.writeHead(404).end(); return; }
  try {
    const content = await readFile(new URL(asset[0], import.meta.url));
    response.writeHead(200, { "Content-Type": `${asset[1]}; charset=utf-8`, "Cache-Control": "no-store" });
    response.end(content);
  } catch { response.writeHead(500).end(); }
});
const sockets = new WebSocketServer({ server, path: "/socket" });
sockets.on("connection", (socket) => {
  const timers = new Set();
  socket.on("message", (frame) => {
    let command;
    try { command = JSON.parse(frame.toString()); } catch { return; }
    if (command.type !== "calculation" || typeof command.requestId !== "string") return;
    const value = Number(command.payload?.value);
    const delay = Number(command.payload?.delay);
    if (!Number.isFinite(value) || !Number.isFinite(delay) || delay < 0 || delay > 5000) {
      socket.send(JSON.stringify({ type: "calculation.failed", requestId: command.requestId, error: { code: "invalid_calculation", message: "Invalid calculation" } }));
      return;
    }
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (socket.readyState === socket.OPEN) socket.send(JSON.stringify({ type: "calculation.completed", requestId: command.requestId, result: value * 2 }));
    }, delay);
    timers.add(timer);
  });
  socket.on("close", () => { for (const timer of timers) clearTimeout(timer); timers.clear(); });
  socket.on("error", () => {});
});
server.listen(Number(process.env.PORT ?? 3000), "127.0.0.1", () => {
  console.log(`Browser client: http://127.0.0.1:${server.address().port}`);
});
function close() {
  for (const socket of sockets.clients) socket.terminate();
  sockets.close();
  server.close();
}
process.once("SIGINT", close);
process.once("SIGTERM", close);
