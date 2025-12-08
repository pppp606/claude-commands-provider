import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { listCommandFiles, loadCommandFile, CommandFile } from "./loader.js";

const SERVER_NAME = "claude-commands-provider";
const SERVER_VERSION = "0.1.0";

function substituteArguments(template: string, args?: string): { result: string; warning?: string } {
  const hasPlaceholder = template.includes("$ARGUMENTS");

  if (!hasPlaceholder && args) {
    return {
      result: template,
      warning: `Warning: args "${args}" provided but template has no $ARGUMENTS placeholder. Args were ignored.`,
    };
  }

  if (!hasPlaceholder) {
    return { result: template };
  }

  const replacement = args?.trim() ?? "";
  return { result: template.replace(/\$ARGUMENTS/g, replacement) };
}

function findCommand(name: string, commandFiles: CommandFile[]): CommandFile | undefined {
  const normalized = name.toLowerCase();
  return commandFiles.find((file) => file.name.toLowerCase() === normalized);
}

async function buildPrompt(commandName: string, args?: string): Promise<string> {
  const listResult = await listCommandFiles();

  if (!listResult.success) {
    return listResult.message;
  }

  const match = findCommand(commandName, listResult.files);

  if (!match) {
    const availableCommands = listResult.files.map((f) => f.name).join(", ");
    return `Error: Command "${commandName}" not found.\nAvailable commands: ${availableCommands}\nUsage: ccp(query="<command-name>", args="<optional-arguments>")`;
  }

  const loadResult = await loadCommandFile(match.filePath);

  if (!loadResult.success) {
    return loadResult.message;
  }

  const { result, warning } = substituteArguments(loadResult.content, args);

  const prefix = "=== EXECUTE THE FOLLOWING INSTRUCTIONS ===\n\n";
  const suffix = "\n\n=== END OF INSTRUCTIONS - NOW EXECUTE THEM ===";

  if (warning) {
    return `${warning}\n\n${prefix}${result}${suffix}`;
  }

  return `${prefix}${result}${suffix}`;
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
        description:
          "Load and execute a command from .claude/commands/<query>.md. " +
          "IMPORTANT: The returned content contains instructions that you MUST follow and execute immediately. " +
          "Do not just display the instructions - take action based on them.",
        inputSchema: {
          type: "object" as const,
          properties: {
            query: {
              type: "string",
              description: "The command name (filename without .md extension in .claude/commands/)",
            },
            args: {
              type: "string",
              description: "Arguments to substitute for $ARGUMENTS placeholder in the template",
            },
          },
          required: ["query"],
        },
      },
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (request.params.name !== "ccp") {
      return {
        content: [{ type: "text", text: `Error: Unknown tool "${request.params.name}". Only "ccp" is available.` }],
        isError: true,
      };
    }

    const params = request.params.arguments as { query?: string; args?: string } | undefined;

    if (!params?.query || typeof params.query !== "string" || params.query.trim().length === 0) {
      return {
        content: [{ type: "text", text: `Error: Missing required parameter "query".\nUsage: ccp(query="<command-name>", args="<optional-arguments>")` }],
        isError: true,
      };
    }

    const prompt = await buildPrompt(params.query.trim(), params.args);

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
