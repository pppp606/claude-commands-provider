# Claude Commands Provider

`.claude/commands/*.md` ファイルを MCP ツールとして公開するサーバーです。Codex から自然言語でコマンドを呼び出すことができます。

## Features

- `.claude/commands/` 内の Markdown ファイルを自動検出
- ファジー検索によるコマンド名のマッチング（Levenshtein distance）
- 完全一致しない場合は類似コマンドを提案
- `$ARGUMENTS` プレースホルダーを引数で置換

## Setup (Codex)

`~/.codex/config.toml` に以下を追加:

```toml
[mcp_servers.claude-commands-provider]
command = "node"
args = ["/path/to/claude-commands-provider/dist/index.js"]
```

## Usage

Codex で自然言語で指示すると、LLM が `ccp` ツールを呼び出します。

```
helloコマンドを実行して、引数はWorld
```

または:

```
ccpツールで /hello World を実行して
```

### クエリ形式

以下の形式に対応:

| 入力 | コマンド | 引数 |
|------|----------|------|
| `/hello World` | `hello` | `World` |
| `hello World` | `hello` | `World` |
| `/hello` | `hello` | なし |

### コマンドファイルの例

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
