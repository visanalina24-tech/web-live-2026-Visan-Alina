// Urmărește trei actualizări într-un răspuns HTTP. Liniile goale separă evenimentele, iar la închidere se oprește temporizatorul.
import express from "express";
import { fileURLToPath } from "node:url";

const app = express();
app.get("/", (_, res) =>
  res.sendFile(fileURLToPath(new URL("./index.html", import.meta.url))),
);
app.get("/events", (_, res) => {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
  res.flushHeaders();

  let percent = 0;
  function publish() {
    const event = percent === 100 ? "completed" : "progress";
    res.write(`event: ${event}\ndata: ${percent}\n\n`);
    if (event === "completed") {
      res.end();
    }
    percent += 50;
  }

  const timer = setInterval(publish, 1000);
  res.on("close", () => clearInterval(timer));
  publish();
});

// Un panou public. Fiecare filă primește starea curentă înainte de actualizări.
const values = Array(10).fill(0);
const streams = new Set();

app.get("/board", (_, res) =>
  res.sendFile(fileURLToPath(new URL("./board.html", import.meta.url))),
);
app.get("/board/events", (_, res) => {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
  res.write(`event: snapshot\ndata: ${JSON.stringify(values)}\n\n`);
  streams.add(res);
  res.on("close", () => streams.delete(res));
});

app.post("/board/:id/increment", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > values.length) {
    return res.sendStatus(404);
  }

  const change = { id, value: ++values[id - 1] };
  for (const stream of streams) {
    stream.write(`event: changed\ndata: ${JSON.stringify(change)}\n\n`);
  }
  res.sendStatus(204);
});

app.listen(3012, "127.0.0.1", () => console.log("http://127.0.0.1:3012"));
