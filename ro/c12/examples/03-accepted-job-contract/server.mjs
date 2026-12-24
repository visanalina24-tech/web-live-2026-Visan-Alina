// Urmărește când poate serverul să trimită 202. Doar adăugarea reușită în coadă creează o adresă pentru stare.
import crypto from "node:crypto";
import express from "express";

export function createApp({ queue }) {
  const app = express();

  const jobs = new Map();
  app.use(express.static(import.meta.dirname + "/public"));
  app.use(express.json());

  app.post("/exports", async (req, res, next) => {
    try {
      const format = req.body?.format ?? "csv";
      const job = await queue.add("export", { format }, req.body?.simulation);
      const view = { id: String(job.id), status: "queued" };
      jobs.set(view.id, view);
      res.location(`/jobs/${job.id}`).status(202).json(view);
    } catch (error) {
      next(error);
    }
  });

  app.get("/jobs/:id", (req, res) => {
    const job = jobs.get(req.params.id);
    if (!job) {
      return res.status(404).json({ error: "not_found" });
    }
    res.json(job);
  });

  app.use((_error, _req, res, _next) =>
    res.status(503).json({ error: "queue_unavailable" }),
  );
  return app;
}

export const demoQueue = {
  async add(_name, _data, simulation) {
    if (simulation?.fail === true) {
      throw new Error("offline");
    }
    return { id: crypto.randomUUID() };
  },
};

if (import.meta.url === `file://${process.argv[1]}`) {
  createApp({ queue: demoQueue }).listen(3015, "127.0.0.1", () =>
    console.log("http://127.0.0.1:3015"),
  );
}
