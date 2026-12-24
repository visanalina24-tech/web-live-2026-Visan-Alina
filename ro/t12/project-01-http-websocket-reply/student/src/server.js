import { createSystem } from "./system.js";

const { server } = createSystem();
const port = Number(process.env.PORT ?? 3000);
server.listen(port, () => console.log(`Referința pentru răspuns HTTP/WebSocket ascultă la http://localhost:${port}`));
