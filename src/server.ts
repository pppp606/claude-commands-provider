/* eslint-disable @typescript-eslint/no-explicit-any */
import { findExactMatch, getTopMatches } from "./fuzzy";
import { listCommandFiles, loadCommandFile } from "./loader";

const SERVER_NAME = "claude-commands-provider";
const SERVER_VERSION = "0.1.0";

function substituteArguments(template: string, args?: string): string {
  if (!template.includes("$ARGUMENTS")) {
    return template;
  }

  const replacement = args?.trim() ?? "";
  return template.replace(/\$ARGUMENTS/g, replacement);
}

async function buildPrompt(query: string, args?: string): Promise<string> {
  const commandFiles = await listCommandFiles();
  const exactMatch = findExactMatch(query, commandFiles);

  if (!exactMatch) {
    const suggestions = getTopMatches(query, commandFiles, Math.min(3, commandFiles.length));
    const suggestionLines = suggestions
      .map((match, index) => `${index + 1}. ${match.name}`)
      .join("\n");

    return `"${query}" に近いコマンドが見つかりました：\n\n${suggestionLines}\n\n番号または名前を入力してください：`;
  }

  const template = await loadCommandFile(exactMatch.filePath);
  return substituteArguments(template, args);
}

function normalizeInput(request: any): { query: string; args?: string } {
  const source = request?.arguments ?? request;
  const query = source?.query;
  const args = source?.args;

  if (typeof query !== "string" || query.trim().length === 0) {
    throw new Error("ccp tool requires a non-empty 'query' string");
  }

  return {
    query: query.trim(),
    args: typeof args === "string" ? args : undefined,
  };
}

function wrapToolResult(text: string): any {
  return { content: [{ type: "text", text }] };
}

function createServerInstance(mcpServe: any): any {
  if (mcpServe?.McpServer) {
    return new mcpServe.McpServer({ name: SERVER_NAME, version: SERVER_VERSION });
  }
  if (mcpServe?.Server) {
    return new mcpServe.Server({ name: SERVER_NAME, version: SERVER_VERSION });
  }
  if (typeof mcpServe?.createServer === "function") {
    return mcpServe.createServer({ name: SERVER_NAME, version: SERVER_VERSION });
  }
  throw new Error("Unsupported mcp-serve API: could not create server instance");
}

function registerTool(server: any): void {
  const toolDefinition = {
    name: "ccp",
    description: "Resolve a Claude command from .claude/commands via fuzzy search",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Command name or fuzzy query (e.g. from /ccp <query>)",
        },
        args: {
          type: "string",
          description: "Optional arguments to substitute for $ARGUMENTS",
        },
      },
      required: ["query"],
    },
  };

  const handler = async (request: any) => {
    const { query, args } = normalizeInput(request);
    const prompt = await buildPrompt(query, args);
    return wrapToolResult(prompt);
  };

  if (typeof server.tool === "function") {
    server.tool(toolDefinition, handler);
    return;
  }
  if (typeof server.registerTool === "function") {
    server.registerTool(toolDefinition, handler);
    return;
  }
  if (typeof server.addTool === "function") {
    server.addTool(toolDefinition, handler);
    return;
  }

  throw new Error("Server instance does not support tool registration");
}

function createTransport(mcpServe: any, server: any): any {
  if (mcpServe?.StdioServerTransport) {
    return new mcpServe.StdioServerTransport(server);
  }
  if (mcpServe?.StdioTransport) {
    return new mcpServe.StdioTransport(server);
  }
  if (typeof mcpServe?.stdioTransport === "function") {
    return mcpServe.stdioTransport(server);
  }
  if (typeof mcpServe?.createStdioTransport === "function") {
    return mcpServe.createStdioTransport(server);
  }
  return undefined;
}

async function startTransport(server: any, mcpServe: any): Promise<void> {
  const transport = createTransport(mcpServe, server);
  if (!transport) {
    throw new Error("Unsupported mcp-serve API: could not create stdio transport");
  }

  if (typeof transport.connect === "function") {
    transport.connect(server);
  } else if (typeof server.connect === "function") {
    server.connect(transport);
  }

  if (typeof transport.run === "function") {
    await transport.run();
  } else if (typeof transport.start === "function") {
    await transport.start();
  } else if (typeof server.start === "function") {
    await server.start();
  }
}

export async function startServer(): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mcpServe = require("mcp-serve");
  const server = createServerInstance(mcpServe);

  registerTool(server);
  await startTransport(server, mcpServe);
}

export async function handleCcp(query: string, args?: string): Promise<string> {
  return buildPrompt(query, args);
}
