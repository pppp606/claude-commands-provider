import fs from "fs/promises";
import path from "path";

export interface CommandFile {
  name: string;
  filePath: string;
}

const COMMANDS_DIRNAME = path.join(".claude", "commands");

export interface ListCommandsResult {
  success: true;
  files: CommandFile[];
}

export interface ListCommandsError {
  success: false;
  error: "directory_not_found" | "no_commands" | "read_error";
  message: string;
}

/**
 * List Markdown command files under the commands directory.
 */
export async function listCommandFiles(): Promise<ListCommandsResult | ListCommandsError> {
  const commandsDir = path.join(process.cwd(), COMMANDS_DIRNAME);

  try {
    const stats = await fs.stat(commandsDir);
    if (!stats.isDirectory()) {
      return {
        success: false,
        error: "directory_not_found",
        message: `Error: ${COMMANDS_DIRNAME} is not a directory.\nCreate the directory and add .md files to define commands.`,
      };
    }
  } catch {
    return {
      success: false,
      error: "directory_not_found",
      message: `Error: ${COMMANDS_DIRNAME} directory not found.\nCreate the directory and add .md files to define commands.\nExample: mkdir -p .claude/commands && echo "# My Command" > .claude/commands/hello.md`,
    };
  }

  let entries;
  try {
    entries = await fs.readdir(commandsDir, { withFileTypes: true });
  } catch (err) {
    return {
      success: false,
      error: "read_error",
      message: `Error: Failed to read ${COMMANDS_DIRNAME} directory: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const files: CommandFile[] = [];
  for (const entry of entries) {
    if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      const name = path.parse(entry.name).name;
      files.push({
        name,
        filePath: path.join(commandsDir, entry.name),
      });
    }
  }

  if (files.length === 0) {
    return {
      success: false,
      error: "no_commands",
      message: `Error: No .md files found in ${COMMANDS_DIRNAME}.\nCreate command files like: echo "Say hello to \\$ARGUMENTS" > .claude/commands/hello.md`,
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
