export function createJobLifecycle() {
  async function enqueue() {
    throw Object.assign(new Error("Ciclul de viață al cozii nu este disponibil"), { status: 503, code: "job_lifecycle_unavailable" });
  }

  return Object.freeze({
    enqueue,
    findForOwner: () => null,
    close() {}
  });
}
