# Claude Commands Provider

An MCP server that exposes `.claude/commands/*.md` files as a `ccp` tool for codex. The server performs fuzzy lookups on command names, reads the selected Markdown file, replaces `$ARGUMENTS`, and returns the resulting prompt text as a tool result.

## Features

- Discovers `.claude/commands/` in the current working directory.
- Fuzzy searches command names (Levenshtein distance via `fastest-levenshtein`).
- Returns top suggestions when there is no exact match.
- Loads the selected command Markdown file and substitutes `$ARGUMENTS` with provided arguments.
- Exposes a `ccp` tool via MCP so codex can run `/ccp <command> [args...]`.

## Development

Install dependencies (requires registry access):

```bash
npm install
```

Run the server in development using ts-node:

```bash
npm start
```

Build for production:

```bash
npm run build
```

The server starts over stdio and registers the `ccp` tool with the MCP runtime.
