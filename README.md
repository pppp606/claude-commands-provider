# Claude Commands Provider

An MCP server that exposes `.claude/commands/*.md` files as a tool. You can invoke commands from Codex using natural language.

## Features

- Auto-discovers Markdown files from both local and global directories
- Local commands override global commands with the same name
- Shows available commands when command not found
- Substitutes `$ARGUMENTS` placeholder with provided arguments

## Command Locations

Commands are searched in the following locations (local takes precedence):

| Location | Scope | Priority |
|----------|-------|----------|
| `<project>/.claude/commands/` | Local | High |
| `~/.claude/commands/` | Global | Low |

## Setup (Codex)

Add the following to `~/.codex/config.toml`:

```toml
[mcp_servers.claude-commands-provider]
command = "node"
args = ["/path/to/claude-commands-provider/dist/index.js"]
```

## Usage

Give instructions in natural language, and the LLM will call the `ccp` tool.

```
Run the hello command with argument World
```

### Tool Parameters

| Parameter | Required | Description |
|-----------|----------|-------------|
| `query` | Yes | Command name (filename without .md extension) |
| `args` | No | Arguments to substitute for `$ARGUMENTS` |

### Command File Example

`.claude/commands/hello.md`:

```markdown
# Hello Command

Say hello to $ARGUMENTS

Please greet them warmly.
```

### Error Messages

The tool returns helpful error messages:

- **Command not found**: Lists available commands
- **Missing query**: Shows usage example
- **No commands found**: Shows searched locations and creation example

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run in development
npm start
```
