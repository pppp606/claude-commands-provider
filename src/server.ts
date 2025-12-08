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

function findCommand(name: string, commandFiles: CommandFile[]): CommandFile | undefined {
  const normalized = name.toLowerCase();
  return commandFiles.find((file) => file.name.toLowerCase() === normalized);
}

async function buildPrompt(commandName: string, args?: string): Promise<string> {
  let commandFiles: CommandFile[];

  try {
    commandFiles = await listCommandFiles();
  } catch (error) {
    return `Error: .claude/commands directory not found. Create .claude/commands/*.md files to define commands.`;
  }

  const match = findCommand(commandName, commandFiles);

  if (!match) {
    const availableCommands = commandFiles.map((f) => f.name).join(", ");
    return `Error: Command "${commandName}" not found.\nAvailable commands: ${availableCommands}\nUsage: ccp(query="<command-name>", args="<optional-arguments>")`;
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
        description:
          "Load a prompt template from .claude/commands/<query>.md and substitute $ARGUMENTS with the provided args. " +
          "Use this to execute predefined command prompts.",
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
