// The agent loop from 01-ai-coding-agent, but the tools come from an MCP server.
// Run: node client.ts "roll two dice and save the result as a note"
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

const BASE = process.env.BASE_URL ?? 'http://localhost:11434/v1';
const MODEL = process.env.MODEL ?? 'qwen3:14b';
const KEY = process.env.API_KEY ?? 'none';
const SERVER = (process.env.MCP_SERVER ?? 'node server.ts').split(' ');

// 1. CONNECT: start the server and talk JSON lines over its stdin/stdout
const server = spawn(SERVER[0], SERVER.slice(1),
  { stdio: ['pipe', 'pipe', 'inherit'] });
const waiting = new Map<number, (msg: any) => void>();
createInterface({ input: server.stdout! }).on('line', (line) => {
  const msg = JSON.parse(line);
  waiting.get(msg.id)?.(msg);
});
let nextId = 1;
function rpc(method: string, params: object = {}): Promise<any> {
  const id = nextId++;
  const _meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28',
    'io.modelcontextprotocol/clientInfo': { name: 'tiny-agent', version: '1' } };
  server.stdin!.write(JSON.stringify(
    { jsonrpc: '2.0', id, method, params: { ...params, _meta } }) + '\n');
  return new Promise((done, fail) => waiting.set(id, (m) =>
    m.error ? fail(new Error(m.error.message)) : done(m.result)));
}

// 2. DISCOVER: ask who it is and which tools it has
const hello = await rpc('server/discover');
const { tools } = await rpc('tools/list');
console.log(`🔌 ${hello._meta['io.modelcontextprotocol/serverInfo'].name}:`,
  tools.map((t: any) => t.name).join(', '));

// 3. MENU: MCP tools already have a JSON schema, so we just re-wrap them
const menu = tools.map((t: any) => ({ type: 'function', function:
  { name: t.name, description: t.description, parameters: t.inputSchema } }));

async function ask(messages: any[]) {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ model: MODEL, messages, tools: menu }),
  });
  return (await res.json()).choices[0].message;
}

// 4. LOOP: same as 01-ai-coding-agent, but running a tool = tools/call
const messages: any[] = [
  { role: 'system', content: 'You are a helpful assistant. Do every step with the tools, ' +
    'one tool at a time: wait for each result before the next call. ' +
    'Never ask the user questions. When done, answer in one sentence.' },
  { role: 'user', content: process.argv[2] },
];

for (let step = 0; step < 20; step++) {
  const msg = await ask(messages);
  messages.push(msg);
  if (!msg.tool_calls?.length) { console.log(`\n✅ ${msg.content}`); break; }
  for (const call of msg.tool_calls) {
    const args = JSON.parse(call.function.arguments || '{}');
    console.log(`● ${call.function.name} ${JSON.stringify(args)}`);
    let result: string;
    try {
      const r = await rpc('tools/call', { name: call.function.name, arguments: args });
      result = r.content.map((c: any) => c.text ?? '').join('\n');
    } catch (e: any) { result = `error: ${e.message}`; }
    console.log(`  ↳ ${result.trim()}`);
    messages.push({ role: 'tool', tool_call_id: call.id, content: result });
  }
}
server.stdin!.end(); // closing stdin tells the server to exit
