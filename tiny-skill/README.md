# tiny-skill

A skill is a folder with a `SKILL.md`: a name, a description, and plain instructions an agent
reads only when it needs them. This agent puts one line per skill in its prompt and opens
the file with a general `read_file` tool, then runs commands with `run_command`.

| File | Lines |
|---|---|
| `agent.ts` | 77 |
| `skills/dice/SKILL.md` | 13 |
| `skills/dice/scripts/roll.ts` | 6 |
| `skills/notes/SKILL.md` | 16 (no code) |

```
node agent.ts "Roll two six-sided dice and save the result as a note."
node agent.ts "Check my notes. What did I roll last time?"
```

Add a skill: new folder in `skills/` with a `SKILL.md` (frontmatter `name` = folder name,
`description` = what + when). Settings: `SKILLS_DIR`, `BASE_URL`, `MODEL`, `API_KEY`.

⚠️ `run_command` runs anything the model asks. Use a test folder only.

Spec: https://agentskills.io/specification · Measurements: `bench/results/summary.md`
(note: with qwen3:14b the skill agent did not open its skills in testing; see results).
