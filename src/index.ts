import { startServer } from "./main/server";

startServer().catch((error) => {
  console.error("Falha ao iniciar a aplicação:", error);
  process.exit(1);
});
