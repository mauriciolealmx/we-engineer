# Build a Tiny MCP Server

MCP (Model Context Protocol) is a standard plug between AI apps and tools. Write a tool server once, and any MCP client can use it.

- `server.ts` (~80 lines): an MCP server over **stdio** (one JSON-RPC 2.0 message per line) with three tools: `roll_dice`, `add_note`, `read_notes` (saved in `notes.md`)
- `client.ts` (~75 lines): the agent loop from the coding-agent video (01-ai-coding-agent), but its tools come from the MCP server: `server/discover` → `tools/list` → the model's menu → `tools/call`

```bash
node client.ts "Roll two six-sided dice and save the result as a note."
node client.ts "Check my notes. What did I roll last time?"
```

The server is **dual-era**: it speaks the current spec (`2026-07-28`, no handshake, protocol version sent with every request) and the older `initialize` handshake (`2025-11-25`) that most clients still use. So it also works with the official MCP Inspector:

```bash
npx @modelcontextprotocol/inspector --cli node server.ts --method tools/list
npx @modelcontextprotocol/inspector node server.ts   # web UI
```

Or add it to any MCP client (Claude Desktop, Claude Code, Cursor, OpenClaw...) as a stdio server with command `node` and args `["/full/path/to/server.ts"]`.

Settings: `MCP_SERVER` (default `node server.ts`), `NOTES_FILE` (default `notes.md`), plus `BASE_URL` / `MODEL` / `API_KEY` like the other projects.

Spec: https://modelcontextprotocol.io/specification. This is a learning toy: no pagination, no resources/prompts, no HTTP transport.
