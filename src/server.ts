import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { listCommandFiles, loadCommandFile, CommandFile } from "./loader.js";

const SERVER_NAME = "claude-commands-provider";
const SERVER_VERSION = "0.1.0";

function substituteArguments(template: string, args?: string): string {
  if (!template.includes("$ARGUMENTS")) {
    return template;
  }

  const replacement = args?.trim() ?? "";
  return template.replace(/\$ARGUMENTS/g, replacement);
}

/**
 * Parse input like "/hello World" or "hello World" into command and args.
 */
function parseQuery(input: string): { command: string; args?: string } {
  const trimmed = input.trim();
  // Remove leading slash if present
  const withoutSlash = trimmed.startsWith("/") ? trimmed.slice(1) : trimmed;

  // Split by first whitespace
  const spaceIndex = withoutSlash.search(/\s/);
  if (spaceIndex === -1) {
    return { command: withoutSlash };
  }

  return {
    command: withoutSlash.slice(0, spaceIndex),
    args: withoutSlash.slice(spaceIndex + 1).trim() || undefined,
  };
}

function findCommand(name: string, commandFiles: CommandFile[]): CommandFile | undefined {
  const normalized = name.toLowerCase();
  return commandFiles.find((file) => file.name.toLowerCase() === normalized);
}

async function buildPrompt(query: string, args?: string): Promise<string> {
  const commandFiles = await listCommandFiles();
  const match = findCommand(query, commandFiles);

  if (!match) {
    const availableCommands = commandFiles.map((f) => f.name).join(", ");
    return `Command "${query}" not found. Available commands: ${availableCommands}`;
  }

  const template = await loadCommandFile(match.filePath);
  return substituteArguments(template, args);
}

export async function startServer(): Promise<void> {
  const server = new Server(
    { name: SERVER_NAME, version: SERVER_VERSION },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: "ccp",
        description: "Resolve a Claude command from .claude/commands",
        inputSchema: {
          type: "object" as const,
          properties: {
            query: {
              type: "string",
              description: "Command name (e.g. /hello World)",
            },
            args: {
              type: "string",
              description: "Optional arguments to substitute for $ARGUMENTS",
            },
          },
          required: ["query"],
        },
      },
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (request.params.name !== "ccp") {
      throw new Error(`Unknown tool: ${request.params.name}`);
    }

    const params = request.params.arguments as { query: string; args?: string };

    if (typeof params.query !== "string" || params.query.trim().length === 0) {
      throw new Error("ccp tool requires a non-empty 'query' string");
    }

    // Parse "/hello World" format
    const parsed = parseQuery(params.query);
    // Explicit args parameter takes precedence
    const finalArgs = params.args ?? parsed.args;

    const prompt = await buildPrompt(parsed.command, finalArgs);

    return {
      content: [{ type: "text", text: prompt }],
    };
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

export async function handleCcp(query: string, args?: string): Promise<string> {
  return buildPrompt(query, args);
}
