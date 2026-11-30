// tiny-claw: last episode's agent + the 4 things that make OpenClaw feel alive:
// memory files, skills, a chat channel, and a heartbeat that wakes it up on its own.
// Run: node claw.ts   then open http://localhost:3000
import {
  readFileSync, writeFileSync, appendFileSync, existsSync, readdirSync, mkdirSync,
} from 'node:fs';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';

const BASE = process.env.BASE_URL ?? 'http://localhost:11434/v1';
const MODEL = process.env.MODEL ?? 'qwen3:14b';
const KEY = process.env.API_KEY ?? 'none';
const PORT = Number(process.env.PORT ?? 3000);
const WS = 'workspace';
mkdirSync(`${WS}/memory`, { recursive: true });
mkdirSync(`${WS}/skills`, { recursive: true });
const read = (p: string) => (existsSync(p) ? readFileSync(p, 'utf8') : '');
const today = () => new Date().toISOString().slice(0, 10);

// 1. MEMORY: plain markdown files, loaded into every prompt
// 2. SKILLS: markdown how-tos; the model sees the list and reads one when needed
function systemPrompt() {
  const skills = readdirSync(`${WS}/skills`)
    .map((f) => `- ${WS}/skills/${f}: ${read(`${WS}/skills/${f}`).split('\n')[0]}`);
  return [
    read(`${WS}/SOUL.md`),
    `## Long-term memory\n${read(`${WS}/MEMORY.md`)}`,
    `## Today's notes\n${read(`${WS}/memory/${today()}.md`)}`,
    '## Skills\nIf a request matches a skill, first read_file its path, then follow it.\n' +
      skills.join('\n'),
    `Current time: ${new Date().toString()}`,
  ].join('\n\n');
}

// TOOLS: last episode's three, plus remember and schedule
type Job = { at: number; task: string };
const jobs: Job[] = JSON.parse(read(`${WS}/jobs.json`) || '[]');
const saveJobs = () => writeFileSync(`${WS}/jobs.json`, JSON.stringify(jobs));
const tools: Record<string, (a: any) => string> = {
  read_file: ({ path }) => readFileSync(path, 'utf8'),
  write_file: ({ path, content }) => (writeFileSync(path, content), 'ok'),
  run_command: ({ cmd }) => {
    try { return execSync(cmd, { encoding: 'utf8', stdio: 'pipe' }); }
    catch (e: any) { return `exit ${e.status}\n${e.stdout}${e.stderr}`; }
  },
  remember: ({ note }) => (appendFileSync(`${WS}/memory/${today()}.md`, `- ${note}\n`), 'saved'),
  schedule: ({ minutes, task }) => {
    jobs.push({ at: Date.now() + Number(minutes) * 60_000, task });
    saveJobs();
    return `scheduled in ${minutes} min`;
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
  fn('write_file', 'Overwrite a file', { path: 'file path', content: 'new content' }),
  fn('run_command', 'Run a shell command', { cmd: 'command' }),
  fn('remember', 'Save a fact to memory for future conversations', { note: 'the fact' }),
  fn('schedule', 'Wake yourself up later to do a task',
    { minutes: 'delay in minutes', task: 'what to do then' }),
];

// THE AGENT LOOP (same as last episode), now with one shared conversation
const history: any[] = [];
async function ask() {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ model: MODEL, tools: menu,
      messages: [{ role: 'system', content: systemPrompt() }, ...history] }),
  });
  return (await res.json()).choices[0].message;
}
async function agent(text: string) {
  history.push({ role: 'user', content: text });
  for (let step = 0; step < 20; step++) {
    const msg = await ask();
    history.push(msg);
    if (!msg.tool_calls?.length) return msg.content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    for (const call of msg.tool_calls) {
      const args = JSON.parse(call.function.arguments);
      console.log(`● ${call.function.name}`, JSON.stringify(args).slice(0, 80));
      let result: string;
      try { result = tools[call.function.name](args); } catch (e: any) { result = `error: ${e.message}`; }
      history.push({ role: 'tool', tool_call_id: call.id, content: result.slice(0, 8000) });
    }
  }
  return '(stopped after 20 steps)';
}
// One turn at a time: chat messages and heartbeats wait in line
let queue = Promise.resolve('');
const run = (text: string) => (queue = queue.then(() => agent(text)));

// 3. CHANNEL: a tiny web chat. Replies AND unprompted messages go to the outbox.
const outbox: string[] = [];
createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/chat') {
    let body = ''; for await (const c of req) body += c;
    outbox.push(`you: ${body}`);
    outbox.push(`claw: ${await run(body)}`);
    return res.end('ok');
  }
  if (req.url === '/outbox') return res.end(JSON.stringify(outbox));
  res.setHeader('Content-Type', 'text/html');
  res.end(read('chat.html'));
}).listen(PORT, () => console.log(`🦞 tiny-claw on http://localhost:${PORT}`));

// 4. HEARTBEAT: every 10 s, wake up for any job that is due
setInterval(() => {
  const due = jobs.filter((j) => j.at <= Date.now());
  for (const job of due) {
    jobs.splice(jobs.indexOf(job), 1); saveJobs();
    run(`[scheduled wake-up] ${job.task}`).then((reply) => outbox.push(`claw: ${reply}`));
  }
}, 10_000);
