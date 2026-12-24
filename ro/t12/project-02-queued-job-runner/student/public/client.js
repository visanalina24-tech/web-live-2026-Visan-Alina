const words = {"stopped": "Verificare oprită", "limit": "Verificare oprită după 30 de secunde; actualizează manual"};
import { api, log, action, run } from "./ui.js";
let timer;
let generation = 0;
function stop() { generation++; clearTimeout(timer); }
function headers() { return { "X-Session-Id": document.querySelector("#user").value }; }
async function refresh(current = generation) {
  const id = document.querySelector("#job-id").value;
  if (!id) return null;
  const reply = await api(`/api/exports/${encodeURIComponent(id)}`, { headers: headers() });
  return current === generation && reply.ok ? reply.body.data : null;
}
async function follow(current, deadline) {
  if (current !== generation) return;
  try {
    const record = await refresh(current);
    if (!record || current !== generation || ["completed", "failed"].includes(record.status)) return;
    if (Date.now() >= deadline) { log(words.limit); return; }
    timer = setTimeout(() => follow(current, deadline), 500);
  } catch (error) { log("Eroare", error.message); }
}
document.querySelector("#enqueue").addEventListener("submit", (event) => {
  event.preventDefault(); stop(); const current = generation;
  run(event.submitter, async () => {
    const reply = await api("/api/exports", { method: "POST", headers: { ...headers(), "Content-Type": "application/json" }, body: JSON.stringify({ reportId: document.querySelector("#report-id").value }) });
    if (!reply.ok || current !== generation) return;
    document.querySelector("#job-id").value = reply.body.data.jobId;
    follow(current, Date.now() + 30_000);
  });
});
action(document.querySelector("#refresh"), () => { stop(); return refresh(); });
action(document.querySelector("#stop"), () => { stop(); log(words.stopped); });
document.querySelector("#user").addEventListener("change", stop);
document.querySelector("#job-id").addEventListener("input", stop);
addEventListener("pagehide", stop);
