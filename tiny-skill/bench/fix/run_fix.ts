// Proxy + runner + checker. node run.ts tokens | jobs N | summary
// Both agents talk to Ollama through a logging proxy on :11500. Neither agent is modified.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, symlinkSync, writeFileSync, readFileSync, existsSync,
  appendFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const OLLAMA = 'http://localhost:11434';
const HERE = resolve('.');
const MCP_DIR = resolve('../../tiny-mcp-server');
const AGENT = resolve(process.env.AGENT_FILE ?? '../agent.ts');
const RES = resolve(process.env.RES_DIR ?? 'results');
mkdirSync(`${RES}/logs`, { recursive: true });

// 1. PROXY: forward unchanged, record usage per call
type Call = { label: string; i: number; tools: number; prompt: number; completion: number;
  ms: number };
let label = '';
let calls: Call[] = [];
let onCall: ((c: Call) => void) | null = null;
const proxy = createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const body = Buffer.concat(chunks).toString();
  const t0 = Date.now();
  const r = await fetch(OLLAMA + req.url, { method: req.method,
    headers: { 'Content-Type': 'application/json' }, body: body || undefined });
  const text = await r.text();
  try {
    const j = JSON.parse(text); const b = JSON.parse(body || '{}');
    const c = { label, i: calls.length + 1, tools: b.tools?.length ?? 0,
      prompt: j.usage?.prompt_tokens ?? -1, completion: j.usage?.completion_tokens ?? -1,
      ms: Date.now() - t0 };
    calls.push(c); appendFileSync(`${RES}/proxy.jsonl`, JSON.stringify(c) + '\n');
    onCall?.(c);
  } catch {}
  res.writeHead(r.status, { 'Content-Type': 'application/json' }); res.end(text);
});
await new Promise<void>((ok) => proxy.listen(11500, ok));

// 2. RUN one agent as a child process
function run(agent: 'mcp' | 'skill', n: number, job: string, seed = '',
  stopAfterFirst = false): Promise<{ out: string; notes: string; ms: number;
    timeout: boolean }> {
  const work = mkdtempSync(join(tmpdir(), 'ts-'));
  if (seed) writeFileSync(`${work}/notes.md`, seed);
  const env = { ...process.env, BASE_URL: 'http://localhost:11500/v1' };
  let cmd: string[], cwd: string;
  if (agent === 'mcp') {
    cwd = MCP_DIR; cmd = ['node', 'client.ts', job];
    Object.assign(env, { MCP_SERVER: `node ${HERE}/out/server-${n}.ts`,
      NOTES_FILE: `${work}/notes.md` });
  } else {
    symlinkSync(`${HERE}/out/skills-${n}`, `${work}/skills`);
    cwd = work; cmd = ['node', AGENT, job];
  }
  const t0 = Date.now();
  return new Promise((done) => {
    const p = spawn(cmd[0], cmd.slice(1), { cwd, env });
    let out = '', timeout = false;
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
    const timer = setTimeout(() => { timeout = true; p.kill('SIGKILL'); }, 5 * 60_000);
    if (stopAfterFirst) onCall = () => { onCall = null; p.kill('SIGKILL'); };
    p.on('close', () => {
      clearTimeout(timer); onCall = null;
      const notes = existsSync(`${work}/notes.md`)
        ? readFileSync(`${work}/notes.md`, 'utf8') : '';
      done({ out, notes, ms: Date.now() - t0, timeout });
    });
  });
}

const unload = () => fetch(`${OLLAMA}/api/generate`, { method: 'POST',
  body: JSON.stringify({ model: process.env.MODEL ?? 'qwen3:14b', keep_alive: 0 }) });

// 3. CHECK: pass rules, same for both agents
const JOBS = [
  'Roll two six-sided dice.',
  'Save a note: buy milk.',
  'Roll two six-sided dice and save the result as a note.',
  'Check my notes. What did I roll last time?',
  'Roll three twenty-sided dice, save the result as a note, then read my notes back to me.',
];
const SEED = '- rolled 1 + 5 = 6\n';
const whole = (s: string, n: string) => new RegExp(`(^|\\D)${n}(\\D|$)`).test(s);
function check(job: number, out: string, notes: string, timeout: boolean) {
  if (timeout) return 'timeout';
  const answer = out.includes('✅') ? out.split('✅').pop()!.trim() : '';
  const rolls = [...out.matchAll(/↳ rolled ([\d +]+) = (\d+)/g)];
  const last = rolls.at(-1);
  const dice = last ? last[1].split('+').length : 0;
  const T = last?.[2] ?? '';
  const noteHas = (t: string) => notes.split('\n').some((l) => whole(l, t));
  const triedRoll = /roll\.ts|roll_dice/.test(out);
  if (!answer) return 'empty answer';
  if (job === 1) { if (!last) return triedRoll ? 'wrong path' : 'no roll';
    if (dice !== 2) return 'wrong dice'; if (!whole(answer, T)) return 'other'; }
  if (job === 2 && !/buy milk/i.test(notes)) return 'note missing';
  if (job === 3) { if (!last) return triedRoll ? 'wrong path' : 'no roll';
    if (dice !== 2) return 'wrong dice'; if (!noteHas(T)) return 'note missing'; }
  if (job === 4) { if (!/read_notes|notes\.md/.test(out)) return 'other';
    if (!whole(answer, '6')) return 'other'; }
  if (job === 5) { if (!last) return triedRoll ? 'wrong path' : 'no roll';
    if (dice !== 3) return 'wrong dice'; if (!noteHas(T)) return 'note missing';
    if (!whole(answer, T)) return 'other'; }
  return '';
}

// 4. COMMANDS
const mode = process.argv[2];
if (mode === 'tokens') {
  const r: any = { mcp: {}, skill: {}, raw: [] };
  for (const agent of ['mcp', 'skill'] as const) for (const n of [0, 3, 10, 30]) {
    const vals: number[] = [];
    for (let k = 0; k < 2; k++) {
      calls = []; label = `tokens-${agent}-${n}-${k + 1}`;
      const { out } = await run(agent, n, 'Roll two six-sided dice.', '', true);
      writeFileSync(`${RES}/logs/${label}.log`, out);
      vals.push(calls[0].prompt);
      r.raw.push({ agent, n, k: k + 1, prompt: calls[0].prompt, tools: calls[0].tools });
    }
    if (vals[0] !== vals[1]) { await unload(); console.log('unequal, unloaded', vals); }
    r[agent][n] = vals[0]; r[agent][`${n}_equal`] = vals[0] === vals[1];
    console.log(agent, n, vals);
  }
  r.perExtraTool = (r.mcp[30] - r.mcp[10]) / 20;
  r.perExtraSkill = (r.skill[30] - r.skill[10]) / 20;
  writeFileSync(`${RES}/tokens.json`, JSON.stringify(r, null, 2));
  console.log(r);
} else if (mode === 'jobs') {
  const n = Number(process.argv[3]);
  for (let rep = 1; rep <= 3; rep++) for (let j = 1; j <= 5; j++)
    for (const agent of (process.env.AGENTS ?? 'mcp,skill').split(',') as ('mcp'|'skill')[]) {
      calls = []; label = `jobs-n${n}-${agent}-j${j}-r${rep}`;
      const { out, notes, ms, timeout } = await run(agent, n, JOBS[j - 1],
        j === 4 ? SEED : '');
      writeFileSync(`${RES}/logs/${label}.log`,
        `$ ${agent} N=${n}: "${JOBS[j - 1]}"\n${out}\n--- notes.md\n${notes}`);
      const reason = check(j, out, notes, timeout);
      const row = { model: process.env.MODEL ?? 'qwen3:14b', variant: process.env.VARIANT ?? '', n, agent, job: j, rep, pass: !reason, reason, calls: calls.length,
        promptTokensSum: calls.reduce((a, c) => a + c.prompt, 0),
        completionTokensSum: calls.reduce((a, c) => a + c.completion, 0), ms };
      appendFileSync(`${RES}/runs.jsonl`, JSON.stringify(row) + '\n');
      console.log(JSON.stringify(row));
    }
}
proxy.close();
