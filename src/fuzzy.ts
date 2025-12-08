import { distance } from "fastest-levenshtein";
import { CommandFile } from "./loader.js";

export interface CommandMatch extends CommandFile {
  score: number;
}

/**
 * Compute fuzzy matches against available command files using Levenshtein distance.
 */
export function getTopMatches(query: string, commandFiles: CommandFile[], limit: number = 3): CommandMatch[] {
  const normalizedQuery = query.toLowerCase();
  const matches: CommandMatch[] = commandFiles.map((file) => ({
    ...file,
    score: distance(normalizedQuery, file.name.toLowerCase()),
  }));

  matches.sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
  return matches.slice(0, Math.max(1, limit));
}

/**
 * Determine whether any command exactly matches the provided query (case-insensitive).
 */
export function findExactMatch(query: string, commandFiles: CommandFile[]): CommandFile | undefined {
  const normalizedQuery = query.toLowerCase();
  return commandFiles.find((file) => file.name.toLowerCase() === normalizedQuery);
}
