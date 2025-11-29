import fs from "fs/promises";
import path from "path";

export interface CommandFile {
  name: string;
  filePath: string;
}

const COMMANDS_DIRNAME = path.join(".claude", "commands");

/**
 * Locate the .claude/commands directory under the provided base directory.
 * This implementation prioritizes the current working directory tree.
 */
export async function findCommandsDirectory(baseDir: string = process.cwd()): Promise<string> {
  const candidate = path.join(baseDir, COMMANDS_DIRNAME);
  try {
    const stats = await fs.stat(candidate);
    if (stats.isDirectory()) {
      return candidate;
    }
  } catch (error) {
    // ignore and throw below
  }
  throw new Error(`.claude/commands directory not found under ${baseDir}`);
}

/**
 * List Markdown command files under the commands directory.
 */
export async function listCommandFiles(baseDir: string = process.cwd()): Promise<CommandFile[]> {
  const commandsDir = await findCommandsDirectory(baseDir);
  const entries = await fs.readdir(commandsDir, { withFileTypes: true });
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
    throw new Error(`No command files found in ${commandsDir}`);
  }

  return files;
}

/**
 * Load the contents of a specific command file.
 */
export async function loadCommandFile(filePath: string): Promise<string> {
  return fs.readFile(filePath, "utf8");
}
