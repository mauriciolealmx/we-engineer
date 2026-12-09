# We Engineer: Build the Tiny Version

Code for the [We Engineer](https://www.youtube.com/@weengineer4395) YouTube channel. Each video takes a famous piece of tech and builds the smallest version that really works.

## Build the tiny version (TypeScript)

| Video | Folder |
|-------|--------|
| Build Your Own AI Coding Agent in 60 Lines of TypeScript | [01-ai-coding-agent](01-ai-coding-agent) |
| How OpenClaw Works: Build a Tiny Version | [02-tiny-openclaw](02-tiny-openclaw) |
| Build a Tiny MCP Server (coming soon) | [tiny-mcp-server](tiny-mcp-server) |
| Skills vs MCP Server: I Built Both and Tested Them on a Local LLM (coming soon) | [tiny-skill](tiny-skill) |

Requirements: Node 22+ (runs `.ts` files directly, no build step, no dependencies) and a model with an OpenAI-compatible API.
Free and local: [Ollama](https://ollama.com) with `ollama pull qwen3:14b`.
Settings (environment variables): `BASE_URL` (default `http://localhost:11434/v1`), `MODEL` (default `qwen3:14b`), `API_KEY` if your provider needs one.

> ⚠️ These agents run shell commands the model asks for. Only run them in a test folder.

## How AI actually works (Python)

| Video | Folder |
|-------|--------|
| How Does AI Guess the Next Word? I Built a Tiny One to Find Out | [tiny-next-word](tiny-next-word) |

Requirements: Python 3 + numpy.

## Tutorials

| Video | Folder |
|-------|--------|
| How to Run Qwen 4 Locally on a Mac (Free, Step by Step) (coming soon) | [qwen4-local](qwen4-local) |

These are learning projects, not production code.

License: [MIT](LICENSE)
