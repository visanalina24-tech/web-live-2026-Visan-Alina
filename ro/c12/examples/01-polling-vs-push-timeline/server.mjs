// Compară patru moduri de a urmări un job. Toate mecanismele folosesc același moment al modificării.
import http from "node:http";
import express from "express";
import { WebSocketServer } from "ws";

export function createService() {
  const app = express();
  const server = http.createServer(app);
  const sockets = new Set();
  const streams = new Set();
  const waiting = new Set();
  let job = { id: "1", status: "running", revision: 0, changedAt: Date.now() };
  let pollCount = 0;

  app.use(express.static(import.meta.dirname + "/public"));
  app.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  app.get("/jobs/1", (_req, res) => {
    pollCount += 1;
    res.json(job);
  });

  app.get("/jobs/1/wait", (req, res) => {
    // Recuperează modificările apărute între două cereri succesive.
    if (Number(req.query.after) !== job.revision) {
      return res.json(job);
    }
    waiting.add(res);
    const timer = setTimeout(() => res.sendStatus(204), 10000);
    res.on("close", () => {
      clearTimeout(timer);
      waiting.delete(res);
    });
  });

  function sendEvent(res) {
    res.write(`data: ${JSON.stringify(job)}\n\n`);
  }

  app.get("/jobs/1/stream", (_req, res) => {
    res.type("text/event-stream");
    streams.add(res);
    sendEvent(res);
    res.on("close", () => streams.delete(res));
  });

  const wss = new WebSocketServer({ server, path: "/jobs/1/events" });
  wss.on("connection", (socket) => {
    sockets.add(socket);
    socket.send(JSON.stringify(job));
    socket.on("close", () => sockets.delete(socket));
  });

  function change(status) {
    job = { id: "1", status, revision: job.revision + 1, changedAt: Date.now() };
    for (const res of waiting) {
      res.json(job);
    }
    waiting.clear();
    streams.forEach(sendEvent);
    for (const socket of sockets) {
      socket.send(JSON.stringify(job));
    }
  }

  app.post("/jobs/1/change", (_req, res) => {
    change(job.status === "running" ? "completed" : "running");
    res.json(job);
  });

  return {
    server,
    complete: () => change("completed"),
    metrics: () => ({ pollCount, connections: sockets.size }),
    close() {
      for (const res of [...waiting, ...streams]) {
        res.end();
      }
      for (const socket of sockets) {
        socket.terminate();
      }
      return new Promise((resolve) => wss.close(() => server.close(resolve)));
    },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const service = createService();
  service.server.listen(3000, "127.0.0.1", () => console.log("http://127.0.0.1:3000"));
}
