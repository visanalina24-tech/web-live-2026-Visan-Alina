// Urmărește un job de la acceptare până la progresul raportat de worker. Compară starea HTTP și fluxul pentru același ID.
import { EventEmitter } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import express from "express";
import IORedis from "ioredis";
import { Queue, Worker } from "bullmq";

export function createJobService({
  redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6387",
  queueName = `lecture-jobs-${process.pid}`,
  stepMs = 0,
} = {}) {
  const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
  const queue = new Queue(queueName, { connection });
  const projections = new Map();
  const updates = new EventEmitter();

  function publish(job, status, progress, extra = {}) {
    const id = String(job.id);
    // Verifică tranziția înainte de publicarea stării prin HTTP și SSE.
    const current = projections.get(id);
    if (current?.status === "completed" || current?.status === "failed") {
      return;
    }
    if (
      status === "active" &&
      current?.status === "active" &&
      progress <= current.progress
    ) {
      return;
    }
    const view = {
      id,
      status,
      progress: Math.max(current?.progress ?? 0, progress),
      ...extra,
    };
    projections.set(id, view);
    updates.emit(id, view);
  }

  const worker = new Worker(
    queueName,
    async (job) => {
      publish(job, "active", 0);
      await wait(stepMs);
      await job.updateProgress(50);
      await wait(stepMs);
      return { message: `Processed ${job.data.name}` };
    },
    { connection },
  );
  worker.on("progress", (job, percent) => publish(job, "active", percent));
  worker.on("completed", (job, result) => publish(job, "completed", 100, { result }));
  worker.on("failed", (job) => {
    if (job) {
      publish(job, "failed", job.progress ?? 0, { error: "job_failed" });
    }
  });

  const app = express();

  app.use(express.json());

  app.get("/", (_, res) => res.sendFile("index.html", { root: import.meta.dirname }));

  app.post("/jobs", async (req, res) => {
    const job = await queue.add("process", { name: req.body?.name ?? "item" });
    const id = String(job.id);
    const accepted = { id, status: "queued", progress: 0 };
    // Workerul poate porni înainte de revenirea din queue.add.
    if (!projections.has(id)) {
      projections.set(id, accepted);
    }
    res.location(`/jobs/${id}`).status(202).json(accepted);
  });

  app.get("/jobs/:id", (req, res) => {
    const view = projections.get(req.params.id);
    if (!view) {
      return res.sendStatus(404);
    }
    res.json(view);
  });

  app.get("/jobs/:id/events", (req, res) => {
    const { id } = req.params;
    if (!projections.has(id)) {
      return res.sendStatus(404);
    }
    res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
    function send(view) {
      res.write(`data: ${JSON.stringify(view)}\n\n`);
      if (["completed", "failed"].includes(view.status)) {
        res.end();
      }
    }
    updates.on(id, send);
    res.on("close", () => updates.off(id, send));
    // La abonare, rezultatul final poate fi deja disponibil.
    send(projections.get(id));
  });

  return {
    app,
    queue,
    worker,
    projections,
    async close() {
      await worker.close();
      await queue.close();
      await connection.quit();
    },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const service = createJobService({ stepMs: 1000 });
  await Promise.all([service.queue.waitUntilReady(), service.worker.waitUntilReady()]);
  service.app.listen(3014, "127.0.0.1", () => console.log("http://127.0.0.1:3014"));
}
