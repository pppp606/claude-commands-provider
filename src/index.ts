import { startServer } from "./server";

startServer().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Failed to start claude-commands-provider:", error);
  process.exit(1);
});
