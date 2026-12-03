// A tiny MCP server: JSON-RPC over stdin/stdout, three tools.
// Any MCP client can launch it: node server.ts
import { appendFileSync, readFileSync, existsSync } from 'node:fs';
import { createInterface } from 'node:readline';

const NOTES = process.env.NOTES_FILE ?? 'notes.md';
const VERSIONS = ['2026-07-28', '2025-11-25']; // modern + legacy
const INFO = { name: 'tiny-mcp', version: '1.0.0' };

// 1. TOOLS: a name, a description, an input schema, a function
const str = (description: string) => ({ type: 'string', description });
const num = (description: string) => ({ type: 'number', description });
const tool = (name: string, description: string,
  properties: Record<string, object>, run: (a: any) => string) =>
  ({ name, description, run, inputSchema: { type: 'object',
    properties, required: Object.keys(properties) } });

const tools = [
  tool('roll_dice', 'Roll dice, e.g. 2 dice with 6 sides',
    { count: num('how many dice'), sides: num('sides per die') },
    ({ count, sides }) => {
      const rolls = Array.from({ length: count },
        () => 1 + Math.floor(Math.random() * sides));
      const total = rolls.reduce((a, b) => a + b, 0);
      return `rolled ${rolls.join(' + ')} = ${total}`;
    }),
  tool('add_note', 'Save a note to the notes file',
    { text: str('the note') },
    ({ text }) => (appendFileSync(NOTES, `- ${text}\n`), 'saved')),
  tool('read_notes', 'Read all saved notes', {},
    () => existsSync(NOTES) ? readFileSync(NOTES, 'utf8') : '(no notes)'),
];

// 2. METHODS: what a client can ask this server to do
const caps = { tools: {} };
const methods: Record<string, (p: any) => any> = {
  // modern clients: "who are you?" (no handshake needed)
  'server/discover': () => ({ supportedVersions: VERSIONS,
    capabilities: caps, _meta: { 'io.modelcontextprotocol/serverInfo': INFO } }),
  // older clients: a hello handshake first
  initialize: (p) => ({ capabilities: caps, serverInfo: INFO,
    protocolVersion: VERSIONS.includes(p.protocolVersion)
      ? p.protocolVersion : VERSIONS[1] }),
  ping: () => ({}),
  'tools/list': () => ({
    tools: tools.map(({ run, ...menu }) => menu) }),
  'tools/call': ({ name, arguments: args }) => {
    const t = tools.find((t) => t.name === name);
    if (!t) throw new Error(`unknown tool: ${name}`);
    try { return { content: [{ type: 'text', text: t.run(args ?? {}) }] }; }
    catch (e: any) { // tool errors go to the model, not the protocol
      return { content: [{ type: 'text', text: e.message }], isError: true };
    }
  },
};

// 3. WIRE: one JSON message per line in, one per line out
const send = (msg: object) =>
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n');

createInterface({ input: process.stdin }).on('line', (line) => {
  if (!line.trim()) return;
  const { id, method, params = {} } = JSON.parse(line);
  if (id === undefined) return; // a notification: nothing to answer
  const v = params._meta?.['io.modelcontextprotocol/protocolVersion'];
  if (v && !VERSIONS.includes(v)) return send({ id, error: { code: -32022,
    message: 'Unsupported protocol version',
    data: { supported: VERSIONS, requested: v } } });
  const fn = methods[method];
  if (!fn) return send({ id,
    error: { code: -32601, message: `no method ${method}` } });
  try { send({ id, result: { resultType: 'complete', ...fn(params) } }); }
  catch (e: any) { send({ id, error: { code: -32602, message: e.message } }); }
});
console.error('tiny-mcp ready on stdio'); // logs go to stderr, never stdout
