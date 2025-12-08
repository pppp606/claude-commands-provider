import fs from "fs/promises";
import path from "path";
import os from "os";

export interface CommandFile {
  name: string;
  filePath: string;
  scope: "local" | "global";
}

const COMMANDS_DIRNAME = path.join(".claude", "commands");

export interface ListCommandsResult {
  success: true;
  files: CommandFile[];
}

export interface ListCommandsError {
  success: false;
  error: "no_directories" | "no_commands" | "read_error";
  message: string;
}

async function findCommandsInDirectory(
  dir: string,
  scope: "local" | "global"
): Promise<CommandFile[]> {
  const commandsDir = path.join(dir, COMMANDS_DIRNAME);

  try {
    const stats = await fs.stat(commandsDir);
    if (!stats.isDirectory()) {
      return [];
    }
  } catch {
    return [];
  }

  let entries;
  try {
    entries = await fs.readdir(commandsDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const files: CommandFile[] = [];
  for (const entry of entries) {
    if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      const name = path.parse(entry.name).name;
      files.push({
        name,
        filePath: path.join(commandsDir, entry.name),
        scope,
      });
    }
  }

  return files;
}

/**
 * List Markdown command files from both local and global directories.
 * Local commands (project/.claude/commands/) take precedence over global (~/.claude/commands/).
 */
export async function listCommandFiles(): Promise<ListCommandsResult | ListCommandsError> {
  const localDir = process.cwd();
  const globalDir = os.homedir();

  const [localFiles, globalFiles] = await Promise.all([
    findCommandsInDirectory(localDir, "local"),
    findCommandsInDirectory(globalDir, "global"),
  ]);

  // Local commands override global commands with same name
  const commandMap = new Map<string, CommandFile>();

  for (const file of globalFiles) {
    commandMap.set(file.name.toLowerCase(), file);
  }
  for (const file of localFiles) {
    commandMap.set(file.name.toLowerCase(), file);
  }

  const files = Array.from(commandMap.values());

  if (files.length === 0) {
    const localPath = path.join(localDir, COMMANDS_DIRNAME);
    const globalPath = path.join(globalDir, COMMANDS_DIRNAME);
    return {
      success: false,
      error: "no_commands",
      message: `Error: No command files found.\nSearched locations:\n  - ${localPath} (local)\n  - ${globalPath} (global)\nCreate command files like: mkdir -p .claude/commands && echo "Say hello to \\$ARGUMENTS" > .claude/commands/hello.md`,
    };
  }

  return { success: true, files };
}

export interface LoadCommandResult {
  success: true;
  content: string;
}

export interface LoadCommandError {
  success: false;
  message: string;
}

/**
 * Load the contents of a specific command file.
 */
export async function loadCommandFile(filePath: string): Promise<LoadCommandResult | LoadCommandError> {
  try {
    const content = await fs.readFile(filePath, "utf8");
    return { success: true, content };
  } catch (err) {
    return {
      success: false,
      message: `Error: Failed to read command file "${path.basename(filePath)}": ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
