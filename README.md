# Claude Commands Provider

An MCP server that exposes `.claude/commands/*.md` files as a tool. You can invoke commands from Codex using natural language.

## Features

- Auto-discovers Markdown files in `.claude/commands/`
- Fuzzy search for command names (Levenshtein distance)
- Suggests similar commands when no exact match found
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

Or:

```
Use ccp tool to run /hello World
```

### Query Format

The following formats are supported:

| Input | Command | Args |
|-------|---------|------|
| `/hello World` | `hello` | `World` |
| `hello World` | `hello` | `World` |
| `/hello` | `hello` | none |

### Command File Example

`.claude/commands/hello.md`:

```markdown
# Hello Command

Say hello to $ARGUMENTS

Please greet them warmly.
```

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run in development
npm start
```
