# Summary (qwen3:14b, Ollama 0.40.19, Mac mini M4 Pro, 2026-12-05)

STOP CONDITION HIT (plan.md §5): skill agent 0/15 at N = 3, also after fallback path B (0/5).
Test B at N = 30 was not run. E2 skipped (needs Mauricio's OK). F not run.

| Script line | Value | Source |
|---|---|---|
| s4_3 | mcp[3] = 278, skill[3] = 320 → variant **C (skill higher, +15%)** | tokens.json |
| s4_4 | N=10: mcp 758, skill 547 · N=30: mcp 2140, skill 1236 | tokens.json |
| s4_5 | perExtraTool 69.1 (≈70), perExtraSkill 34.45 (≈35) | tokens.json |
| S4 hook | mcp[30] = 2140 | tokens.json |
| baselines | mcp[0] = 63, skill[0] = 255 | tokens.json |
| s5_3 | J3 N=3: MCP 1 of 3 runs passed (4 calls, 2289 prompt tokens). Skill: 0 of 3 passed. All 3 skill J3 runs: calls 4/6/1, tokens 7290/14037/327 | runs.jsonl |
| s5_4 | N=3: MCP **13/15**, skill **0/15** → variant "MCP higher" | runs.jsonl |
| s5_5 | not run (stop condition) | — |
| s5_6 | MCP: 2× empty answer (both J3). Skill: 12× empty answer, 3× no roll. Pattern: in all 30 runs the skill agent never called read_file (0 SKILL.md reads); it either ended with empty text (its reasoning treats "dice"/"notes" as callable functions) or improvised shell (`$RANDOM`, `shuf`) | runs.jsonl, logs/ |

Pass grid N=3 (rows = rep 1..3, cols = J1..J5; ✓ pass, ✗ fail)
MCP:   r1 ✓✓✗✓✓ · r2 ✓✓✓✓✓ · r3 ✓✓✗✓✓
Skill: r1 ✗✗✗✗✗ · r2 ✗✗✗✗✗ · r3 ✗✗✗✗✗
