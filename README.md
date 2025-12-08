# Claude Commands Provider

An MCP server that exposes `.claude/commands/*.md` files as a tool. You can invoke commands from Codex using natural language.

## Features

- Auto-discovers Markdown files in `.claude/commands/`
- Shows available commands when command not found
- Substitutes `$ARGUMENTS` placeholder with provided arguments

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
- **Directory not found**: Instructions to create `.claude/commands/`

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run in development
npm start
```
