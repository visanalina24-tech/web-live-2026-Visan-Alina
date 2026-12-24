import { createSystem } from "./system.js";

let system;
try {
  system = createSystem();
  const port = Number(process.env.PORT ?? 3000);
  const server = system.app.listen(port, () => console.log(`Referința runner-ului de joburi în coadă ascultă la http://localhost:${port}`));
  const shutdown = async () => { server.close(); await system.close(); };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
} catch {
  console.error("Configurația cozii este invalidă");
  process.exitCode = 1;
}
