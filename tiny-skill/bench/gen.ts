// node gen.ts N → out/server-N.ts and out/skills-N/ (N = 0, 3, 10, 30)
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { extras } from './extras.ts';
const N = Number(process.argv[2]);
const pick = N <= 3 ? [] : extras.slice(0, N - 3);
mkdirSync('out', { recursive: true });
let src = readFileSync('../../tiny-mcp-server/server.ts', 'utf8');
const start = src.indexOf('const tools = [');
const end = src.indexOf('\n];', start);
const extraSrc = pick.map(([n, d, p]) => `  tool(${JSON.stringify(n)}, ${JSON.stringify(d)},\n    ${JSON.stringify(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, 'STR' + v])))}, () => 'ok (demo)'),`
  .replace(/"STR([^"]*)"/g, (_, v) => `str(${JSON.stringify(v)})`)).join('\n');
if (N === 0) src = src.slice(0, start) + 'const tools: any[] = [' + src.slice(end);
else src = src.slice(0, end) + (extraSrc ? '\n' + extraSrc : '') + src.slice(end);
writeFileSync(`out/server-${N}.ts`, src);
const dir = `out/skills-${N}`;
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
if (N > 0) cpSync('../skills', dir, { recursive: true });
for (const [n, d] of pick) {
  const name = n.replace(/_/g, '-');
  mkdirSync(`${dir}/${name}`);
  writeFileSync(`${dir}/${name}/SKILL.md`,
    `---\nname: ${name}\ndescription: ${d}\n---\n# ${name}\n\nRun: echo demo\n`);
}
console.log(`N=${N}: ${pick.length} extras`);
