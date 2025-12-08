import { startServer } from "./server.js";

startServer().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Failed to start claude-commands-provider:", error);
  process.exit(1);
});
