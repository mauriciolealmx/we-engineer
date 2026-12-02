# We Engineer: Build the Tiny Version

Code for the [We Engineer](https://www.youtube.com/@weengineer4395) YouTube series. Each episode takes a famous piece of tech and builds the smallest version that really works.

| # | Episode | Folder |
|---|---------|--------|
| 1 | Build Your Own AI Coding Agent in 60 Lines of TypeScript | [01-ai-coding-agent](01-ai-coding-agent) |
| 2 | How OpenClaw Works: Build a Tiny Version | [02-tiny-openclaw](02-tiny-openclaw) |
| 3 | Build a Tiny MCP Server | [03-tiny-mcp-server](03-tiny-mcp-server) |

## Requirements

- Node 22+ (runs `.ts` files directly, no build step, no dependencies)
- A model with an OpenAI-compatible API. Free and local: [Ollama](https://ollama.com) with `ollama pull qwen3:14b`

Settings (environment variables): `BASE_URL` (default `http://localhost:11434/v1`), `MODEL` (default `qwen3:14b`), `API_KEY` if your provider needs one.

> ⚠️ These agents run shell commands the model asks for. Only run them in a test folder.

These are learning projects, not production code.

License: [MIT](LICENSE)
