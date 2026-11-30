// A tiny AI coding agent: a model, three tools, and a loop.
// Works with any OpenAI-compatible API (OpenAI, Ollama, OpenRouter...).
// Run: node agent.ts "fix the failing tests"
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const BASE = process.env.BASE_URL ?? 'http://localhost:11434/v1';
const MODEL = process.env.MODEL ?? 'qwen3:14b';
const KEY = process.env.API_KEY ?? 'none';

// 1. TOOLS: plain functions the agent can run for the model
const tools: Record<string, (a: any) => string> = {
  read_file: ({ path }) => readFileSync(path, 'utf8'),
  write_file: ({ path, content }) => (writeFileSync(path, content), 'ok'),
  run_command: ({ cmd }) => {
    try { return execSync(cmd, { encoding: 'utf8', stdio: 'pipe' }); }
    catch (e: any) { return `exit ${e.status}\n${e.stdout}${e.stderr}`; }
  },
};

// 2. MENU: describe each tool so the model knows what it can ask for
const fn = (name: string, description: string, props: Record<string, string>) => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object',
    required: Object.keys(props),
    properties: Object.fromEntries(Object.entries(props)
      .map(([k, d]) => [k, { type: 'string', description: d }])) } },
});
const menu = [
  fn('read_file', 'Read a file', { path: 'file path' }),
  fn('write_file', 'Overwrite a file', { path: 'file path', content: 'new content' }),
  fn('run_command', 'Run a shell command, e.g. npm test', { cmd: 'command' }),
];

// 3. MODEL: one call = text in, text (or a tool request) out
async function ask(messages: any[]) {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ model: MODEL, messages, tools: menu }),
  });
  return (await res.json()).choices[0].message;
}

// 4. LOOP: ask, run what it requests, paste results back, repeat
const messages: any[] = [
  { role: 'system', content: 'You are a coding agent in the current folder. ' +
    'Never ask the user questions: use the tools. Run the tests, read the files ' +
    'you need, fix the code, and run the tests again. Then summarize.' },
  { role: 'user', content: process.argv[2] },
];

for (let step = 0; step < 20; step++) {
  const msg = await ask(messages);
  messages.push(msg);
  if (!msg.tool_calls?.length) { console.log(`\n✅ ${msg.content}`); break; }
  for (const call of msg.tool_calls) {
    const args = JSON.parse(call.function.arguments);
    console.log(`● ${call.function.name} ${args.path ?? args.cmd ?? ''}`);
    let result: string;
    try { result = tools[call.function.name](args); }
    catch (e: any) { result = `error: ${e.message}`; } // let the model see its mistakes
    messages.push({ role: 'tool', tool_call_id: call.id, content: result.slice(0, 8000) });
  }
}
