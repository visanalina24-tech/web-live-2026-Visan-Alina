import express from "express";

const app = express();
app.use(express.static("dist"));

// Un panou public. Fiecare filă primește starea curentă înainte de actualizări.
const values = Array(10).fill(0);
const streams = new Set();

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

app.listen(3013, "127.0.0.1", () => console.log("http://127.0.0.1:3013"));
