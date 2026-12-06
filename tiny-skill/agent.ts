// A tiny agent with skills: folders with a SKILL.md the model reads only when needed.
// Run: node agent.ts "Roll two six-sided dice and save the result as a note."
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const BASE = process.env.BASE_URL ?? 'http://localhost:11434/v1';
const MODEL = process.env.MODEL ?? 'qwen3:14b';
const KEY = process.env.API_KEY ?? 'none';
const DIR = process.env.SKILLS_DIR ?? 'skills';

// 1. SKILLS: load only the name + description from the top of each SKILL.md
const skills = (existsSync(DIR) ? readdirSync(DIR) : [])
  .map((folder) => `${DIR}/${folder}/SKILL.md`)
  .filter((path) => existsSync(path))
  .map((path) => {
    const top = readFileSync(path, 'utf8').split('---')[1] ?? '';
    const field = (key: string) =>
      top.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim() ?? '';
    return { name: field('name'), description: field('description'), path };
  });
console.log(`📚 skills: ${skills.map((s) => s.name).join(', ')}`);

// 2. TOOLS: two general ones. Skills add know-how, not tools
const tools: Record<string, (a: any) => string> = {
  read_file: ({ path }) => readFileSync(path, 'utf8'),
  run_command: ({ cmd }) => {
    try { return execSync(cmd, { encoding: 'utf8', stdio: 'pipe' }) || '(no output)'; }
    catch (e: any) { return `exit ${e.status}\n${e.stdout}${e.stderr}`; }
  },
};
const fn = (name: string, description: string, props: Record<string, string>) => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object',
    required: Object.keys(props),
    properties: Object.fromEntries(Object.entries(props)
      .map(([k, d]) => [k, { type: 'string', description: d }])) } },
});
const menu = [
  fn('read_file', 'Read a file', { path: 'file path' }),
  fn('run_command', 'Run a shell command', { cmd: 'command' }),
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

// 4. LOOP: the same loop. The skill list is one more part of the system prompt
const messages: any[] = [
  { role: 'system', content: 'You are a helpful assistant. Do every step with the tools, ' +
    'one tool at a time: wait for each result before the next call. ' +
    'Never ask the user questions. When done, answer in one sentence.\n\n' +
    '## Skills\nSkills are instruction files, not tools. Before using a skill, call read_file ' +
    'on its SKILL.md path, then follow it with run_command. Paths inside a SKILL.md are ' +
    'relative to its folder: always prefix them with that folder.\n' +
    'Example: SKILL.md at skills/dice/SKILL.md says "node scripts/roll.ts 2 6" -> ' +
    'run_command "node skills/dice/scripts/roll.ts 2 6".\n' +
    skills.map((s) => `- ${s.name} — ${s.description} — ${s.path}`).join('\n') },
  { role: 'user', content: process.argv[2] },
];

for (let step = 0; step < 20; step++) {
  const msg = await ask(messages);
  messages.push(msg);
  if (!msg.tool_calls?.length) { console.log(`\n✅ ${msg.content}`); break; }
  for (const call of msg.tool_calls) {
    const args = JSON.parse(call.function.arguments || '{}');
    console.log(`● ${call.function.name} ${args.path ?? args.cmd ?? ''}`);
    let result: string;
    try { result = tools[call.function.name](args); }
    catch (e: any) { result = `error: ${e.message}`; }
    console.log(`  ↳ ${result.trim().slice(0, 200)}`);
    messages.push({ role: 'tool', tool_call_id: call.id, content: result.slice(0, 8000) });
  }
}
